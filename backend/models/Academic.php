<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

/* ==============================================================
   Model: Academic (mata pelajaran, nilai, progres)
   ============================================================== */

final class Academic
{
    public static function subjects(?int $teacherId = null, ?int $classId = null): array
    {
        $sql = 'SELECT s.*, t.name AS teacher_name, c.name AS class_name,
                       (SELECT COUNT(*) FROM scores sc WHERE sc.subject_id = s.id) AS score_count
                FROM subjects s
                LEFT JOIN users t ON t.id = s.teacher_id
                LEFT JOIN classes c ON c.id = s.class_id';
        $where = [];
        $params = [];

        if ($teacherId !== null) {
            $where[] = 's.teacher_id = ?';
            $params[] = $teacherId;
        }
        if ($classId !== null) {
            $where[] = 's.class_id = ?';
            $params[] = $classId;
        }
        if ($where !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY c.name, s.name';

        return Database::all($sql, $params);
    }

    public static function scores(array $filters = []): array
    {
        $sql = 'SELECT sc.*, s.name AS subject_name, s.code AS subject_code,
                       u.name AS student_name, u.identifier AS student_identifier,
                       c.name AS class_name
                FROM scores sc
                JOIN subjects s ON s.id = sc.subject_id
                JOIN users u ON u.id = sc.student_id
                LEFT JOIN classes c ON c.id = u.class_id';
        $where = [];
        $params = [];

        if (!empty($filters['student_id'])) {
            $where[] = 'sc.student_id = ?';
            $params[] = (int) $filters['student_id'];
        }
        if (!empty($filters['subject_id'])) {
            $where[] = 'sc.subject_id = ?';
            $params[] = (int) $filters['subject_id'];
        }
        if (!empty($filters['class_id'])) {
            $where[] = 'u.class_id = ?';
            $params[] = (int) $filters['class_id'];
        }
        if (!empty($filters['type'])) {
            $where[] = 'sc.type = ?';
            $params[] = $filters['type'];
        }
        if (!empty($filters['teacher_id'])) {
            $where[] = 's.teacher_id = ?';
            $params[] = (int) $filters['teacher_id'];
        }

        if ($where !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY sc.score_date DESC, sc.id DESC';

        if (!empty($filters['limit'])) {
            $sql .= ' LIMIT ' . max(1, (int) $filters['limit']);
        }

        $rows = Database::all($sql, $params);
        foreach ($rows as &$row) {
            $row['percent'] = self::percent((float) $row['score'], (float) $row['max_score']);
            $row['type_label'] = $row['type'] === 'exam' ? 'Ujian' : 'Tugas';
        }
        return $rows;
    }

    public static function percent(float $score, float $max): float
    {
        return $max > 0 ? round($score / $max * 100, 2) : 0.0;
    }

    public static function saveScore(array $d): int
    {
        if (!empty($d['id'])) {
            Database::run(
                'UPDATE scores SET subject_id = ?, student_id = ?, type = ?, title = ?, score = ?,
                        max_score = ?, weight = ?, score_date = ? WHERE id = ?',
                [
                    (int) $d['subject_id'], (int) $d['student_id'], $d['type'], $d['title'],
                    (float) $d['score'], (float) ($d['max_score'] ?? 100), (float) ($d['weight'] ?? 1),
                    $d['score_date'], (int) $d['id'],
                ]
            );
            return (int) $d['id'];
        }

        Database::run(
            'INSERT INTO scores (subject_id, student_id, type, title, score, max_score, weight, score_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
                (int) $d['subject_id'], (int) $d['student_id'], $d['type'], $d['title'],
                (float) $d['score'], (float) ($d['max_score'] ?? 100), (float) ($d['weight'] ?? 1),
                $d['score_date'],
            ]
        );
        return (int) Database::pdo()->lastInsertId();
    }

    public static function deleteScore(int $id): void
    {
        Database::run('DELETE FROM scores WHERE id = ?', [$id]);
    }

    public static function findScore(int $id): ?array
    {
        return Database::one('SELECT * FROM scores WHERE id = ? LIMIT 1', [$id]);
    }

    /** Ringkasan progres satu siswa (per mata pelajaran + tren bulanan). */
    public static function studentSummary(int $studentId): array
    {
        $student = Database::one(
            'SELECT u.id, u.name, u.identifier, u.email, c.name AS class_name, c.id AS class_id
             FROM users u LEFT JOIN classes c ON c.id = u.class_id
             WHERE u.id = ? LIMIT 1',
            [$studentId]
        );

        $subjects = Database::all(
            'SELECT s.id, s.name, s.code, t.name AS teacher_name,
                    COUNT(sc.id) AS total_scores,
                    ROUND(AVG(CASE WHEN sc.type = "assignment" THEN sc.score / sc.max_score * 100 END), 2) AS assignment_avg,
                    ROUND(AVG(CASE WHEN sc.type = "exam" THEN sc.score / sc.max_score * 100 END), 2) AS exam_avg,
                    ROUND(SUM(sc.score / sc.max_score * 100 * sc.weight) / NULLIF(SUM(sc.weight), 0), 2) AS average,
                    MIN(ROUND(sc.score / sc.max_score * 100, 2)) AS min_score,
                    MAX(ROUND(sc.score / sc.max_score * 100, 2)) AS max_score
             FROM scores sc
             JOIN subjects s ON s.id = sc.subject_id
             LEFT JOIN users t ON t.id = s.teacher_id
             WHERE sc.student_id = ?
             GROUP BY s.id
             ORDER BY s.name',
            [$studentId]
        );

        foreach ($subjects as &$s) {
            $s['average']        = $s['average'] === null ? null : (float) $s['average'];
            $s['assignment_avg'] = $s['assignment_avg'] === null ? null : (float) $s['assignment_avg'];
            $s['exam_avg']       = $s['exam_avg'] === null ? null : (float) $s['exam_avg'];
            $s['total_scores']   = (int) $s['total_scores'];
            $s['grade']          = self::grade($s['average']);
        }

        $trend = Database::all(
            'SELECT DATE_FORMAT(sc.score_date, "%Y-%m") AS month,
                    DATE_FORMAT(sc.score_date, "%b") AS label,
                    ROUND(AVG(sc.score / sc.max_score * 100), 2) AS average
             FROM scores sc
             WHERE sc.student_id = ?
             GROUP BY month ORDER BY month',
            [$studentId]
        );
        foreach ($trend as &$t) {
            $t['average'] = (float) $t['average'];
        }

        $allScores = array_column($subjects, 'average');
        $allScores = array_values(array_filter($allScores, static fn($v) => $v !== null));
        $overall = $allScores === [] ? null : round(array_sum($allScores) / count($allScores), 2);

        $best = $subjects[0] ?? null;
        foreach ($subjects as $s) {
            if ($s['average'] !== null && ($best === null || $best['average'] === null || $s['average'] > $best['average'])) {
                $best = $s;
            }
        }

        return [
            'student'       => $student,
            'subjects'      => $subjects,
            'trend'         => $trend,
            'overall'       => $overall,
            'grade'         => self::grade($overall),
            'subject_count' => count($subjects),
            'score_count'   => array_sum(array_column($subjects, 'total_scores')),
            'best_subject'  => $best ? ['name' => $best['name'], 'average' => $best['average']] : null,
        ];
    }

    public static function grade(?float $avg): string
    {
        if ($avg === null) {
            return '-';
        }
        if ($avg >= 90) return 'A';
        if ($avg >= 80) return 'B';
        if ($avg >= 70) return 'C';
        if ($avg >= 60) return 'D';
        return 'E';
    }

    /** Rekap seluruh siswa dalam satu kelas (untuk guru / admin). */
    public static function classProgress(int $classId): array
    {
        return Database::all(
            'SELECT u.id, u.name, u.identifier,
                    COUNT(sc.id) AS score_count,
                    ROUND(AVG(sc.score / sc.max_score * 100), 2) AS average,
                    ROUND(MIN(sc.score / sc.max_score * 100), 2) AS min_score,
                    ROUND(MAX(sc.score / sc.max_score * 100), 2) AS max_score
             FROM users u
             LEFT JOIN scores sc ON sc.student_id = u.id
             WHERE u.role = "student" AND u.is_active = 1 AND u.class_id = ?
             GROUP BY u.id
             ORDER BY average DESC, u.name',
            [$classId]
        );
    }

    /** Statistik akademik global (dashboard). */
    public static function globalStats(): array
    {
        $row = Database::one(
            'SELECT ROUND(AVG(score / max_score * 100), 2) AS average,
                    COUNT(*) AS total_scores,
                    COUNT(DISTINCT student_id) AS students_with_scores
             FROM scores'
        ) ?? [];

        $classAvg = Database::all(
            'SELECT c.name AS class_name,
                    ROUND(AVG(sc.score / sc.max_score * 100), 2) AS average
             FROM scores sc
             JOIN users u ON u.id = sc.student_id
             JOIN classes c ON c.id = u.class_id
             GROUP BY c.id ORDER BY c.name'
        );

        return [
            'average'  => $row['average'] === null ? null : (float) $row['average'],
            'total_scores' => (int) ($row['total_scores'] ?? 0),
            'students_with_scores' => (int) ($row['students_with_scores'] ?? 0),
            'by_class' => array_map(static fn($r) => [
                'label'   => $r['class_name'],
                'average' => (float) $r['average'],
            ], $classAvg),
        ];
    }
}
