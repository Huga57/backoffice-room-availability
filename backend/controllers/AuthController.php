<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/validate.php';
require_once __DIR__ . '/../models/User.php';

/* ==============================================================
   Controller: Authentication
   ============================================================== */

final class AuthController
{
    public static function csrf(): void
    {
        ok(['csrf_token' => csrf_token()], 'Token CSRF');
    }

    /** Daftar kelas untuk form pendaftaran (data publik, tanpa login). */
    public static function publicClasses(): void
    {
        ok([
            'classes' => Database::all('SELECT id, name, level FROM classes ORDER BY name'),
        ]);
    }

    public static function me(): void
    {
        $user = current_user();
        if ($user === null) {
            fail('Belum login.', 401);
        }
        ok([
            'user'       => $user,
            'csrf_token' => csrf_token(),
        ]);
    }

    public static function login(): void
    {
        verify_csrf();

        $email    = (string) inp('email', '');
        $password = (string) inp('password', '');

        assert_valid(
            ['email' => $email, 'password' => $password],
            ['email' => 'required|email', 'password' => 'required'],
            ['email' => 'Email', 'password' => 'Kata sandi']
        );

        // Pembatasan percobaan login (5x per menit).
        $attempts = $_SESSION['login_attempts'] ?? ['count' => 0, 'time' => time()];
        if (time() - (int) $attempts['time'] > 60) {
            $attempts = ['count' => 0, 'time' => time()];
        }
        if ((int) $attempts['count'] >= 5) {
            fail('Terlalu banyak percobaan login. Tunggu 1 menit lalu coba lagi.', 429);
        }

        $user = User::findByEmail($email);

        if ($user === null || !password_verify($password, (string) $user['password'])) {
            $attempts['count'] = (int) $attempts['count'] + 1;
            $_SESSION['login_attempts'] = $attempts;
            fail('Email atau kata sandi salah.', 401);
        }

        if ((int) $user['is_active'] !== 1) {
            fail('Akun Anda dinonaktifkan. Hubungi administrator sekolah.', 403);
        }

        if (password_needs_rehash((string) $user['password'], PASSWORD_DEFAULT)) {
            User::updatePassword((int) $user['id'], $password);
        }

        unset($_SESSION['login_attempts']);
        login_user($user);
        log_activity('login', 'Login ke sistem sebagai ' . (User::ROLE_LABEL[$user['role']] ?? $user['role']), (int) $user['id'], $user['name']);

        ok([
            'user'       => User::find((int) $user['id']),
            'csrf_token' => csrf_token(),
        ], 'Login berhasil. Selamat datang, ' . $user['name'] . '!');
    }

    public static function register(): void
    {
        verify_csrf();

        $data = [
            'name'     => (string) inp('name', ''),
            'email'    => (string) inp('email', ''),
            'password' => (string) inp('password', ''),
            'confirm'  => (string) inp('confirm_password', ''),
            'identifier' => (string) inp('identifier', ''),
            'class_id' => inp_int('class_id'),
        ];

        assert_valid($data, [
            'name'       => 'required|min:3|max:120',
            'email'      => 'required|email|max:150',
            'password'   => 'required|password',
            'confirm'    => 'required',
        ], [
            'name' => 'Nama lengkap', 'email' => 'Email institusi',
            'password' => 'Kata sandi', 'confirm' => 'Konfirmasi kata sandi',
        ]);

        if ($data['password'] !== $data['confirm']) {
            fail('Konfirmasi kata sandi tidak sama.', 422, ['errors' => ['confirm_password' => 'Konfirmasi kata sandi tidak sama.']]);
        }

        if (User::emailTaken($data['email'])) {
            fail('Email sudah terdaftar. Silakan gunakan email lain.', 422, ['errors' => ['email' => 'Email sudah terdaftar.']]);
        }

        $id = User::create([
            'name'          => $data['name'],
            'email'         => $data['email'],
            'password'      => $data['password'],
            'role'          => 'student',   // pendaftaran mandiri hanya untuk siswa
            'identifier'    => $data['identifier'] ?: null,
            'class_id'      => $data['class_id'] ?: null,
            'is_active'     => 1,
        ]);

        log_activity('register', 'Pendaftaran akun siswa baru: ' . $data['name'], $id, $data['name']);

        ok(['id' => $id], 'Akun berhasil dibuat. Silakan login.');
    }

    public static function logout(): void
    {
        $user = current_user();
        if ($user !== null) {
            log_activity('logout', 'Keluar dari sistem');
        }
        logout_user();
        ok(null, 'Anda telah keluar dari sistem.');
    }

    public static function updateProfile(): void
    {
        $user = require_login();
        verify_csrf();

        $data = [
            'name'       => (string) inp('name', ''),
            'phone'      => (string) inp('phone', ''),
            'identifier' => (string) inp('identifier', ''),
        ];

        assert_valid($data, [
            'name'  => 'required|min:3|max:120',
            'phone' => 'max:25',
        ], ['name' => 'Nama lengkap', 'phone' => 'Nomor telepon']);

        User::updateProfile((int) $user['id'], $data);
        log_activity('profile', 'Memperbarui profil akun');

        ok(['user' => User::find((int) $user['id'])], 'Profil berhasil diperbarui.');
    }

    public static function changePassword(): void
    {
        $user = require_login();
        verify_csrf();

        $current = (string) inp('current_password', '');
        $new     = (string) inp('new_password', '');
        $confirm = (string) inp('confirm_password', '');

        assert_valid(
            ['current_password' => $current, 'new_password' => $new, 'confirm_password' => $confirm],
            ['current_password' => 'required', 'new_password' => 'required|password', 'confirm_password' => 'required'],
            ['current_password' => 'Kata sandi saat ini', 'new_password' => 'Kata sandi baru', 'confirm_password' => 'Konfirmasi kata sandi']
        );

        $row = Database::one('SELECT password FROM users WHERE id = ?', [$user['id']]);
        if ($row === null || !password_verify($current, (string) $row['password'])) {
            fail('Kata sandi saat ini salah.', 422);
        }
        if ($new !== $confirm) {
            fail('Konfirmasi kata sandi baru tidak sama.', 422);
        }

        User::updatePassword((int) $user['id'], $new);
        log_activity('password', 'Mengubah kata sandi akun');

        ok(null, 'Kata sandi berhasil diubah.');
    }
}
