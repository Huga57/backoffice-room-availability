<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../models/Notification.php';

/* ==============================================================
   Controller: Notifikasi pengguna
   ============================================================== */

final class NotificationController
{
    /** GET ?action=list[&limit=20] */
    public static function index(): void
    {
        $user = require_login();
        $limit = (int) ($_GET['limit'] ?? 20);

        ok([
            'notifications' => Notification::forUser((int) $user['id'], $limit),
            'unread'        => Notification::unreadCount((int) $user['id']),
        ]);
    }

    /** GET ?action=unread — hanya jumlah belum dibaca (untuk badge). */
    public static function unread(): void
    {
        $user = require_login();
        ok(['unread' => Notification::unreadCount((int) $user['id'])]);
    }

    /** POST ?action=read-all */
    public static function readAll(): void
    {
        $user = require_login();
        verify_csrf();

        $count = Notification::markAllRead((int) $user['id']);
        ok(['updated' => $count], 'Semua notifikasi ditandai sudah dibaca.');
    }

    /** POST ?action=read&id=1 */
    public static function readOne(): void
    {
        $user = require_login();
        verify_csrf();

        $id = inp_int('id');
        if ($id <= 0) {
            fail('ID notifikasi tidak valid.', 422);
        }

        Notification::markRead($id, (int) $user['id']);
        ok(['unread' => Notification::unreadCount((int) $user['id'])], 'Notifikasi dibaca.');
    }
}
