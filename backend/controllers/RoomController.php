<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/validate.php';
require_once __DIR__ . '/../models/Room.php';
require_once __DIR__ . '/../models/Booking.php';

/* ==============================================================
   Controller: Ruangan
   ============================================================== */

final class RoomController
{
    public static function index(): void
    {
        require_login();

        $rooms = Room::all([
            'search'   => (string) ($_GET['search'] ?? ''),
            'type'     => (string) ($_GET['type'] ?? ''),
            'status'   => (string) ($_GET['status'] ?? ''),
            'capacity' => $_GET['capacity'] ?? '',
        ]);

        ok([
            'rooms'  => $rooms,
            'types'  => Room::TYPE_LABEL,
            'stats'  => Room::stats(),
        ]);
    }

    public static function show(): void
    {
        require_login();
        $id = (int) ($_GET['id'] ?? 0);
        $room = Room::find($id);
        if ($room === null) {
            fail('Ruangan tidak ditemukan.', 404);
        }
        ok(['room' => $room]);
    }

    /** Jadwal terpakai pada satu ruangan & tanggal (untuk form booking). */
    public static function availability(): void
    {
        require_login();
        $roomId = (int) ($_GET['room_id'] ?? 0);
        $date   = (string) ($_GET['date'] ?? date('Y-m-d'));

        $bookings = Booking::all([
            'room_id' => $roomId,
            'date'    => $date,
        ]);
        $bookings = array_values(array_filter($bookings, static fn($b) => in_array($b['status'], ['approved', 'pending'], true)));

        ok([
            'room_id' => $roomId,
            'date'    => $date,
            'booked'  => $bookings,
            'busy'    => array_map(static fn($b) => [
                'start'  => $b['start_short'],
                'end'    => $b['end_short'],
                'status' => $b['status'],
                'purpose' => $b['purpose'],
            ], $bookings),
        ]);
    }

    public static function store(): void
    {
        $admin = require_role('admin');
        verify_csrf();

        $data = self::payload();
        if (Room::codeTaken($data['code'])) {
            fail('Kode ruangan sudah dipakai. Gunakan kode lain.', 422, ['errors' => ['code' => 'Kode ruangan sudah dipakai.']]);
        }

        $data['photo'] = self::handlePhotoUpload();
        $id = Room::create($data);

        log_activity('room', 'Menambahkan ruangan ' . $data['name'] . ' (' . $data['code'] . ')');
        ok(['room' => Room::find($id)], 'Ruangan berhasil ditambahkan.');
    }

    public static function update(): void
    {
        require_role('admin');
        verify_csrf();

        $id = inp_int('id');
        if (Room::find($id) === null) {
            fail('Ruangan tidak ditemukan.', 404);
        }

        $data = self::payload();
        if (Room::codeTaken($data['code'], $id)) {
            fail('Kode ruangan sudah dipakai ruangan lain.', 422, ['errors' => ['code' => 'Kode ruangan sudah dipakai.']]);
        }

        $photo = self::handlePhotoUpload();
        if ($photo !== null) {
            $data['photo'] = $photo;
        }

        Room::update($id, $data);

        log_activity('room', 'Memperbarui data ruangan ' . $data['name']);
        ok(['room' => Room::find($id)], 'Ruangan berhasil diperbarui.');
    }

    public static function destroy(): void
    {
        require_role('admin');
        verify_csrf();

        $id = inp_int('id');
        $room = Room::find($id);
        if ($room === null) {
            fail('Ruangan tidak ditemukan.', 404);
        }

        $active = Database::one(
            'SELECT COUNT(*) AS c FROM bookings
             WHERE room_id = ? AND status IN ("pending","approved") AND booking_date >= CURDATE()',
            [$id]
        );
        if ((int) ($active['c'] ?? 0) > 0) {
            fail('Ruangan masih memiliki booking aktif. Batalkan atau selesaikan booking tersebut terlebih dahulu.', 409);
        }

        Room::delete($id);
        log_activity('room', 'Menghapus ruangan ' . $room['name']);

        ok(null, 'Ruangan ' . $room['name'] . ' berhasil dihapus.');
    }

    private static function payload(): array
    {
        $data = [
            'name'        => (string) inp('name', ''),
            'code'        => strtoupper((string) inp('code', '')),
            'building'    => (string) inp('building', 'Gedung Utama'),
            'floor'       => (string) inp('floor', 'Lantai 1'),
            'capacity'    => inp_int('capacity', 30),
            'type'        => (string) inp('type', 'classroom'),
            'description' => (string) inp('description', ''),
            'status'      => (string) inp('status', 'available'),
        ];

        assert_valid($data, [
            'name'     => 'required|min:2|max:120',
            'code'     => 'required|max:30',
            'building' => 'required|max:80',
            'floor'    => 'required|max:30',
            'capacity' => 'required|int',
            'type'     => 'required|in:classroom,lab,hall,office',
            'status'   => 'required|in:available,maintenance,inactive',
        ], [
            'name' => 'Nama ruangan', 'code' => 'Kode ruangan', 'building' => 'Gedung',
            'floor' => 'Lantai', 'capacity' => 'Kapasitas', 'type' => 'Jenis ruangan', 'status' => 'Status',
        ]);

        if ($data['capacity'] < 1 || $data['capacity'] > 500) {
            fail('Kapasitas harus antara 1 sampai 500 orang.', 422);
        }

        $facilities = inp('facilities', []);
        if (is_string($facilities)) {
            $facilities = array_filter(array_map('trim', explode(',', $facilities)));
        }
        $data['facilities'] = is_array($facilities) ? array_values($facilities) : [];

        return $data;
    }

    /** Upload foto ruangan (opsional). Mengembalikan nama file atau null. */
    private static function handlePhotoUpload(): ?string
    {
        if (empty($_FILES['photo']) || ($_FILES['photo']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
            return null;
        }

        $file = $_FILES['photo'];
        if ($file['error'] !== UPLOAD_ERR_OK) {
            fail('Upload foto gagal (kode ' . $file['error'] . ').', 422);
        }
        if ($file['size'] > MAX_UPLOAD_SIZE) {
            fail('Ukuran foto maksimal 3 MB.', 422);
        }

        $mime = mime_content_type($file['tmp_name']) ?: '';
        if (!in_array($mime, ALLOWED_IMAGE_MIME, true)) {
            fail('Format foto harus JPG, PNG, atau WEBP.', 422);
        }

        if (!is_dir(UPLOAD_PATH)) {
            mkdir(UPLOAD_PATH, 0775, true);
        }

        $ext = match ($mime) {
            'image/png'  => 'png',
            'image/webp' => 'webp',
            default      => 'jpg',
        };
        $name = 'room_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;

        if (!move_uploaded_file($file['tmp_name'], UPLOAD_PATH . DIRECTORY_SEPARATOR . $name)) {
            fail('Gagal menyimpan foto ke folder uploads.', 500);
        }

        return $name;
    }
}
