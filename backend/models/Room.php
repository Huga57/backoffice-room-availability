<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/config.php';

/* ==============================================================
   Model: Room (ruangan + fasilitas)
   ============================================================== */

final class Room
{
    public const TYPE_LABEL = [
        'classroom' => 'Ruang Kelas',
        'lab'       => 'Laboratorium',
        'hall'      => 'Aula',
        'office'    => 'Ruang Kantor',
    ];

    public const STATUS_LABEL = [
        'available'   => 'Tersedia',
        'maintenance' => 'Perbaikan',
        'inactive'    => 'Nonaktif',
    ];

    /**
     * Daftar ruangan + fasilitas + status pemakaian hari ini.
     * $filters: search, type, status, only_available
     */
    public static function all(array $filters = []): array
    {
        $sql = 'SELECT r.*,
                       (SELECT GROUP_CONCAT(f.name ORDER BY f.id SEPARATOR "|")
                        FROM room_facilities f WHERE f.room_id = r.id) AS facilities,
                       (SELECT COUNT(*) FROM bookings b
                        WHERE b.room_id = r.id AND b.booking_date = CURDATE()
                          AND b.status = "approved"
                          AND CURTIME() BETWEEN b.start_time AND b.end_time) AS occupied_now,
                       (SELECT COUNT(*) FROM bookings b
                        WHERE b.room_id = r.id AND b.booking_date >= CURDATE()
                          AND b.status IN ("pending","approved")) AS upcoming
                FROM rooms r';
        $where = [];
        $params = [];

        if (!empty($filters['search'])) {
            $where[] = '(r.name LIKE ? OR r.code LIKE ? OR r.building LIKE ?)';
            $like = '%' . $filters['search'] . '%';
            array_push($params, $like, $like, $like);
        }
        if (!empty($filters['type'])) {
            $where[] = 'r.type = ?';
            $params[] = $filters['type'];
        }
        if (!empty($filters['status'])) {
            $where[] = 'r.status = ?';
            $params[] = $filters['status'];
        }
        if (!empty($filters['capacity'])) {
            $where[] = 'r.capacity >= ?';
            $params[] = (int) $filters['capacity'];
        }

        if ($where !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }

        $sql .= ' ORDER BY r.name ASC';

        $rows = Database::all($sql, $params);
        return array_map([self::class, 'decorate'], $rows);
    }

    public static function find(int $id): ?array
    {
        $row = Database::one('SELECT * FROM rooms WHERE id = ? LIMIT 1', [$id]);
        if (!$row) {
            return null;
        }
        $row['facilities_list'] = self::facilities($id);
        return self::decorate($row);
    }

    public static function facilities(int $roomId): array
    {
        return array_column(
            Database::all('SELECT name FROM room_facilities WHERE room_id = ? ORDER BY id', [$roomId]),
            'name'
        );
    }

    /** Tambahkan label, fasilitas array, dan URL foto. */
    public static function decorate(array $row): array
    {
        $facilities = $row['facilities'] ?? $row['facilities_list'] ?? null;
        if (is_string($facilities)) {
            $facilities = $facilities === '' ? [] : explode('|', $facilities);
        } elseif (!is_array($facilities)) {
            $facilities = [];
        }

        $row['facilities']  = array_values($facilities);
        $row['facilities_list'] = $row['facilities'];
        $row['type_label']  = self::TYPE_LABEL[$row['type']] ?? $row['type'];
        $row['status_label'] = self::STATUS_LABEL[$row['status']] ?? $row['status'];
        $row['photo_url']   = upload_url($row['photo'] ?? null);
        $row['occupied_now'] = (int) ($row['occupied_now'] ?? 0);
        $row['capacity']    = (int) $row['capacity'];
        $row['live_status'] = self::liveStatus($row);
        return $row;
    }

    /** Status real-time untuk badge: tersedia / dipakai / perbaikan / nonaktif. */
    public static function liveStatus(array $room): string
    {
        if (($room['status'] ?? 'available') !== 'available') {
            return $room['status'];
        }
        return !empty($room['occupied_now']) ? 'occupied' : 'available';
    }

    public static function create(array $d): int
    {
        $pdo = Database::pdo();
        $pdo->beginTransaction();
        try {
            Database::run(
                'INSERT INTO rooms (name, code, building, floor, capacity, type, photo, description, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    $d['name'], $d['code'], $d['building'], $d['floor'],
                    (int) $d['capacity'], $d['type'], $d['photo'] ?? null,
                    $d['description'] ?? null, $d['status'] ?? 'available',
                ]
            );
            $id = (int) $pdo->lastInsertId();
            self::syncFacilities($id, $d['facilities'] ?? []);
            $pdo->commit();
            return $id;
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function update(int $id, array $d): void
    {
        $pdo = Database::pdo();
        $pdo->beginTransaction();
        try {
            Database::run(
                'UPDATE rooms SET name = ?, code = ?, building = ?, floor = ?, capacity = ?,
                        type = ?, description = ?, status = ? WHERE id = ?',
                [
                    $d['name'], $d['code'], $d['building'], $d['floor'], (int) $d['capacity'],
                    $d['type'], $d['description'] ?? null, $d['status'] ?? 'available', $id,
                ]
            );

            if (array_key_exists('photo', $d) && $d['photo'] !== null) {
                Database::run('UPDATE rooms SET photo = ? WHERE id = ?', [$d['photo'], $id]);
            }

            if (array_key_exists('facilities', $d)) {
                self::syncFacilities($id, $d['facilities'] ?? []);
            }

            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function syncFacilities(int $roomId, array $names): void
    {
        Database::run('DELETE FROM room_facilities WHERE room_id = ?', [$roomId]);
        $seen = [];
        foreach ($names as $name) {
            $name = trim((string) $name);
            if ($name === '' || isset($seen[mb_strtolower($name)])) {
                continue;
            }
            $seen[mb_strtolower($name)] = true;
            Database::run('INSERT INTO room_facilities (room_id, name) VALUES (?, ?)', [$roomId, mb_substr($name, 0, 80)]);
        }
    }

    public static function delete(int $id): void
    {
        Database::run('DELETE FROM rooms WHERE id = ?', [$id]);
    }

    public static function codeTaken(string $code, ?int $exceptId = null): bool
    {
        $sql = 'SELECT id FROM rooms WHERE code = ?';
        $params = [$code];
        if ($exceptId !== null) {
            $sql .= ' AND id <> ?';
            $params[] = $exceptId;
        }
        return Database::one($sql . ' LIMIT 1', $params) !== null;
    }

    public static function stats(): array
    {
        $row = Database::one(
            'SELECT COUNT(*) AS total,
                    SUM(status = "available") AS available,
                    SUM(status = "maintenance") AS maintenance,
                    SUM(status = "inactive") AS inactive,
                    SUM(capacity) AS total_capacity
             FROM rooms'
        ) ?? [];

        $occupied = (int) (Database::one(
            'SELECT COUNT(DISTINCT room_id) AS c FROM bookings
             WHERE booking_date = CURDATE() AND status = "approved"
               AND CURTIME() BETWEEN start_time AND end_time'
        )['c'] ?? 0);

        return [
            'total'          => (int) ($row['total'] ?? 0),
            'available'      => (int) ($row['available'] ?? 0),
            'maintenance'    => (int) ($row['maintenance'] ?? 0),
            'inactive'       => (int) ($row['inactive'] ?? 0),
            'total_capacity' => (int) ($row['total_capacity'] ?? 0),
            'occupied'       => $occupied,
        ];
    }
}
