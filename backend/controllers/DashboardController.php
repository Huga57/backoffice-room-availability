<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../models/Room.php';
require_once __DIR__ . '/../models/Booking.php';
require_once __DIR__ . '/../models/User.php';
require_once __DIR__ . '/../models/Academic.php';
require_once __DIR__ . '/../models/Activity.php';

/* ==============================================================
   Controller: Dashboard
   ============================================================== */

final class DashboardController
{
    public static function summary(): void
    {
        $user = require_login();

        $roomStats    = Room::stats();
        $bookingStats = Booking::stats($user['role'] === 'admin' ? null : (int) $user['id']);
        $userStats    = User::stats();
        $academic     = Academic::globalStats();

        $payload = [
            'scope'  => $user['role'],
            'user'   => $user,
            'rooms'  => $roomStats,
            'bookings' => $bookingStats,
            'users'  => $userStats,
            'academic' => $academic,
            'weekly' => Booking::weeklySeries(),
            'today'  => Booking::todaySchedule(),
            'rooms_overview' => array_slice(Room::all(), 0, 6),
            'recent_activity' => Activity::recent(6),
        ];

        if ($user['role'] === 'student') {
            $summary = Academic::studentSummary((int) $user['id']);
            $payload['academic_mine'] = [
                'overall'      => $summary['overall'],
                'grade'        => $summary['grade'],
                'subject_count'=> $summary['subject_count'],
                'best_subject' => $summary['best_subject'],
                'trend'        => $summary['trend'],
                'subjects'     => $summary['subjects'],
            ];
        }

        if ($user['role'] === 'teacher') {
            $payload['my_bookings'] = Booking::all(['user_id' => (int) $user['id'], 'limit' => 5]);
            $payload['pending_total'] = $bookingStats['pending'];
        }

        ok($payload);
    }
}
