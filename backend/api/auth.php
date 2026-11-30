<?php
declare(strict_types=1);

/* ==============================================================
   API: Autentikasi
   GET  ?action=csrf | me
   POST ?action=login | register | logout | profile | password
   ============================================================== */

require_once __DIR__ . '/_bootstrap.php';

dispatch([
    'csrf' => ['method' => 'GET',  'handler' => [AuthController::class, 'csrf']],
    'me'   => ['method' => 'GET',  'handler' => [AuthController::class, 'me']],
    'classes' => ['method' => 'GET', 'handler' => [AuthController::class, 'publicClasses']],

    'login'    => ['method' => 'POST', 'handler' => [AuthController::class, 'login']],
    'register' => ['method' => 'POST', 'handler' => [AuthController::class, 'register']],
    'logout'   => ['method' => 'POST', 'handler' => [AuthController::class, 'logout']],
    'profile'  => ['method' => 'POST', 'handler' => [AuthController::class, 'updateProfile']],
    'password' => ['method' => 'POST', 'handler' => [AuthController::class, 'changePassword']],
], 'me');
