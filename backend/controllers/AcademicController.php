<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/validate.php';
require_once __DIR__ . '/../models/Academic.php';
require_once __DIR__ . '/../models/User.php';

/* ==============================================================
   Controller: Progres Akademik
   ============================================================== */

final class AcademicController
{
    /** Ringkasan akademik sesuai role yang login. */
    public static function overview(): void
    {
        $user = require_login();

        if ($user['role'] === 'student') {
            $summary = Academic::studentSummary((int) $user['id']);
            $summary['recent_scores'] = Academic::scores(['student_id' => (int) $user['id'], 'limit' => 8]);
            ok(['scope' => 'student', 'summary' => $summary]);
        }

        $classId = (int) ($_GET['class_id'] ?? 0);
        $classes = User::classes();

        if ($user['role'] === 'teacher') {
            $teacherClasses = Database::all(
                'SELECT DISTINCT c.id, c.name FROM classes c
                 LEFT JOIN subjects s ON s.class_id = c.id
                 WHERE s.teacher_id = ? OR c.homeroom_teacher_id = ?
                 ORDER BY c.name',
                [(int) $user['id'], (int) $user['id']]
            );
            if ($classId <= 0 && $teacherClasses !== []) {
                $classId = (int) $teacherClasses[0]['id'];
            }
            $subjects = Academic::subjects((int) $user['id']);
            $classes = $teacherClasses !== [] ? $teacherClasses : $classes;
        } else {
            if ($classId <= 0) {
                $busiest = Database::one(
                    'SELECT class_id FROM users
                     WHERE role = "student" AND is_active = 1 AND class_id IS NOT NULL
                     GROUP BY class_id ORDER BY COUNT(*) DESC LIMIT 1'
                );
                $classId = $busiest ? (int) $busiest['class_id'] : ($classes !== [] ? (int) $classes[0]['id'] : 0);
            }
            $subjects = Academic::subjects(null, $classId > 0 ? $classId : null);
        }

        $students = Academic::classProgress($classId);
        foreach ($students as &$s) {
            $s['grade'] = Academic::grade($s['average'] === null ? null : (float) $s['average']);
            $s['average'] = $s['average'] === null ? null : (float) $s['average'];
            $s['score_count'] = (int) $s['score_count'];
        }

        $averages = array_values(array_filter(array_map(
            static fn($s) => $s['average'] === null ? null : (float) $s['average'],
            $students
        ), static fn($v) => $v !== null));

        ok([
            'scope'        => $user['role'],
            'classes'      => $classes,
            'class_id'     => $classId,
            'subjects'     => $subjects,
            'students'     => $students,
            'class_average' => $averages === [] ? null : round(array_sum($averages) / count($averages), 2),
            'global'       => Academic::globalStats(),
            'can_edit'     => in_array($user['role'], ['admin', 'teacher'], true),
        ]);
    }

    public static function studentDetail(): void
    {
        $user = require_login();
        $studentId = (int) ($_GET['student_id'] ?? 0);

        if ($user['role'] === 'student') {
            $studentId = (int) $user['id'];
        }

        $student = User::find($studentId);
        if ($student === null || $student['role'] !== 'student') {
            fail('Data siswa tidak ditemukan.', 404);
        }

        $summary = Academic::studentSummary($studentId);
        $summary['recent_scores'] = Academic::scores(['student_id' => $studentId, 'limit' => 30]);

        ok(['scope' => $user['role'], 'summary' => $summary]);
    }

    public static function scores(): void
    {
        $user = require_login();

        $filters = [
            'student_id' => $_GET['student_id'] ?? null,
            'subject_id' => $_GET['subject_id'] ?? null,
            'class_id'   => $_GET['class_id'] ?? null,
            'type'       => $_GET['type'] ?? null,
            'limit'      => $_GET['limit'] ?? null,
        ];

        if ($user['role'] === 'student') {
            $filters['student_id'] = (int) $user['id'];
        }
        if ($user['role'] === 'teacher') {
            $filters['teacher_id'] = (int) $user['id'];
        }

        ok(['scores' => Academic::scores($filters)]);
    }

    public static function saveScore(): void
    {
        $user = require_role('admin', 'teacher');
        verify_csrf();

        $data = [
            'id'         => inp_int('id'),
            'subject_id' => inp_int('subject_id'),
            'student_id' => inp_int('student_id'),
            'type'       => (string) inp('type', 'assignment'),
            'title'      => (string) inp('title', ''),
            'score'      => inp('score', ''),
            'max_score'  => inp('max_score', 100),
            'weight'     => inp('weight', 1),
            'score_date' => (string) inp('score_date', date('Y-m-d')),
        ];

        assert_valid($data, [
            'subject_id' => 'required|int',
            'student_id' => 'required|int',
            'type'       => 'required|in:assignment,exam',
            'title'      => 'required|min:3|max:120',
            'score'      => 'required|numeric',
            'max_score'  => 'required|numeric',
            'weight'     => 'required|numeric',
            'score_date' => 'required|date',
        ], [
            'subject_id' => 'Mata pelajaran', 'student_id' => 'Siswa', 'type' => 'Jenis nilai',
            'title' => 'Judul penilaian', 'score' => 'Nilai', 'max_score' => 'Nilai maksimal',
            'weight' => 'Bobot', 'score_date' => 'Tanggal',
        ]);

        $subject = Database::one('SELECT * FROM subjects WHERE id = ?', [$data['subject_id']]);
        if ($subject === null) {
            fail('Mata pelajaran tidak ditemukan.', 404);
        }
        if ($user['role'] === 'teacher' && (int) $subject['teacher_id'] !== (int) $user['id']) {
            fail('Anda hanya dapat mengelola nilai untuk mata pelajaran yang Anda ampu.', 403);
        }

        $student = User::find($data['student_id']);
        if ($student === null || $student['role'] !== 'student') {
            fail('Siswa tidak ditemukan.', 404);
        }

        $max = (float) $data['max_score'];
        $score = (float) $data['score'];
        if ($max <= 0) {
            fail('Nilai maksimal harus lebih dari 0.', 422);
        }
        if ($score < 0 || $score > $max) {
            fail('Nilai harus berada di antara 0 dan ' . $max . '.', 422, [
                'errors' => ['score' => 'Nilai tidak boleh melebihi nilai maksimal.'],
            ]);
        }

        $weight = (float) $data['weight'];
        if ($weight <= 0) {
            $weight = 1;
        }

        $id = Academic::saveScore([
            'id'         => $data['id'],
            'subject_id' => $data['subject_id'],
            'student_id' => $data['student_id'],
            'type'       => $data['type'],
            'title'      => $data['title'],
            'score'      => $score,
            'max_score'  => $max,
            'weight'     => $weight,
            'score_date' => $data['score_date'],
        ]);

        log_activity('score', ($data['id'] > 0 ? 'Memperbarui' : 'Menambahkan') . ' nilai ' . $subject['name']
            . ' untuk ' . $student['name'] . ' (' . $score . '/' . $max . ')');

        ok(['id' => $id], 'Nilai berhasil disimpan.');
    }

    public static function deleteScore(): void
    {
        $user = require_role('admin', 'teacher');
        verify_csrf();

        $id = inp_int('id');
        $score = Academic::findScore($id);
        if ($score === null) {
            fail('Nilai tidak ditemukan.', 404);
        }

        if ($user['role'] === 'teacher') {
            $subject = Database::one('SELECT teacher_id FROM subjects WHERE id = ?', [(int) $score['subject_id']]);
            if ($subject === null || (int) $subject['teacher_id'] !== (int) $user['id']) {
                fail('Anda hanya dapat menghapus nilai pada mata pelajaran yang Anda ampu.', 403);
            }
        }

        Academic::deleteScore($id);
        log_activity('score', 'Menghapus nilai #' . $id);

        ok(null, 'Nilai berhasil dihapus.');
    }

    /** Daftar mata pelajaran + opsi untuk form. */
    public static function subjects(): void
    {
        $user = require_login();

        $teacherId = $user['role'] === 'teacher' ? (int) $user['id'] : null;
        $subjects = Academic::subjects($teacherId);

        ok([
            'subjects' => $subjects,
            'teachers' => $user['role'] === 'admin' ? User::teachers() : [],
            'classes'  => User::classes(),
        ]);
    }
}
