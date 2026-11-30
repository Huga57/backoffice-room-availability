<?php
declare(strict_types=1);

/* ==============================================================
   API: Ruangan
   GET  ?action=index | show | availability
   POST ?action=create | update | delete
   ============================================================== */

require_once __DIR__ . '/_bootstrap.php';

dispatch([
    'index'        => ['method' => 'GET',  'handler' => [RoomController::class, 'index']],
    'show'         => ['method' => 'GET',  'handler' => [RoomController::class, 'show']],
    'availability' => ['method' => 'GET',  'handler' => [RoomController::class, 'availability']],

    'create' => ['method' => 'POST', 'handler' => [RoomController::class, 'store']],
    'update' => ['method' => 'POST', 'handler' => [RoomController::class, 'update']],
    'delete' => ['method' => 'POST', 'handler' => [RoomController::class, 'destroy']],
], 'index');
