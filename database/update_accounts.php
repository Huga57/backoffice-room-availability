<?php
declare(strict_types=1);

/**
 * Membuat / memperbarui akun siswa & wali kelas sesuai permintaan sekolah.
 * Akun admin TIDAK disentuh sama sekali.
 *
 * Jalankan:
 *   C:\xampp\php\php.exe database\update_accounts.php
 */

require_once __DIR__ . '/../backend/config/database.php';

$students = [
    ['email' => '47@student.smktelkom-pwt.sch.id', 'name' => 'Siswa 47', 'identifier' => '47'],
    ['email' => '77@student.smktelkom-pwt.sch.id', 'name' => 'Siswa 77', 'identifier' => '77'],
    ['email' => '26@student.smktelkom-pwt.sch.id', 'name' => 'Siswa 26', 'identifier' => '26'],
    ['email' => '50@student.smktelkom-pwt.sch.id', 'name' => 'Siswa 50', 'identifier' => '50'],
    ['email' => '41@student.smktelkom-pwt.sch.id', 'name' => 'Siswa 41', 'identifier' => '41'],
];
$studentPassword = 'hihuuu123';

$teacher = [
    'email'    => 'ibu.peri@smktelkom-pwt.sch.id',
    'name'     => 'Ibu Peri',
    'identifier' => 'NIP-2024-001',
];
$teacherPassword = 'Nadia0mdpl';

/* ------------------------------------------------------------ */

$pdo = Database::pdo();
$report = [];

// Kelas pertama (kalau ada) supaya siswa punya class_id.
$classId = (int) ($pdo->query('SELECT id FROM classes ORDER BY id LIMIT 1')->fetchColumn() ?: 0);

$find = $pdo->prepare('SELECT id, role FROM users WHERE email = ? LIMIT 1');
$insertStudent = $pdo->prepare(
    'INSERT INTO users (name, email, password, role, identifier, class_id, is_active)
     VALUES (?, ?, ?, "student", ?, ?, 1)'
);
$insertTeacher = $pdo->prepare(
    'INSERT INTO users (name, email, password, role, identifier, subject_focus, is_active)
     VALUES (?, ?, ?, "teacher", ?, "Wali Kelas", 1)'
);
$updatePassword = $pdo->prepare('UPDATE users SET password = ?, is_active = 1 WHERE id = ?');

foreach ($students as $s) {
    $find->execute([$s['email']]);
    $existing = $find->fetch();

    if ($existing) {
        if ($existing['role'] !== 'student') {
            $report[] = "LEWATI {$s['email']} — email sudah dipakai role '{$existing['role']}'.";
            continue;
        }
        $updatePassword->execute([password_hash($studentPassword, PASSWORD_BCRYPT), $existing['id']]);
        $report[] = "UPDATE siswa {$s['email']} (id {$existing['id']})";
    } else {
        $insertStudent->execute([
            $s['name'],
            $s['email'],
            password_hash($studentPassword, PASSWORD_BCRYPT),
            $s['identifier'],
            $classId > 0 ? $classId : null,
        ]);
        $report[] = "BUAT siswa {$s['email']} (id " . $pdo->lastInsertId() . ')';
    }
}

$find->execute([$teacher['email']]);
$existingTeacher = $find->fetch();
if ($existingTeacher) {
    if ($existingTeacher['role'] !== 'teacher') {
        $report[] = "LEWATI {$teacher['email']} — email sudah dipakai role '{$existingTeacher['role']}'.";
    } else {
        $updatePassword->execute([password_hash($teacherPassword, PASSWORD_BCRYPT), $existingTeacher['id']]);
        $report[] = "UPDATE guru {$teacher['email']} (id {$existingTeacher['id']})";
    }
} else {
    $insertTeacher->execute([
        $teacher['name'],
        $teacher['email'],
        password_hash($teacherPassword, PASSWORD_BCRYPT),
        $teacher['identifier'],
    ]);
    $report[] = "BUAT guru {$teacher['email']} (id " . $pdo->lastInsertId() . ')';
}

// Pastikan wali kelas terhubung ke kelas pertama (kolom homeroom_teacher_id).
$teacherId = (int) ($pdo->query(
    "SELECT id FROM users WHERE email = 'ibu.peri@smktelkom-pwt.sch.id' LIMIT 1"
)->fetchColumn() ?: 0);
if ($teacherId > 0 && $classId > 0) {
    $pdo->prepare('UPDATE classes SET homeroom_teacher_id = ? WHERE id = ? AND (homeroom_teacher_id IS NULL OR homeroom_teacher_id = 0)')
        ->execute([$teacherId, $classId]);
    $report[] = "SET wali kelas kelas #$classId -> Ibu Peri";
}

echo implode(PHP_EOL, $report) . PHP_EOL;

$admin = $pdo->query("SELECT email FROM users WHERE role = 'admin' ORDER BY id LIMIT 1")->fetchColumn();
echo "Admin (tidak diubah): $admin" . PHP_EOL;
echo 'Total user: ' . $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn() . PHP_EOL;
