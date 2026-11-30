<?php
declare(strict_types=1);

/* ==============================================================
   Helper: response JSON & error handling
   ============================================================== */

function json_response(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, max-age=0');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ok($data = null, string $message = 'OK', int $status = 200): void
{
    json_response([
        'success' => true,
        'message' => $message,
        'data'    => $data,
    ], $status);
}

function fail(string $message, int $status = 400, array $extra = []): void
{
    json_response(array_merge([
        'success' => false,
        'message' => $message,
        'data'    => null,
    ], $extra), $status);
}

/**
 * Ubah exception menjadi response JSON yang rapi (tanpa membocorkan detail
 * sensitif ketika APP_ENV = production).
 */
function handle_exception(Throwable $e): void
{
    $isDev = APP_ENV === 'development';
    $message = 'Terjadi kesalahan pada server.';

    if ($e instanceof PDOException) {
        $code = (int) ($e->errorInfo[1] ?? 0);
        $message = match ($code) {
            1049    => 'Database "' . DB_NAME . '" belum ada. Import database/schema.sql lebih dulu lewat phpMyAdmin.',
            1146    => 'Tabel database belum lengkap. Import database/schema.sql lalu database/seed.sql lewat phpMyAdmin.',
            1044, 1045 => 'Akses database ditolak. Periksa DB_USER dan DB_PASS di backend/config/config.php.',
            2002    => 'MySQL belum berjalan. Start MySQL dari XAMPP Control Panel.',
            default => 'Terjadi kesalahan pada database.',
        };
    } elseif ($isDev) {
        $message = $e->getMessage();
    }

    fail($message, 500, $isDev ? [
        'debug' => [
            'type' => get_class($e),
            'file' => basename($e->getFile()) . ':' . $e->getLine(),
        ],
    ] : []);
}
