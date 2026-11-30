<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

/* ==============================================================
   Model: Notification (notifikasi pengguna)
   ============================================================== */

final class Notification
{
    public const TYPE_LABEL = [
        'submitted' => 'Pengajuan baru',
        'approved'  => 'Disetujui',
        'rejected'  => 'Ditolak',
        'cancelled' => 'Dibatalkan',
        'info'      => 'Informasi',
    ];

    public static function push(
        int $userId,
        string $type,
        string $title,
        string $message,
        ?int $bookingId = null
    ): void {
        Database::run(
            'INSERT INTO notifications (user_id, type, title, message, booking_id)
             VALUES (?, ?, ?, ?, ?)',
            [$userId, $type, mb_substr($title, 0, 120), mb_substr($message, 0, 255), $bookingId]
        );
    }

    /** Kirim ke seluruh admin (untuk pengajuan baru dari guru). */
    public static function pushToAdmins(string $type, string $title, string $message, ?int $bookingId = null): int
    {
        $admins = Database::all('SELECT id FROM users WHERE role = "admin" AND is_active = 1');
        foreach ($admins as $admin) {
            self::push((int) $admin['id'], $type, $title, $message, $bookingId);
        }
        return count($admins);
    }

    public static function forUser(int $userId, int $limit = 20): array
    {
        $limit = max(1, min(100, $limit));
        $rows = Database::all(
            "SELECT id, type, title, message, booking_id, is_read, created_at
             FROM notifications
             WHERE user_id = ?
             ORDER BY id DESC
             LIMIT $limit",
            [$userId]
        );

        foreach ($rows as &$row) {
            $row['id'] = (int) $row['id'];
            $row['is_read'] = (int) $row['is_read'] === 1;
            $row['booking_id'] = $row['booking_id'] !== null ? (int) $row['booking_id'] : null;
            $row['type_label'] = self::TYPE_LABEL[$row['type']] ?? 'Informasi';
            $row['time_ago'] = self::timeAgo((string) $row['created_at']);
        }
        unset($row);

        return $rows;
    }

    public static function unreadCount(int $userId): int
    {
        return (int) Database::value(
            'SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0',
            [$userId]
        );
    }

    public static function markAllRead(int $userId): int
    {
        return (int) Database::run(
            'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
            [$userId]
        )->rowCount();
    }

    public static function markRead(int $id, int $userId): void
    {
        Database::run(
            'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
            [$id, $userId]
        );
    }

    public static function timeAgo(string $datetime): string
    {
        $diff = time() - strtotime($datetime);
        if ($diff < 60) {
            return 'baru saja';
        }
        if ($diff < 3600) {
            return floor($diff / 60) . ' menit lalu';
        }
        if ($diff < 86400) {
            return floor($diff / 3600) . ' jam lalu';
        }
        if ($diff < 604800) {
            return floor($diff / 86400) . ' hari lalu';
        }
        return date('d M Y', strtotime($datetime));
    }
}
