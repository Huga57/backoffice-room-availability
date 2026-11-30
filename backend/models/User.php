<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/config.php';

/* ==============================================================
   Model: User
   ============================================================== */

final class User
{
    public const ROLE_LABEL = [
        'admin'   => 'Admin',
        'teacher' => 'Guru / Wali Kelas',
        'student' => 'Siswa',
    ];

    private const SELECT = 'SELECT u.*, c.name AS class_name
                            FROM users u
                            LEFT JOIN classes c ON c.id = u.class_id';

    public static function find(int $id): ?array
    {
        $row = Database::one(self::SELECT . ' WHERE u.id = ? LIMIT 1', [$id]);
        if ($row) {
            unset($row['password']);
        }
        return $row;
    }

    public static function findByEmail(string $email): ?array
    {
        return Database::one('SELECT * FROM users WHERE email = ? LIMIT 1', [$email]);
    }

    public static function all(array $filters = []): array
    {
        $sql = self::SELECT;
        $where = [];
        $params = [];

        if (!empty($filters['search'])) {
            $where[] = '(u.name LIKE ? OR u.email LIKE ? OR u.identifier LIKE ?)';
            $like = '%' . $filters['search'] . '%';
            array_push($params, $like, $like, $like);
        }
        if (!empty($filters['role'])) {
            $where[] = 'u.role = ?';
            $params[] = $filters['role'];
        }
        if (isset($filters['is_active']) && $filters['is_active'] !== '') {
            $where[] = 'u.is_active = ?';
            $params[] = (int) $filters['is_active'];
        }
        if (!empty($filters['class_id'])) {
            $where[] = 'u.class_id = ?';
            $params[] = (int) $filters['class_id'];
        }

        if ($where !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }

        $sql .= ' ORDER BY FIELD(u.role, "admin", "teacher", "student"), u.name ASC';

        $rows = Database::all($sql, $params);
        foreach ($rows as &$row) {
            unset($row['password']);
        }
        return $rows;
    }

    public static function teachers(): array
    {
        return Database::all(
            'SELECT id, name, email, identifier, subject_focus FROM users
             WHERE role = "teacher" AND is_active = 1 ORDER BY name'
        );
    }

    public static function students(?int $classId = null): array
    {
        $sql = 'SELECT u.id, u.name, u.identifier, u.class_id, c.name AS class_name
                FROM users u LEFT JOIN classes c ON c.id = u.class_id
                WHERE u.role = "student" AND u.is_active = 1';
        $params = [];
        if ($classId !== null && $classId > 0) {
            $sql .= ' AND u.class_id = ?';
            $params[] = $classId;
        }
        $sql .= ' ORDER BY c.name, u.name';
        return Database::all($sql, $params);
    }

    public static function classes(): array
    {
        return Database::all(
            'SELECT c.*, u.name AS homeroom_teacher, r.name AS room_name
             FROM classes c
             LEFT JOIN users u ON u.id = c.homeroom_teacher_id
             LEFT JOIN rooms r ON r.id = c.room_id
             ORDER BY c.name'
        );
    }

    public static function create(array $d): int
    {
        Database::run(
            'INSERT INTO users (name, email, password, role, identifier, phone, class_id, subject_focus, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $d['name'],
                $d['email'],
                password_hash($d['password'], PASSWORD_DEFAULT),
                $d['role'],
                $d['identifier'] ?? null,
                $d['phone'] ?? null,
                !empty($d['class_id']) ? (int) $d['class_id'] : null,
                $d['subject_focus'] ?? null,
                isset($d['is_active']) ? (int) $d['is_active'] : 1,
            ]
        );
        return (int) Database::pdo()->lastInsertId();
    }

    public static function update(int $id, array $d): void
    {
        $fields = [
            'name'          => $d['name'],
            'email'         => $d['email'],
            'role'          => $d['role'],
            'identifier'    => $d['identifier'] ?? null,
            'phone'         => $d['phone'] ?? null,
            'class_id'      => !empty($d['class_id']) ? (int) $d['class_id'] : null,
            'subject_focus' => $d['subject_focus'] ?? null,
        ];

        if (!empty($d['is_active']) || (isset($d['is_active']) && (string) $d['is_active'] === '0')) {
            $fields['is_active'] = (int) $d['is_active'];
        }

        $sets = [];
        $params = [];
        foreach ($fields as $col => $val) {
            $sets[] = "$col = ?";
            $params[] = $val;
        }

        if (!empty($d['password'])) {
            $sets[] = 'password = ?';
            $params[] = password_hash($d['password'], PASSWORD_DEFAULT);
        }

        $params[] = $id;
        Database::run('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?', $params);
    }

    public static function setActive(int $id, bool $active): void
    {
        Database::run('UPDATE users SET is_active = ? WHERE id = ?', [$active ? 1 : 0, $id]);
    }

    public static function updatePassword(int $id, string $newPassword): void
    {
        Database::run('UPDATE users SET password = ? WHERE id = ?', [
            password_hash($newPassword, PASSWORD_DEFAULT),
            $id,
        ]);
    }

    public static function updateProfile(int $id, array $d): void
    {
        Database::run(
            'UPDATE users SET name = ?, phone = ?, identifier = ? WHERE id = ?',
            [$d['name'], $d['phone'] ?? null, $d['identifier'] ?? null, $id]
        );
    }

    public static function delete(int $id): void
    {
        Database::run('DELETE FROM users WHERE id = ?', [$id]);
    }

    public static function emailTaken(string $email, ?int $exceptId = null): bool
    {
        $sql = 'SELECT id FROM users WHERE email = ?';
        $params = [$email];
        if ($exceptId !== null) {
            $sql .= ' AND id <> ?';
            $params[] = $exceptId;
        }
        return Database::one($sql . ' LIMIT 1', $params) !== null;
    }

    public static function stats(): array
    {
        $row = Database::one(
            'SELECT
                SUM(role = "admin")   AS admins,
                SUM(role = "teacher") AS teachers,
                SUM(role = "student") AS students,
                SUM(is_active = 1)    AS active,
                COUNT(*)              AS total
             FROM users'
        );
        return array_map('intval', $row ?? []);
    }
}
