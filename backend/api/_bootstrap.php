<?php
declare(strict_types=1);

/* ==============================================================
   Bootstrap untuk semua endpoint API.
   - memuat konfigurasi, helper, model, controller
   - menyalakan session aman
   - mengubah error PHP menjadi response JSON
   - memverifikasi token CSRF untuk request POST
   ============================================================== */

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/validate.php';

require_once __DIR__ . '/../models/User.php';
require_once __DIR__ . '/../models/Room.php';
require_once __DIR__ . '/../models/Booking.php';
require_once __DIR__ . '/../models/Academic.php';
require_once __DIR__ . '/../models/Activity.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../models/BookingLog.php';

require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../controllers/RoomController.php';
require_once __DIR__ . '/../controllers/BookingController.php';
require_once __DIR__ . '/../controllers/UserController.php';
require_once __DIR__ . '/../controllers/AcademicController.php';
require_once __DIR__ . '/../controllers/DashboardController.php';
require_once __DIR__ . '/../controllers/NotificationController.php';

/* Jangan biarkan PHP menampilkan HTML error ke response JSON. */
ini_set('display_errors', '0');

set_exception_handler(static function (Throwable $e): void {
    handle_exception($e);
});

set_error_handler(static function (int $severity, string $message, string $file = '', int $line = 0): bool {
    if (!(error_reporting() & $severity)) {
        return false;
    }
    throw new ErrorException($message, 0, $severity, $file, $line);
});

boot_session();

/* CORS untuk pemakaian development lintas port (opsional). */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $host = parse_url($origin, PHP_URL_HOST) ?? '';
    if (in_array($host, ['localhost', '127.0.0.1'], true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Vary: Origin');
    }
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/**
 * Router sederhana berbasis ?action=.
 * $routes = ['nama_aksi' => ['method' => 'GET|POST', 'handler' => callable]]
 */
function dispatch(array $routes, string $default = 'index'): void
{
    $action = $_GET['action'] ?? $default;
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if (!isset($routes[$action])) {
        fail('Aksi "' . $action . '" tidak dikenali.', 404);
    }

    $route = $routes[$action];
    if (($route['method'] ?? 'GET') !== $method) {
        fail('Metode HTTP tidak diizinkan untuk aksi ini.', 405);
    }

    if ($method === 'POST') {
        verify_csrf();
    }

    ($route['handler'])();
}
