<?php
declare(strict_types=1);

/* ==============================================================
   Endpoint diagnostik: cek koneksi database & kelengkapan tabel.
   Buka di browser:  /backend/api/health.php
   Berguna saat aplikasi menampilkan "koneksi database gagal".
   ============================================================== */

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

$required = [
    'users', 'classes', 'rooms', 'room_facilities',
    'bookings', 'subjects', 'scores', 'activity_logs',
];

$report = [
    'app'         => APP_NAME . ' v' . APP_VERSION,
    'php_version' => PHP_VERSION,
    'database'    => DB_NAME,
    'host'        => DB_HOST . ':' . DB_PORT,
    'connected'   => false,
    'tables'      => [],
    'missing'     => [],
    'rows'        => [],
    'ready'       => false,
    'hint'        => null,
];

try {
    $pdo = Database::pdo();
    $report['connected'] = true;

    $rows = Database::all(
        'SELECT table_name AS t FROM information_schema.tables WHERE table_schema = ?',
        [DB_NAME]
    );
    $existing = array_map(static fn($r) => $r['t'], $rows);

    foreach ($required as $table) {
        $ada = in_array($table, $existing, true);
        $report['tables'][$table] = $ada;
        if (!$ada) {
            $report['missing'][] = $table;
        } else {
            $count = Database::one("SELECT COUNT(*) AS c FROM `$table`");
            $report['rows'][$table] = (int) ($count['c'] ?? 0);
        }
    }

    $report['ready'] = $report['missing'] === [];

    if ($report['missing'] !== []) {
        $report['hint'] = 'Tabel belum lengkap. Import database/schema.sql lewat phpMyAdmin (pilih database '
            . DB_NAME . '), lalu import database/seed.sql untuk data contoh.';
    } elseif ((int) ($report['rows']['users'] ?? 0) === 0) {
        $report['hint'] = 'Tabel sudah ada tetapi masih kosong. Import database/seed.sql untuk mengisi data contoh '
            . '(akun admin/guru/siswa).';
    } else {
        $report['hint'] = 'Database siap digunakan.';
    }
} catch (Throwable $e) {
    $report['hint'] = 'Tidak dapat terhubung ke MySQL. Pastikan MySQL di XAMPP sudah Start dan '
        . 'DB_HOST/DB_USER/DB_PASS di backend/config/config.php benar.';
    $report['error'] = APP_ENV === 'development' ? $e->getMessage() : null;
}

ok($report, 'Status sistem');
