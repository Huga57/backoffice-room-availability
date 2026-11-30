<?php
declare(strict_types=1);

/* ==============================================================
   API: Notifikasi
   GET  ?action=index | unread
   POST ?action=read-all | read
   ============================================================== */

require_once __DIR__ . '/_bootstrap.php';

dispatch([
    'index'    => ['method' => 'GET',  'handler' => [NotificationController::class, 'index']],
    'unread'   => ['method' => 'GET',  'handler' => [NotificationController::class, 'unread']],
    'read-all' => ['method' => 'POST', 'handler' => [NotificationController::class, 'readAll']],
    'read'     => ['method' => 'POST', 'handler' => [NotificationController::class, 'readOne']],
], 'index');
