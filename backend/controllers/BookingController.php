<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/validate.php';
require_once __DIR__ . '/../models/Booking.php';
require_once __DIR__ . '/../models/Room.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../models/BookingLog.php';

/* ==============================================================
   Controller: Peminjaman (booking)
   ============================================================== */

final class BookingController
{
    public static function index(): void
    {
        $user = require_login();

        $filters = [
            'status'  => (string) ($_GET['status'] ?? 'all'),
            'room_id' => $_GET['room_id'] ?? null,
            'date'    => $_GET['date'] ?? null,
            'search'  => (string) ($_GET['search'] ?? ''),
            'from'    => $_GET['from'] ?? null,
            'to'      => $_GET['to'] ?? null,
            'limit'   => $_GET['limit'] ?? null,
        ];

        // Guru & siswa hanya melihat booking milik sendiri.
        if ($user['role'] !== 'admin') {
            $filters['user_id'] = (int) $user['id'];
        }

        $bookings = Booking::all($filters);

        ok([
            'bookings' => $bookings,
            'stats'    => Booking::stats($user['role'] === 'admin' ? null : (int) $user['id']),
            'scope'    => $user['role'],
        ]);
    }

    public static function show(): void
    {
        $user = require_login();
        $id = (int) ($_GET['id'] ?? 0);
        $booking = Booking::find($id);

        if ($booking === null) {
            fail('Booking tidak ditemukan.', 404);
        }
        if ($user['role'] !== 'admin' && (int) $booking['user_id'] !== (int) $user['id']) {
            fail('Anda tidak berhak melihat booking ini.', 403);
        }

        ok([
            'booking' => $booking,
            'logs'    => BookingLog::forBooking($id),
        ]);
    }

    public static function store(): void
    {
        $user = require_role('admin', 'teacher');
        verify_csrf();

        $data = [
            'room_id'      => inp_int('room_id'),
            'booking_date' => (string) inp('booking_date', ''),
            'start_time'   => normalize_time((string) inp('start_time', '')),
            'end_time'     => normalize_time((string) inp('end_time', '')),
            'purpose'      => (string) inp('purpose', ''),
            'notes'        => trim((string) inp('notes', '')),
            'participants' => inp_int('participants', 1),
        ];

        assert_valid($data, [
            'room_id'      => 'required|int',
            'booking_date' => 'required|date',
            'purpose'      => 'required|min:5|max:255',
            'notes'        => 'max:500',
            'participants' => 'required|int',
        ], [
            'room_id' => 'Ruangan', 'booking_date' => 'Tanggal',
            'purpose' => 'Tujuan peminjaman', 'participants' => 'Jumlah peserta',
        ]);

        $room = Room::find($data['room_id']);
        if ($room === null) {
            fail('Ruangan tidak ditemukan.', 404);
        }
        if ($room['status'] !== 'available') {
            fail('Ruangan sedang ' . strtolower($room['status_label']) . ' dan tidak dapat dipinjam.', 409);
        }
        // Tanggal lampau ditolak (acuan WIB / Asia/Jakarta agar tidak bergeser),
        // sedangkan tanggal mendatang TIDAK dibatasi jaraknya (bukan hanya H+1).
        $todayWib = (new DateTimeImmutable('now', new DateTimeZone('Asia/Jakarta')))->format('Y-m-d');
        if ($data['booking_date'] < $todayWib) {
            fail('Tanggal peminjaman tidak boleh di masa lalu. Pilih tanggal ' . $todayWib . ' atau setelahnya.', 422, [
                'errors' => ['booking_date' => 'Pilih tanggal hari ini atau tanggal mendatang.'],
            ]);
        }
        if ($data['end_time'] <= $data['start_time']) {
            fail('Jam selesai harus lebih besar dari jam mulai.', 422, [
                'errors' => ['end_time' => 'Jam selesai harus lebih besar dari jam mulai.'],
            ]);
        }
        if ($data['participants'] < 1) {
            $data['participants'] = 1;
        }
        if ($data['participants'] > (int) $room['capacity']) {
            fail('Jumlah peserta (' . $data['participants'] . ') melebihi kapasitas ruangan ('
                . $room['capacity'] . ' orang).', 422);
        }

        $result = Booking::create([
            'room_id'      => $data['room_id'],
            'user_id'      => (int) $user['id'],
            'booking_date' => $data['booking_date'],
            'start_time'   => $data['start_time'],
            'end_time'     => $data['end_time'],
            'purpose'      => $data['purpose'],
            'notes'        => $data['notes'] !== '' ? $data['notes'] : null,
            'participants' => $data['participants'],
        ]);

        if (!$result['ok']) {
            fail($result['message'], 409, ['conflict' => $result['conflict'] ?? null]);
        }

        $newId = (int) $result['id'];
        $when = Booking::formatDate($data['booking_date']) . ' '
            . substr($data['start_time'], 0, 5) . '–' . substr($data['end_time'], 0, 5);

        log_activity('booking', 'Mengajukan booking ' . $room['name'] . ' — ' . $when);
        BookingLog::add($newId, (int) $user['id'], 'created', $data['purpose']);

        // Notifikasi untuk admin + konfirmasi untuk pemohon.
        Notification::pushToAdmins(
            'submitted',
            'Pengajuan baru: ' . $room['name'],
            $user['name'] . ' mengajukan ' . $room['name'] . ' — ' . $when,
            $newId
        );
        Notification::push(
            (int) $user['id'],
            'info',
            'Pengajuan terkirim',
            'Pengajuan ' . $room['name'] . ' (' . $when . ') menunggu persetujuan admin.',
            $newId
        );

        ok(['booking' => Booking::find($newId)], 'Pengajuan peminjaman berhasil dikirim dan menunggu persetujuan admin.');
    }

    public static function approve(): void
    {
        $admin = require_role('admin');
        verify_csrf();

        $id = inp_int('id');
        $result = Booking::approve($id, (int) $admin['id']);

        if (!$result['ok']) {
            fail($result['message'], 409);
        }

        $booking = Booking::find($id);
        log_activity('approve', 'Menyetujui booking ' . ($booking['room_name'] ?? '')
            . ' — ' . ($booking['date_label'] ?? '') . ' ' . ($booking['time_range'] ?? ''));

        BookingLog::add($id, (int) $admin['id'], 'approved');
        Notification::push(
            (int) $booking['user_id'],
            'approved',
            'Peminjaman disetujui',
            $booking['room_name'] . ' — ' . $booking['date_label'] . ' ' . $booking['time_range'] . ' telah disetujui.',
            $id
        );

        ok(['booking' => $booking], 'Booking disetujui.');
    }

    public static function reject(): void
    {
        $admin = require_role('admin');
        verify_csrf();

        $id = inp_int('id');
        $reason = (string) inp('reason', '');

        if (mb_strlen($reason) < 5) {
            fail('Alasan penolakan wajib diisi (minimal 5 karakter).', 422, [
                'errors' => ['reason' => 'Alasan penolakan wajib diisi.'],
            ]);
        }

        $result = Booking::reject($id, (int) $admin['id'], $reason);
        if (!$result['ok']) {
            fail($result['message'], 409);
        }

        $booking = Booking::find($id);
        log_activity('reject', 'Menolak booking ' . ($booking['room_name'] ?? '') . ' — ' . $reason);

        BookingLog::add($id, (int) $admin['id'], 'rejected', $reason);
        Notification::push(
            (int) $booking['user_id'],
            'rejected',
            'Peminjaman ditolak',
            $booking['room_name'] . ' — ' . $booking['date_label'] . ' ditolak. Alasan: ' . $reason,
            $id
        );

        ok(['booking' => $booking], 'Booking ditolak.');
    }

    public static function cancel(): void
    {
        $user = require_login();
        verify_csrf();

        $id = inp_int('id');
        $result = Booking::cancel($id, $user);

        if (!$result['ok']) {
            fail($result['message'], 409);
        }

        log_activity('cancel', 'Membatalkan booking ' . ($result['booking']['room_name'] ?? ''));
        BookingLog::add($id, (int) $user['id'], 'cancelled');

        $ownerId = (int) $result['booking']['user_id'];
        if ($ownerId !== (int) $user['id']) {
            // Admin membatalkan atas nama guru -> beri tahu pemiliknya.
            Notification::push(
                $ownerId,
                'cancelled',
                'Peminjaman dibatalkan',
                ($result['booking']['room_name'] ?? 'Ruangan') . ' — '
                    . ($result['booking']['date_label'] ?? '') . ' dibatalkan oleh admin.',
                $id
            );
        } else {
            Notification::pushToAdmins(
                'cancelled',
                'Pengajuan dibatalkan',
                $user['name'] . ' membatalkan ' . ($result['booking']['room_name'] ?? 'ruangan')
                    . ' — ' . ($result['booking']['date_label'] ?? ''),
                $id
            );
        }

        ok(['booking' => Booking::find($id)], 'Booking dibatalkan.');
    }

    /** Data kalender bulanan: booking pada bulan tertentu. */
    public static function calendar(): void
    {
        $user = require_login();

        $month = (string) ($_GET['month'] ?? date('Y-m'));
        if (!preg_match('/^\d{4}-\d{2}$/', $month)) {
            $month = date('Y-m');
        }

        $start = $month . '-01';
        $end   = date('Y-m-t', strtotime($start));

        $filters = [
            'from' => $start,
            'to'   => $end,
        ];
        if (!empty($_GET['room_id'])) {
            $filters['room_id'] = (int) $_GET['room_id'];
        }
        if ($user['role'] !== 'admin' && !empty($_GET['mine'])) {
            $filters['user_id'] = (int) $user['id'];
        }

        $bookings = Booking::all($filters);

        $byDate = [];
        foreach ($bookings as $b) {
            if ($b['status'] === 'cancelled' || $b['status'] === 'rejected') {
                continue;
            }
            $byDate[$b['booking_date']][] = [
                'id'        => (int) $b['id'],
                'room'      => $b['room_name'],
                'time'      => $b['time_range'],
                'purpose'   => $b['purpose'],
                'status'    => $b['status'],
                'label'     => $b['status_label'],
            ];
        }

        ok([
            'month'    => $month,
            'start'    => $start,
            'end'      => $end,
            'days'     => $byDate,
            'bookings' => $bookings,
        ]);
    }
}
