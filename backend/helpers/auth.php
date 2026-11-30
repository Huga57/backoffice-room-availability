<?php
declare(strict_types=1);

/* ==============================================================
   Helper autentikasi (kompatibilitas).
   Implementasi sebenarnya berada di backend/middleware/AuthMiddleware.php
   agar lapisan middleware terpisah dari helper utilitas.
   ============================================================== */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/response.php';
require_once __DIR__ . '/request.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
