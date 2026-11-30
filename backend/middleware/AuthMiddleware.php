<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

/* ==============================================================
   Middleware: autentikasi, otorisasi role, CSRF, dan log aktivitas
   ============================================================== */

function current_user(): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    static $cache = null;
    if ($cache !== null && (int) $cache['id'] === (int) $_SESSION['user_id']) {
        return $cache;
    }

    $user = Database::one(
        'SELECT u.id, u.name, u.email, u.role, u.identifier, u.phone, u.avatar,
                u.class_id, u.subject_focus, u.is_active, u.last_login,
                c.name AS class_name
         FROM users u
         LEFT JOIN classes c ON c.id = u.class_id
         WHERE u.id = ? LIMIT 1',
        [$_SESSION['user_id']]
    );

    if (!$user || (int) $user['is_active'] !== 1) {
        logout_user();
        return null;
    }

    $cache = $user;
    return $user;
}

function login_user(array $user): void
{
    session_regenerate_id(true);
    $_SESSION['user_id']       = (int) $user['id'];
    $_SESSION['role']          = $user['role'];
    $_SESSION['name']          = $user['name'];
    $_SESSION['logged_in_at']  = time();
    $_SESSION['csrf_token']    = bin2hex(random_bytes(32));

    Database::run('UPDATE users SET last_login = NOW() WHERE id = ?', [$user['id']]);
}

function logout_user(): void
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $p['path'],
            $p['domain'],
            (bool) $p['secure'],
            (bool) $p['httponly']
        );
    }
    session_destroy();
}

/** Wajib login — kalau belum, kirim 401. */
function require_login(): array
{
    $user = current_user();
    if ($user === null) {
        fail('Sesi Anda telah berakhir. Silakan login kembali.', 401);
    }
    return $user;
}

/** Wajib salah satu role tertentu. */
function require_role(string ...$roles): array
{
    $user = require_login();
    if (!in_array($user['role'], $roles, true)) {
        fail('Anda tidak memiliki hak akses untuk aksi ini.', 403);
    }
    return $user;
}

/* ------------------------- CSRF ------------------------- */

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
        return;
    }

    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf_token'] ?? '');
    if (!is_string($token) || $token === '' || !hash_equals(csrf_token(), $token)) {
        fail('Token keamanan (CSRF) tidak valid. Muat ulang halaman lalu coba lagi.', 419);
    }
}

/* ------------------------- Log aktivitas ------------------------- */

function log_activity(string $action, string $description, ?int $userId = null, ?string $userName = null): void
{
    try {
        if ($userId === null && !empty($_SESSION['user_id'])) {
            $userId = (int) $_SESSION['user_id'];
        }
        if ($userName === null) {
            $userName = $_SESSION['name'] ?? 'Sistem';
        }

        Database::run(
            'INSERT INTO activity_logs (user_id, user_name, action, description, ip_address)
             VALUES (?, ?, ?, ?, ?)',
            [$userId, $userName, $action, mb_substr($description, 0, 250), $_SERVER['REMOTE_ADDR'] ?? null]
        );
    } catch (Throwable) {
        // Log tidak boleh menggagalkan aksi utama.
    }
}
