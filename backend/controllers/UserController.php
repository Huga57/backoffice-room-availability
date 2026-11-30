<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/validate.php';
require_once __DIR__ . '/../models/User.php';

/* ==============================================================
   Controller: Manajemen Pengguna
   ============================================================== */

final class UserController
{
    public static function index(): void
    {
        require_role('admin');

        $users = User::all([
            'search'    => (string) ($_GET['search'] ?? ''),
            'role'      => (string) ($_GET['role'] ?? ''),
            'is_active' => $_GET['is_active'] ?? '',
            'class_id'  => $_GET['class_id'] ?? '',
        ]);

        ok([
            'users'   => $users,
            'stats'   => User::stats(),
            'classes' => User::classes(),
            'roles'   => User::ROLE_LABEL,
        ]);
    }

    public static function store(): void
    {
        require_role('admin');
        verify_csrf();

        $data = self::payload(true);

        if (User::emailTaken($data['email'])) {
            fail('Email sudah terdaftar.', 422, ['errors' => ['email' => 'Email sudah terdaftar.']]);
        }

        $id = User::create($data);
        log_activity('user', 'Menambahkan pengguna ' . $data['name'] . ' (' . (User::ROLE_LABEL[$data['role']] ?? $data['role']) . ')');

        ok(['user' => User::find($id)], 'Pengguna berhasil ditambahkan.');
    }

    public static function update(): void
    {
        $admin = require_role('admin');
        verify_csrf();

        $id = inp_int('id');
        $existing = User::find($id);
        if ($existing === null) {
            fail('Pengguna tidak ditemukan.', 404);
        }

        $data = self::payload(false);

        if (User::emailTaken($data['email'], $id)) {
            fail('Email sudah dipakai pengguna lain.', 422, ['errors' => ['email' => 'Email sudah dipakai.']]);
        }

        // Admin tidak boleh menurunkan role dirinya sendiri (mencegah kehilangan akses).
        if ($id === (int) $admin['id'] && $data['role'] !== 'admin') {
            fail('Anda tidak dapat mengubah role akun Anda sendiri.', 422);
        }

        User::update($id, $data);
        log_activity('user', 'Memperbarui data pengguna ' . $data['name']);

        ok(['user' => User::find($id)], 'Data pengguna berhasil diperbarui.');
    }

    public static function toggle(): void
    {
        $admin = require_role('admin');
        verify_csrf();

        $id = inp_int('id');
        if ($id === (int) $admin['id']) {
            fail('Anda tidak dapat menonaktifkan akun sendiri.', 422);
        }

        $user = User::find($id);
        if ($user === null) {
            fail('Pengguna tidak ditemukan.', 404);
        }

        $active = (int) $user['is_active'] === 1 ? false : true;
        User::setActive($id, $active);

        log_activity('user', ($active ? 'Mengaktifkan' : 'Menonaktifkan') . ' akun ' . $user['name']);

        ok(['user' => User::find($id)], 'Akun ' . $user['name'] . ' berhasil ' . ($active ? 'diaktifkan' : 'dinonaktifkan') . '.');
    }

    public static function destroy(): void
    {
        $admin = require_role('admin');
        verify_csrf();

        $id = inp_int('id');
        if ($id === (int) $admin['id']) {
            fail('Anda tidak dapat menghapus akun sendiri.', 422);
        }

        $user = User::find($id);
        if ($user === null) {
            fail('Pengguna tidak ditemukan.', 404);
        }

        $active = Database::one(
            'SELECT COUNT(*) AS c FROM bookings WHERE user_id = ? AND status IN ("pending","approved") AND booking_date >= CURDATE()',
            [$id]
        );
        if ((int) ($active['c'] ?? 0) > 0) {
            fail('Pengguna masih memiliki booking aktif. Nonaktifkan akun sebagai gantinya.', 409);
        }

        User::delete($id);
        log_activity('user', 'Menghapus pengguna ' . $user['name']);

        ok(null, 'Pengguna ' . $user['name'] . ' berhasil dihapus.');
    }

    /** Data pendukung form (kelas, guru, siswa) — boleh diakses semua user login. */
    public static function meta(): void
    {
        require_login();

        ok([
            'classes' => User::classes(),
            'teachers' => User::teachers(),
            'students' => User::students(),
            'roles' => User::ROLE_LABEL,
        ]);
    }

    private static function payload(bool $requirePassword): array
    {
        $data = [
            'name'          => (string) inp('name', ''),
            'email'         => (string) inp('email', ''),
            'role'          => (string) inp('role', 'student'),
            'identifier'    => (string) inp('identifier', ''),
            'phone'         => (string) inp('phone', ''),
            'class_id'      => inp_int('class_id'),
            'subject_focus' => (string) inp('subject_focus', ''),
            'password'      => (string) inp('password', ''),
            'is_active'     => inp('is_active', 1),
        ];

        $rules = [
            'name'  => 'required|min:3|max:120',
            'email' => 'required|email|max:150',
            'role'  => 'required|in:admin,teacher,student',
            'phone' => 'max:25',
        ];
        if ($requirePassword) {
            $rules['password'] = 'required|password';
        } elseif ($data['password'] !== '') {
            $rules['password'] = 'password';
        }

        assert_valid($data, $rules, [
            'name' => 'Nama lengkap', 'email' => 'Email', 'role' => 'Role',
            'password' => 'Kata sandi', 'phone' => 'Nomor telepon',
        ]);

        if ($data['role'] === 'student' && $data['class_id'] <= 0) {
            fail('Siswa wajib memiliki kelas.', 422, ['errors' => ['class_id' => 'Pilih kelas untuk siswa.']]);
        }
        if ($data['role'] !== 'student') {
            $data['class_id'] = 0;
        }
        if ($data['role'] !== 'teacher') {
            $data['subject_focus'] = '';
        }

        $data['is_active'] = (string) $data['is_active'] === '0' ? 0 : 1;

        return $data;
    }
}
