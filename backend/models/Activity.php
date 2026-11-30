<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

/* ==============================================================
   Model: ActivityLog
   ============================================================== */

final class Activity
{
    public static function recent(int $limit = 8): array
    {
        return Database::all(
            'SELECT * FROM activity_logs ORDER BY created_at DESC, id DESC LIMIT ' . max(1, $limit)
        );
    }

    public static function all(array $filters = []): array
    {
        $sql = 'SELECT * FROM activity_logs';
        $where = [];
        $params = [];

        if (!empty($filters['search'])) {
            $where[] = '(description LIKE ? OR user_name LIKE ?)';
            $like = '%' . $filters['search'] . '%';
            array_push($params, $like, $like);
        }
        if (!empty($filters['action'])) {
            $where[] = 'action = ?';
            $params[] = $filters['action'];
        }

        if ($where !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }

        $sql .= ' ORDER BY created_at DESC, id DESC LIMIT ' . max(1, (int) ($filters['limit'] ?? 50));

        return Database::all($sql, $params);
    }
}
