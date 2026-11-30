<?php
declare(strict_types=1);

/* ==============================================================
   API: Peminjaman ruangan
   GET  ?action=index | show | calendar
   POST ?action=create | cancel | approve | reject
   ============================================================== */

require_once __DIR__ . '/_bootstrap.php';

dispatch([
    'index'    => ['method' => 'GET', 'handler' => [BookingController::class, 'index']],
    'show'     => ['method' => 'GET', 'handler' => [BookingController::class, 'show']],
    'calendar' => ['method' => 'GET', 'handler' => [BookingController::class, 'calendar']],

    'create'  => ['method' => 'POST', 'handler' => [BookingController::class, 'store']],
    'cancel'  => ['method' => 'POST', 'handler' => [BookingController::class, 'cancel']],
    'approve' => ['method' => 'POST', 'handler' => [BookingController::class, 'approve']],
    'reject'  => ['method' => 'POST', 'handler' => [BookingController::class, 'reject']],
], 'index');
