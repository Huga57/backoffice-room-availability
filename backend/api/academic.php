<?php
declare(strict_types=1);

/* ==============================================================
   API: Progres akademik
   GET  ?action=overview | student | scores | subjects
   POST ?action=save-score | delete-score
   ============================================================== */

require_once __DIR__ . '/_bootstrap.php';

dispatch([
    'overview' => ['method' => 'GET', 'handler' => [AcademicController::class, 'overview']],
    'student'  => ['method' => 'GET', 'handler' => [AcademicController::class, 'studentDetail']],
    'scores'   => ['method' => 'GET', 'handler' => [AcademicController::class, 'scores']],
    'subjects' => ['method' => 'GET', 'handler' => [AcademicController::class, 'subjects']],

    'save-score'   => ['method' => 'POST', 'handler' => [AcademicController::class, 'saveScore']],
    'delete-score' => ['method' => 'POST', 'handler' => [AcademicController::class, 'deleteScore']],
], 'overview');
