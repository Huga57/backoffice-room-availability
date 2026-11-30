<?php
declare(strict_types=1);

/* ==============================================================
   ROOMA — Room Availability Management
   File konfigurasi utama
   ============================================================== */

define('APP_NAME', 'ROOMA');
define('APP_VERSION', '1.0.0');
define('APP_ENV', 'development');            // development | production

/* ---------------- Database (default XAMPP) ---------------- */
define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_NAME', 'room_availability');
define('DB_USER', 'root');
define('DB_PASS', '');

/* ---------------- Upload foto ruangan ---------------- */
define('UPLOAD_PATH', dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads');
define('MAX_UPLOAD_SIZE', 3 * 1024 * 1024);  // 3 MB
define('ALLOWED_IMAGE_MIME', ['image/jpeg', 'image/png', 'image/webp']);

/* ---------------- Zona waktu & error ---------------- */
date_default_timezone_set('Asia/Jakarta');

if (APP_ENV === 'development') {
    error_reporting(E_ALL);
    ini_set('display_errors', '1');
} else {
    error_reporting(0);
    ini_set('display_errors', '0');
}

/**
 * Base URL aplikasi, dihitung otomatis dari lokasi script.
 * Contoh: /room-availability-management/backend/api  ->  /room-availability-management
 */
function app_base_url(): string
{
    $dir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));
    $dir = preg_replace('#/backend/(api|controllers|models|helpers).*$#', '', $dir);
    return rtrim((string) $dir, '/');
}

/**
 * URL publik untuk file upload.
 */
function upload_url(?string $filename): ?string
{
    if ($filename === null || $filename === '') {
        return null;
    }
    return app_base_url() . '/backend/uploads/' . rawurlencode($filename);
}

/**
 * Mulai session dengan konfigurasi yang aman.
 */
function boot_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    // Simpan session di dalam folder proyek agar tidak terhapus oleh pembersihan
    // folder temp Windows (penyebab umum "sesi tiba-tiba berakhir" di XAMPP).
    $sessionDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'sessions';
    if (!is_dir($sessionDir)) {
        @mkdir($sessionDir, 0775, true);
    }
    if (is_dir($sessionDir) && is_writable($sessionDir)) {
        session_save_path($sessionDir);
    }

    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'domain'   => '',
        'secure'   => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.cookie_httponly', '1');
    ini_set('session.gc_maxlifetime', '7200');

    session_name('ROOMA_SESSION');
    session_start();
}
