-- ============================================================
--  ROOMA — Data Contoh (Seed)
--  Akun demo:
--    admin  : admin@admin.smktelkom-pwt.sch.id / Admin7510
--    guru   : budi.santoso@smktelkom-pwt.sch.id / guru123
--    siswa  : andi.saputra@student.smktelkom-pwt.sch.id / siswa123
-- ============================================================
-- !!! PENTING — URUTAN IMPORT !!!
--   1) Import database/schema.sql  (membuat database + tabel)
--   2) Baru import file ini (database/seed.sql) untuk mengisi data contoh.
--   Di phpMyAdmin, pilih database "room_availability" pada sidebar kiri
--   sebelum menekan tombol Import. JANGAN memilih database "mysql".
--   Jika file ini diimport lebih dulu, tabel belum ada dan akan muncul
--   error "#1146 Table ... doesn't exist".
-- ============================================================
USE room_availability;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE activity_logs;
TRUNCATE TABLE scores;
TRUNCATE TABLE subjects;
TRUNCATE TABLE bookings;
TRUNCATE TABLE room_facilities;
TRUNCATE TABLE rooms;
TRUNCATE TABLE users;
TRUNCATE TABLE classes;
SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------
-- KELAS
-- ------------------------------------------------------------
INSERT INTO classes (id, name, level, room_id) VALUES
(1, 'X RPL 1',    'X',   NULL),
(2, 'X RPL 2',    'X',   NULL),
(3, 'XI RPL 1',   'XI',  NULL),
(4, 'XI RPL 2',   'XI',  NULL),
(5, 'XII RPL 1',  'XII', NULL),
(6, 'X TKJ 1',    'X',   NULL);

-- ------------------------------------------------------------
-- RUANGAN
-- ------------------------------------------------------------
INSERT INTO rooms (id, name, code, building, floor, capacity, type, description, status) VALUES
(1,  'Lab RPL',              'R-RPL-01', 'Gedung RPL',    'Lantai 1', 40,  'lab',       'Laboratorium rekayasa perangkat lunak dengan 40 unit komputer.', 'available'),
(2,  'Lab TJA',              'R-TJA-01', 'Gedung TKJ',    'Lantai 1', 36,  'lab',       'Laboratorium teknik jaringan komputer.', 'available'),
(3,  'Ruang Seni Budaya',    'R-SBD-01', 'Gedung Utama',  'Lantai 2', 32,  'classroom', 'Ruang praktik seni dan budaya siswa.', 'maintenance'),
(4,  'Ruang Kelas B 1.5',    'R-B15',    'Gedung B',      'Lantai 1', 30,  'classroom', 'Ruang kelas reguler Gedung B lantai 1.', 'available'),
(5,  'Ruang Kelas D 1.1',    'R-D11',    'Gedung D',      'Lantai 1', 40,  'classroom', 'Ruang kelas reguler Gedung D lantai 1.', 'available'),
(6,  'Ruang Kelas A 3.3',    'R-A33',    'Gedung A',      'Lantai 3', 40,  'classroom', 'Ruang kelas reguler Gedung A lantai 3.', 'available'),
(7,  'Ruang Kelas A 1.4',    'R-A14',    'Gedung A',      'Lantai 1', 36,  'classroom', 'Ruang kelas reguler Gedung A lantai 1.', 'available'),
(8,  'Ruang Kelas A 2.5',    'R-A25',    'Gedung A',      'Lantai 2', 36,  'classroom', 'Ruang kelas reguler Gedung A lantai 2.', 'available'),
(9,  'RPS Selatan',          'R-RPS-S',  'Gedung RPS',    'Lantai 1', 30,  'classroom', 'Ruang pembelajaran siswa (RPS) sisi selatan.', 'available'),
(10, 'RPS Utara',            'R-RPS-U',  'Gedung RPS',    'Lantai 1', 28,  'classroom', 'Ruang pembelajaran siswa (RPS) sisi utara.', 'available'),
(11, 'Aula Serbaguna',       'R-AULA',   'Gedung Utama',  'Lantai 1', 200, 'hall',      'Aula besar untuk kegiatan sekolah dan seminar.', 'available'),
(12, 'Lab Multimedia',       'R-MUL-01', 'Gedung RPL',    'Lantai 2', 32,  'lab',       'Laboratorium desain dan multimedia.', 'available');

INSERT INTO room_facilities (room_id, name) VALUES
(1,'Meja dan kursi'),(1,'Papan tulis'),(1,'Proyektor'),(1,'AC'),(1,'Komputer'),(1,'Jaringan internet'),
(2,'Meja dan kursi'),(2,'Papan tulis'),(2,'Proyektor'),(2,'AC'),(2,'Perangkat jaringan'),
(3,'Meja dan kursi'),(3,'Papan tulis'),(3,'Sound system'),
(4,'Meja dan kursi'),(4,'Papan tulis'),(4,'Proyektor'),(4,'AC'),
(5,'Meja dan kursi'),(5,'Papan tulis'),(5,'Proyektor'),(5,'AC'),(5,'Kipas angin'),
(6,'Meja dan kursi'),(6,'Papan tulis'),(6,'Proyektor'),(6,'AC'),
(7,'Meja dan kursi'),(7,'Papan tulis'),(7,'Proyektor'),(7,'AC'),
(8,'Meja dan kursi'),(8,'Papan tulis'),(8,'Proyektor'),(8,'AC'),
(9,'Meja dan kursi'),(9,'Papan tulis'),(9,'Kipas angin'),
(10,'Meja dan kursi'),(10,'Papan tulis'),(10,'Kipas angin'),
(11,'Meja dan kursi'),(11,'Sound system'),(11,'Proyektor'),(11,'Panggung'),(11,'AC'),
(12,'Meja dan kursi'),(12,'Komputer'),(12,'Proyektor'),(12,'AC'),(12,'Printer');

UPDATE classes SET room_id = 4 WHERE id = 1;
UPDATE classes SET room_id = 9 WHERE id = 2;
UPDATE classes SET room_id = 5 WHERE id = 3;
UPDATE classes SET room_id = 7 WHERE id = 4;
UPDATE classes SET room_id = 6 WHERE id = 5;
UPDATE classes SET room_id = 8 WHERE id = 6;

-- ------------------------------------------------------------
-- PENGGUNA  (password: admin123 / guru123 / siswa123)
-- ------------------------------------------------------------
INSERT INTO users (id, name, email, password, role, identifier, phone, class_id, subject_focus, is_active) VALUES
(1, 'Dewi Lestari',       'admin@admin.smktelkom-pwt.sch.id', '$2y$12$0ABT5k2nyrT5zyV93JgUKe4/lZn9pMbSS4RzrGacYlf8KGQLRQQUa', 'admin',   'ADMIN001', '0812-1000-0001', NULL, NULL, 1),
(2, 'Budi Santoso',       'budi.santoso@smktelkom-pwt.sch.id',   '$2y$12$19lgpHntSexpiR3BvEHY2u1ajpujnHAKj6RWE7mRKENJhYY6fjSzW', 'teacher', 'GURU001',  '0812-1000-0002', NULL, 'Matematika', 1),
(3, 'Siti Nurhaliza',     'siti.nurhaliza@smktelkom-pwt.sch.id', '$2y$12$19lgpHntSexpiR3BvEHY2u1ajpujnHAKj6RWE7mRKENJhYY6fjSzW', 'teacher', 'GURU002',  '0812-1000-0003', NULL, 'Bahasa Indonesia', 1),
(4, 'Rani Puspita, S.Pd.','rani.puspita@smktelkom-pwt.sch.id',   '$2y$12$19lgpHntSexpiR3BvEHY2u1ajpujnHAKj6RWE7mRKENJhYY6fjSzW', 'teacher', 'GURU003',  '0812-1000-0004', NULL, 'Pemrograman', 1),
(5, 'Ahmad Rizky',        'ahmad.rizky@smktelkom-pwt.sch.id',    '$2y$12$19lgpHntSexpiR3BvEHY2u1ajpujnHAKj6RWE7mRKENJhYY6fjSzW', 'teacher', 'GURU004',  '0812-1000-0005', NULL, 'Sejarah Indonesia', 1),
(6, 'Andi Saputra',       'andi.saputra@student.smktelkom-pwt.sch.id',   '$2y$12$WW3wU6Rb2FYaizmqeLllu.i5Oe39BbFxdi/W7NGGkP.lBgRCNn7Fu', 'student', 'NIS.20231001', '0813-2000-0001', 4, NULL, 1),
(7, 'Siti Aminah',        'siti.aminah@student.smktelkom-pwt.sch.id',    '$2y$12$WW3wU6Rb2FYaizmqeLllu.i5Oe39BbFxdi/W7NGGkP.lBgRCNn7Fu', 'student', 'NIS.20231002', '0813-2000-0002', 4, NULL, 1),
(8, 'Rizky Pratama',      'rizky.pratama@student.smktelkom-pwt.sch.id',  '$2y$12$WW3wU6Rb2FYaizmqeLllu.i5Oe39BbFxdi/W7NGGkP.lBgRCNn7Fu', 'student', 'NIS.20231003', '0813-2000-0003', 4, NULL, 1),
(9, 'Nadia Kusuma Putri', 'nadia.kusuma@student.smktelkom-pwt.sch.id',   '$2y$12$WW3wU6Rb2FYaizmqeLllu.i5Oe39BbFxdi/W7NGGkP.lBgRCNn7Fu', 'student', 'NIS.20231004', '0813-2000-0004', 4, NULL, 1),
(10,'Bagas Wirawan',      'bagas.wirawan@student.smktelkom-pwt.sch.id',  '$2y$12$WW3wU6Rb2FYaizmqeLllu.i5Oe39BbFxdi/W7NGGkP.lBgRCNn7Fu', 'student', 'NIS.20231005', '0813-2000-0005', 3, NULL, 1),
(11,'Clara Maharani',     'clara.maharani@student.smktelkom-pwt.sch.id', '$2y$12$WW3wU6Rb2FYaizmqeLllu.i5Oe39BbFxdi/W7NGGkP.lBgRCNn7Fu', 'student', 'NIS.20231006', '0813-2000-0006', 4, NULL, 1),
(12,'Fajar Nugroho',      'fajar.nugroho@student.smktelkom-pwt.sch.id',  '$2y$12$WW3wU6Rb2FYaizmqeLllu.i5Oe39BbFxdi/W7NGGkP.lBgRCNn7Fu', 'student', 'NIS.20231007', '0813-2000-0007', 2, NULL, 1);

UPDATE classes SET homeroom_teacher_id = 4 WHERE id = 4;
UPDATE classes SET homeroom_teacher_id = 2 WHERE id = 1;
UPDATE classes SET homeroom_teacher_id = 3 WHERE id = 3;
UPDATE classes SET homeroom_teacher_id = 5 WHERE id = 5;

-- ------------------------------------------------------------
-- MATA PELAJARAN
-- ------------------------------------------------------------
INSERT INTO subjects (id, code, name, teacher_id, class_id, semester) VALUES
(1, 'MTK-11',  'Matematika',                       2, 4, 'Ganjil'),
(2, 'BIND-11', 'Bahasa Indonesia',                 3, 4, 'Ganjil'),
(3, 'PWEB-11', 'Pemrograman Web & Perangkat Lunak',4, 4, 'Ganjil'),
(4, 'SEJ-11',  'Sejarah Indonesia',                5, 4, 'Ganjil'),
(5, 'MTK-10',  'Matematika',                       2, 1, 'Ganjil');

-- ------------------------------------------------------------
-- NILAI (tugas & ujian, September – November 2026)
-- ------------------------------------------------------------
INSERT INTO scores (subject_id, student_id, type, title, score, max_score, weight, score_date) VALUES
-- Andi Saputra (6)
(1, 6, 'assignment', 'Tugas Matriks',            85, 100, 1, '2026-09-08'),
(1, 6, 'exam',       'UTS Matematika',           78, 100, 2, '2026-09-25'),
(1, 6, 'assignment', 'Tugas Limit Fungsi',       90, 100, 1, '2026-10-14'),
(1, 6, 'exam',       'Ulangan Turunan',          82, 100, 1.5, '2026-11-05'),
(2, 6, 'assignment', 'Teks Eksposisi',           88, 100, 1, '2026-09-12'),
(2, 6, 'exam',       'UTS Bahasa Indonesia',     80, 100, 2, '2026-09-26'),
(2, 6, 'assignment', 'Analisis Novel',           92, 100, 1, '2026-10-20'),
(3, 6, 'assignment', 'Latihan HTML & CSS',       95, 100, 1, '2026-09-15'),
(3, 6, 'exam',       'UTS Pemrograman Web',      86, 100, 2, '2026-09-28'),
(3, 6, 'assignment', 'Proyek CRUD PHP',          89, 100, 1.5, '2026-11-10'),
(4, 6, 'assignment', 'Resume Proklamasi',        76, 100, 1, '2026-09-18'),
(4, 6, 'exam',       'UTS Sejarah',              74, 100, 2, '2026-09-29'),
-- Siti Aminah (7)
(1, 7, 'assignment', 'Tugas Matriks',            92, 100, 1, '2026-09-08'),
(1, 7, 'exam',       'UTS Matematika',           88, 100, 2, '2026-09-25'),
(1, 7, 'assignment', 'Tugas Limit Fungsi',       94, 100, 1, '2026-10-14'),
(1, 7, 'exam',       'Ulangan Turunan',          90, 100, 1.5, '2026-11-05'),
(2, 7, 'assignment', 'Teks Eksposisi',           90, 100, 1, '2026-09-12'),
(2, 7, 'exam',       'UTS Bahasa Indonesia',     86, 100, 2, '2026-09-26'),
(3, 7, 'assignment', 'Latihan HTML & CSS',       88, 100, 1, '2026-09-15'),
(3, 7, 'exam',       'UTS Pemrograman Web',      91, 100, 2, '2026-09-28'),
(4, 7, 'assignment', 'Resume Proklamasi',        84, 100, 1, '2026-09-18'),
-- Rizky Pratama (8)
(1, 8, 'assignment', 'Tugas Matriks',            70, 100, 1, '2026-09-08'),
(1, 8, 'exam',       'UTS Matematika',           65, 100, 2, '2026-09-25'),
(1, 8, 'assignment', 'Tugas Limit Fungsi',       75, 100, 1, '2026-10-14'),
(1, 8, 'exam',       'Ulangan Turunan',          72, 100, 1.5, '2026-11-05'),
(2, 8, 'assignment', 'Teks Eksposisi',           80, 100, 1, '2026-09-12'),
(2, 8, 'exam',       'UTS Bahasa Indonesia',     77, 100, 2, '2026-09-26'),
(3, 8, 'assignment', 'Latihan HTML & CSS',       83, 100, 1, '2026-09-15'),
(3, 8, 'exam',       'UTS Pemrograman Web',      79, 100, 2, '2026-09-28'),
(4, 8, 'assignment', 'Resume Proklamasi',        68, 100, 1, '2026-09-18'),
-- Nadia Kusuma Putri (9)
(1, 9, 'assignment', 'Tugas Matriks',            96, 100, 1, '2026-09-08'),
(1, 9, 'exam',       'UTS Matematika',           94, 100, 2, '2026-09-25'),
(1, 9, 'assignment', 'Tugas Limit Fungsi',       98, 100, 1, '2026-10-14'),
(1, 9, 'exam',       'Ulangan Turunan',          95, 100, 1.5, '2026-11-05'),
(2, 9, 'assignment', 'Teks Eksposisi',           93, 100, 1, '2026-09-12'),
(2, 9, 'exam',       'UTS Bahasa Indonesia',     92, 100, 2, '2026-09-26'),
(3, 9, 'assignment', 'Latihan HTML & CSS',       97, 100, 1, '2026-09-15'),
(3, 9, 'exam',       'UTS Pemrograman Web',      94, 100, 2, '2026-09-28'),
(4, 9, 'assignment', 'Resume Proklamasi',        88, 100, 1, '2026-09-18'),
-- Clara Maharani (11)
(1, 11, 'assignment', 'Tugas Matriks',            81, 100, 1, '2026-09-08'),
(1, 11, 'exam',       'UTS Matematika',           79, 100, 2, '2026-09-25'),
(2, 11, 'assignment', 'Teks Eksposisi',           86, 100, 1, '2026-09-12'),
(3, 11, 'assignment', 'Latihan HTML & CSS',       90, 100, 1, '2026-09-15'),
(3, 11, 'exam',       'UTS Pemrograman Web',      85, 100, 2, '2026-09-28'),
-- Bagas Wirawan (10) — kelas XI RPL 1
(5, 10, 'assignment', 'Tugas Fungsi Kuadrat',     84, 100, 1, '2026-09-09'),
(5, 10, 'exam',       'UTS Matematika',           80, 100, 2, '2026-09-24');

-- ------------------------------------------------------------
-- BOOKING
-- ------------------------------------------------------------
INSERT INTO bookings (id, room_id, user_id, booking_date, start_time, end_time, purpose, participants, status, rejection_reason, reviewed_by, reviewed_at) VALUES
(1,  2, 6,  '2026-11-26', '08:00:00', '10:00:00', 'Praktikum konfigurasi jaringan kelas XI RPL 2', 30, 'approved',  NULL, 1, '2026-11-24 09:12:00'),
(2,  9, 7,  '2026-11-26', '10:00:00', '12:00:00', 'Latihan presentasi proyek akhir',               25, 'pending',   NULL, NULL, NULL),
(3,  7, 8,  '2026-11-26', '13:00:00', '15:00:00', 'Rapat persiapan acara OSIS',                    25, 'pending',   NULL, NULL, NULL),
(4,  1, 9,  '2026-11-27', '07:30:00', '09:30:00', 'Praktikum Pemrograman Web — kelas tambahan',    36, 'approved',  NULL, 1, '2026-11-25 08:40:00'),
(5,  11,4,  '2026-11-27', '09:00:00', '12:00:00', 'Sosialisasi program sekolah',                  150,'approved',  NULL, 1, '2026-11-20 14:02:00'),
(6,  5, 11, '2026-11-28', '08:00:00', '10:00:00', 'Diskusi kelompok proyek PKK',                   30, 'pending',   NULL, NULL, NULL),
(7,  4, 2,  '2026-11-28', '10:00:00', '12:00:00', 'Ulangan harian Matematika',                     32, 'approved',  NULL, 1, '2026-11-25 10:15:00'),
(8,  3, 7,  '2026-11-25', '13:00:00', '15:00:00', 'Latihan paduan suara',                          20, 'rejected',  'Ruangan sedang dalam perbaikan (maintenance).', 1, '2026-11-23 11:30:00'),
(9,  6, 8,  '2026-11-24', '14:00:00', '16:00:00', 'Kegiatan ekstrakurikuler robotik',              18, 'cancelled', NULL, NULL, NULL),
(10, 8, 6,  '2026-11-20', '08:00:00', '10:00:00', 'Belajar kelompok Matematika',                   12, 'approved',  NULL, 1, '2026-11-18 09:00:00'),
(11, 12,9,  '2026-12-01', '08:00:00', '11:00:00', 'Workshop desain UI/UX untuk siswa',             30, 'pending',   NULL, NULL, NULL),
(12, 10,11, '2026-11-19', '13:00:00', '15:00:00', 'Rapat pengurus MPK',                            20, 'rejected',  'Bentrok dengan jadwal ujian sekolah.', 1, '2026-11-17 13:45:00'),
(13, 1, 3,  '2026-11-30', '09:00:00', '11:00:00', 'Pelatihan literasi digital guru',               28, 'pending',   NULL, NULL, NULL),
(14, 9, 2,  '2026-11-26', '13:00:00', '15:00:00', 'Remedial Matematika kelas XI RPL 2',            15, 'approved',  NULL, 1, '2026-11-25 16:20:00');

-- ------------------------------------------------------------
-- LOG AKTIVITAS
-- ------------------------------------------------------------
INSERT INTO activity_logs (user_id, user_name, action, description, ip_address, created_at) VALUES
(1, 'Dewi Lestari', 'approve', 'Menyetujui booking Lab TJA — 26 Nov 2026',        '127.0.0.1', '2026-11-24 09:12:00'),
(6, 'Andi Saputra', 'booking', 'Mengajukan booking Lab TJA — 26 Nov 2026',        '127.0.0.1', '2026-11-23 15:40:00'),
(1, 'Dewi Lestari', 'approve', 'Menyetujui booking Aula Serbaguna — 27 Nov 2026', '127.0.0.1', '2026-11-20 14:02:00'),
(1, 'Dewi Lestari', 'reject',  'Menolak booking Ruang Seni Budaya — 25 Nov 2026', '127.0.0.1', '2026-11-23 11:30:00'),
(2, 'Budi Santoso', 'login',   'Login ke sistem',                                  '127.0.0.1', '2026-11-25 07:45:00'),
(1, 'Dewi Lestari', 'room',    'Menambahkan ruangan Lab Multimedia',               '127.0.0.1', '2026-11-18 10:05:00');
