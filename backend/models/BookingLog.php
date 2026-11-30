<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

/* ==============================================================
   Model: BookingLog (riwayat perubahan status peminjaman)
   ============================================================== */

final class BookingLog
{
    public const ACTION_LABEL = [
        'created'   => 'Pengajuan dibuat',
        'approved'  => 'Disetujui',
        'rejected'  => 'Ditolak',
        'cancelled' => 'Dibatalkan',
    ];

    public static function add(int $bookingId, ?int $actorId, string $action, ?string $note = null): void
    {
        $actorName = 'Sistem';
        if ($actorId !== null) {
            $name = Database::value('SELECT name FROM users WHERE id = ?', [$actorId]);
            if (is_string($name) && $name !== '') {
                $actorName = $name;
            }
        }

        Database::run(
            'INSERT INTO booking_logs (booking_id, actor_id, actor_name, action, note)
             VALUES (?, ?, ?, ?, ?)',
            [$bookingId, $actorId, $actorName, $action, $note !== null ? mb_substr($note, 0, 255) : null]
        );
    }

    public static function forBooking(int $bookingId): array
    {
        $rows = Database::all(
            'SELECT id, action, actor_id, actor_name, note, created_at
             FROM booking_logs WHERE booking_id = ? ORDER BY id ASC',
            [$bookingId]
        );

        foreach ($rows as &$row) {
            $row['id'] = (int) $row['id'];
            $row['label'] = self::ACTION_LABEL[$row['action']] ?? $row['action'];
        }
        unset($row);

        return $rows;
    }
}
