<?php
declare(strict_types=1);

/* ==============================================================
   API: Pengguna
   GET  ?action=index | meta
   POST ?action=create | update | toggle | delete
   ============================================================== */

require_once __DIR__ . '/_bootstrap.php';

dispatch([
    'index' => ['method' => 'GET', 'handler' => [UserController::class, 'index']],
    'meta'  => ['method' => 'GET', 'handler' => [UserController::class, 'meta']],

    'create' => ['method' => 'POST', 'handler' => [UserController::class, 'store']],
    'update' => ['method' => 'POST', 'handler' => [UserController::class, 'update']],
    'toggle' => ['method' => 'POST', 'handler' => [UserController::class, 'toggle']],
    'delete' => ['method' => 'POST', 'handler' => [UserController::class, 'destroy']],
], 'index');
