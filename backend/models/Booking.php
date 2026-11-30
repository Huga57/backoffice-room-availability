<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/config.php';

/* ==============================================================
   Model: Booking (peminjaman ruangan)
   ============================================================== */

final class Booking
{
    public const STATUS_LABEL = [
        'pending'   => 'Menunggu',
        'approved'  => 'Disetujui',
        'rejected'  => 'Ditolak',
        'cancelled' => 'Dibatalkan',
    ];

    private const SELECT = 'SELECT b.*, r.name AS room_name, r.code AS room_code, r.photo AS room_photo,
                                   r.building, r.floor, r.capacity AS room_capacity, r.type AS room_type,
                                   u.name AS user_name, u.email AS user_email, u.identifier AS user_identifier,
                                   u.role AS user_role, c.name AS user_class,
                                   rv.name AS reviewer_name
                            FROM bookings b
                            JOIN rooms r ON r.id = b.room_id
                            JOIN users u ON u.id = b.user_id
                            LEFT JOIN classes c ON c.id = u.class_id
                            LEFT JOIN users rv ON rv.id = b.reviewed_by';

    /**
     * $filters: status, room_id, user_id, date, from, to, search, limit
     */
    public static function all(array $filters = []): array
    {
        $sql = self::SELECT;
        $where = [];
        $params = [];

        if (!empty($filters['status']) && $filters['status'] !== 'all') {
            $where[] = 'b.status = ?';
            $params[] = $filters['status'];
        }
        if (!empty($filters['room_id'])) {
            $where[] = 'b.room_id = ?';
            $params[] = (int) $filters['room_id'];
        }
        if (!empty($filters['user_id'])) {
            $where[] = 'b.user_id = ?';
            $params[] = (int) $filters['user_id'];
        }
        if (!empty($filters['date'])) {
            $where[] = 'b.booking_date = ?';
            $params[] = $filters['date'];
        }
        if (!empty($filters['from'])) {
            $where[] = 'b.booking_date >= ?';
            $params[] = $filters['from'];
        }
        if (!empty($filters['to'])) {
            $where[] = 'b.booking_date <= ?';
            $params[] = $filters['to'];
        }
        if (!empty($filters['search'])) {
            $where[] = '(r.name LIKE ? OR u.name LIKE ? OR b.purpose LIKE ?)';
            $like = '%' . $filters['search'] . '%';
            array_push($params, $like, $like, $like);
        }
        if (!empty($filters['upcoming'])) {
            $where[] = 'b.booking_date >= CURDATE()';
        }

        if ($where !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }

        $sql .= ' ORDER BY b.booking_date DESC, b.start_time DESC';

        if (!empty($filters['limit'])) {
            $sql .= ' LIMIT ' . max(1, (int) $filters['limit']);
        }

        return array_map([self::class, 'decorate'], Database::all($sql, $params));
    }

    public static function find(int $id): ?array
    {
        $row = Database::one(self::SELECT . ' WHERE b.id = ? LIMIT 1', [$id]);
        return $row ? self::decorate($row) : null;
    }

    public static function decorate(array $row): array
    {
        $row['status_label'] = self::STATUS_LABEL[$row['status']] ?? $row['status'];
        $row['room_photo_url'] = upload_url($row['room_photo'] ?? null);
        $row['participants'] = (int) $row['participants'];
        $row['start_short'] = substr((string) $row['start_time'], 0, 5);
        $row['end_short']   = substr((string) $row['end_time'], 0, 5);
        $row['time_range']  = $row['start_short'] . ' – ' . $row['end_short'];
        $row['date_label']  = self::formatDate((string) $row['booking_date']);
        $row['can_cancel']  = $row['status'] === 'pending';
        return $row;
    }

    public static function formatDate(string $date): string
    {
        $months = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                   'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        $ts = strtotime($date);
        if ($ts === false) {
            return $date;
        }
        return (int) date('j', $ts) . ' ' . $months[(int) date('n', $ts)] . ' ' . date('Y', $ts);
    }

    /**
     * Cek bentrok jadwal pada ruangan yang sama.
     * Dua booking dianggap bentrok bila rentang waktunya bersinggungan.
     * Hanya booking berstatus "approved" yang dihitung sebagai pemakaian nyata.
     */
    public static function findConflict(
        int $roomId,
        string $date,
        string $start,
        string $end,
        ?int $excludeId = null,
        array $statuses = ['approved']
    ): ?array {
        $placeholders = implode(',', array_fill(0, count($statuses), '?'));
        $sql = "SELECT b.id, b.start_time, b.end_time, b.status, u.name AS user_name, b.purpose
                FROM bookings b JOIN users u ON u.id = b.user_id
                WHERE b.room_id = ?
                  AND b.booking_date = ?
                  AND b.status IN ($placeholders)
                  AND b.start_time < ?
                  AND b.end_time > ?";
        $params = array_merge([$roomId, $date], $statuses, [$end, $start]);

        if ($excludeId !== null) {
            $sql .= ' AND b.id <> ?';
            $params[] = $excludeId;
        }

        return Database::one($sql . ' ORDER BY b.start_time LIMIT 1', $params);
    }

    /**
     * Buat booking baru dengan penguncian baris ruangan (SELECT ... FOR UPDATE)
     * agar dua request bersamaan tidak bisa lolos cek bentrok.
     */
    public static function create(array $d): array
    {
        $pdo = Database::pdo();
        $pdo->beginTransaction();

        try {
            // Kunci ruangan agar cek bentrok bersifat atomik.
            Database::one('SELECT id FROM rooms WHERE id = ? FOR UPDATE', [(int) $d['room_id']]);

            $conflict = self::findConflict(
                (int) $d['room_id'],
                $d['booking_date'],
                $d['start_time'],
                $d['end_time'],
                null,
                ['approved', 'pending']
            );

            if ($conflict !== null) {
                $pdo->rollBack();
                return [
                    'ok'       => false,
                    'message'  => 'Jadwal bentrok dengan peminjaman lain pada ruangan ini ('
                        . substr($conflict['start_time'], 0, 5) . '–' . substr($conflict['end_time'], 0, 5)
                        . ' • ' . $conflict['purpose'] . ').',
                    'conflict' => $conflict,
                ];
            }

            Database::run(
                'INSERT INTO bookings (room_id, user_id, booking_date, start_time, end_time, purpose, notes, participants, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, "pending")',
                [
                    (int) $d['room_id'], (int) $d['user_id'], $d['booking_date'],
                    $d['start_time'], $d['end_time'], $d['purpose'],
                    $d['notes'] ?? null, (int) $d['participants'],
                ]
            );

            $id = (int) $pdo->lastInsertId();
            $pdo->commit();

            return ['ok' => true, 'id' => $id];
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function approve(int $id, int $adminId): array
    {
        $pdo = Database::pdo();
        $pdo->beginTransaction();

        try {
            $booking = Database::one('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [$id]);
            if (!$booking) {
                $pdo->rollBack();
                return ['ok' => false, 'message' => 'Booking tidak ditemukan.'];
            }
            if ($booking['status'] !== 'pending') {
                $pdo->rollBack();
                return ['ok' => false, 'message' => 'Hanya booking berstatus menunggu yang dapat disetujui.'];
            }

            $conflict = self::findConflict(
                (int) $booking['room_id'],
                (string) $booking['booking_date'],
                (string) $booking['start_time'],
                (string) $booking['end_time'],
                $id
            );

            if ($conflict !== null) {
                $pdo->rollBack();
                return [
                    'ok'      => false,
                    'message' => 'Tidak bisa disetujui: sudah ada booking yang disetujui pada jam '
                        . substr($conflict['start_time'], 0, 5) . '–' . substr($conflict['end_time'], 0, 5)
                        . ' di ruangan ini.',
                ];
            }

            Database::run(
                'UPDATE bookings SET status = "approved", reviewed_by = ?, reviewed_at = NOW(),
                        rejection_reason = NULL WHERE id = ?',
                [$adminId, $id]
            );
            $pdo->commit();
            return ['ok' => true];
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function reject(int $id, int $adminId, string $reason): array
    {
        $booking = self::find($id);
        if (!$booking) {
            return ['ok' => false, 'message' => 'Booking tidak ditemukan.'];
        }
        if ($booking['status'] !== 'pending') {
            return ['ok' => false, 'message' => 'Hanya booking berstatus menunggu yang dapat ditolak.'];
        }

        Database::run(
            'UPDATE bookings SET status = "rejected", rejection_reason = ?, reviewed_by = ?, reviewed_at = NOW()
             WHERE id = ?',
            [$reason, $adminId, $id]
        );
        return ['ok' => true];
    }

    public static function cancel(int $id, array $actor): array
    {
        $booking = self::find($id);
        if (!$booking) {
            return ['ok' => false, 'message' => 'Booking tidak ditemukan.'];
        }

        $isOwner = (int) $booking['user_id'] === (int) $actor['id'];
        $isAdmin = $actor['role'] === 'admin';

        if (!$isOwner && !$isAdmin) {
            return ['ok' => false, 'message' => 'Anda hanya dapat membatalkan peminjaman milik sendiri.'];
        }
        if (!in_array($booking['status'], ['pending', 'approved'], true)) {
            return ['ok' => false, 'message' => 'Booking dengan status ini tidak dapat dibatalkan.'];
        }
        if ($isOwner && !$isAdmin && $booking['status'] === 'approved'
            && strtotime($booking['booking_date'] . ' ' . $booking['start_time']) < time()) {
            return ['ok' => false, 'message' => 'Booking yang sudah lewat tidak dapat dibatalkan.'];
        }

        Database::run('UPDATE bookings SET status = "cancelled" WHERE id = ?', [$id]);
        return ['ok' => true, 'booking' => $booking];
    }

    public static function stats(?int $userId = null): array
    {
        $sql = 'SELECT COUNT(*) AS total,
                       SUM(status = "pending")   AS pending,
                       SUM(status = "approved")  AS approved,
                       SUM(status = "rejected")  AS rejected,
                       SUM(status = "cancelled") AS cancelled,
                       SUM(status = "approved" AND booking_date = CURDATE()) AS today
                FROM bookings';
        $params = [];
        if ($userId !== null) {
            $sql .= ' WHERE user_id = ?';
            $params[] = $userId;
        }
        $row = Database::one($sql, $params) ?? [];
        return [
            'total'     => (int) ($row['total'] ?? 0),
            'pending'   => (int) ($row['pending'] ?? 0),
            'approved'  => (int) ($row['approved'] ?? 0),
            'rejected'  => (int) ($row['rejected'] ?? 0),
            'cancelled' => (int) ($row['cancelled'] ?? 0),
            'today'     => (int) ($row['today'] ?? 0),
        ];
    }

    /** Jumlah booking per hari (7 hari terakhir) untuk grafik. */
    public static function weeklySeries(): array
    {
        $rows = Database::all(
            'SELECT booking_date AS d, COUNT(*) AS c
             FROM bookings
             WHERE booking_date BETWEEN DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND CURDATE()
             GROUP BY booking_date'
        );
        $map = [];
        foreach ($rows as $r) {
            $map[$r['d']] = (int) $r['c'];
        }

        $out = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = date('Y-m-d', strtotime("-$i day"));
            $out[] = [
                'date'  => $date,
                'label' => ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][(int) date('w', strtotime($date))],
                'value' => $map[$date] ?? 0,
            ];
        }
        return $out;
    }

    /** Booking hari ini (untuk overview ketersediaan). */
    public static function todaySchedule(): array
    {
        return array_map([self::class, 'decorate'], Database::all(
            self::SELECT . ' WHERE b.booking_date = CURDATE() AND b.status IN ("approved","pending")
                             ORDER BY b.start_time ASC LIMIT 12'
        ));
    }
}
