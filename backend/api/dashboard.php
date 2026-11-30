<?php
declare(strict_types=1);

/* ==============================================================
   API: Dashboard & log aktivitas
   GET ?action=summary | activities
   ============================================================== */

require_once __DIR__ . '/_bootstrap.php';

dispatch([
    'summary' => ['method' => 'GET', 'handler' => [DashboardController::class, 'summary']],
    'activities' => ['method' => 'GET', 'handler' => static function (): void {
        require_role('admin');
        $search = (string) ($_GET['search'] ?? '');
        $action = (string) ($_GET['type'] ?? '');
        ok(['activities' => Activity::all(['search' => $search, 'action' => $action, 'limit' => 60])]);
    }],
], 'summary');
