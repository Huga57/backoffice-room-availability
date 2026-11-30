# ROOMA — Room Availability Management

Aplikasi web manajemen **ketersediaan ruangan**, **peminjaman kelas**, dan **progres akademik** untuk **SMK Telkom Purwokerto**.

Dibangun dengan **HTML5 + CSS3 + Vanilla JavaScript** di sisi frontend dan **PHP Native 8 + MySQL** di sisi backend (REST API + session authentication). Tanpa framework frontend apa pun.

![Dashboard admin](docs/screenshots/02-dashboard-admin.png)

---

## Identitas Kelompok

**Kelompok 4 — Kelas XI PPLG 4 — SMK Telkom Purwokerto**
Mata Pelajaran MK3 (Backoffice) · Tahun Ajaran 2026/2027

| No | Nama Anggota | No. Absen | Peran dalam Proyek |
|---|---|---|---|
| 1 | Huga Fayyadh Arfa' | 15 | Ketua kelompok · Backend (REST API, autentikasi, middleware) |
| 2 | Raffael Reyndra Stiawan | 23 | Database (skema 3NF, seeder, migrasi) · pengujian API |
| 3 | Griselda Felixia Santoso | 13 | Frontend (halaman dashboard & manajemen ruangan) |
| 4 | Annisa Azaliaain | 5 | Frontend (halaman peminjaman, notifikasi, profil) |
| 5 | Shaskia Ayu Aurellia | 26 | Desain UI/UX (Figma) · dokumentasi & screenshot |

**Repository GitHub:** <https://github.com/Huga57/backoffice-room-availability>

> Pembagian peran di atas dapat disesuaikan dengan kondisi kerja kelompok;
> setiap anggota wajib memiliki minimal satu commit di repository ini.

---

## 1. Fitur

### Beranda (Dashboard)
- Statistik ruangan (total, tersedia, sedang dipakai, perbaikan).
- Statistik peminjaman (total, menunggu, disetujui, ditolak, dibatalkan).
- Grafik batang aktivitas peminjaman 7 hari terakhir.
- Donut chart status ruangan.
- Jadwal hari ini + aktivitas terbaru (log sistem untuk admin).
- Dashboard menyesuaikan peran: admin, wali kelas, dan siswa melihat ringkasan yang berbeda.

### Manajemen Ruangan
- Kartu ruangan: foto, nama, kode, gedung, lantai, kapasitas, jenis, fasilitas, status.
- Pencarian (nama/kode/gedung) + filter jenis, status, dan kapasitas minimum.
- CRUD ruangan + upload foto (JPG/PNG/WEBP, maks. 3 MB) + pengelolaan fasilitas.
- Status real-time: **Tersedia**, **Dipakai** (ada booking disetujui pada jam sekarang), **Perbaikan**, **Nonaktif**.
- Halaman detail ruangan (modal) berisi fasilitas lengkap dan tombol pengajuan.

### Peminjaman Ruangan (Booking)
- Form: ruangan, tanggal (kalender interaktif), jam mulai/selesai, jumlah peserta, tujuan.
- Kalender bulanan dengan penanda hari ini, hari terpilih, dan hari yang sudah ada jadwal.
- Panel "Jadwal Terpakai" menampilkan slot yang sudah dipesan pada ruangan + tanggal terpilih.
- **Anti double booking** dua lapis: validasi langsung di browser dan penguncian transaksi di database.
- Status: `pending`, `approved`, `rejected`, `cancelled`.
- Guru dapat membatalkan pengajuan miliknya; admin dapat membatalkan booking mana pun.

### Persetujuan Booking (Admin)
- Daftar pengajuan dengan filter status + pencarian (ruangan/pemohon/tujuan).
- Setujui / tolak dengan alasan (alasan tampil ke pemohon).
- Validasi bentrok diulang saat menyetujui (approve hanya jika tidak ada booking disetujui lain pada slot yang sama).
- Halaman detail booking lengkap (pemohon, NIP/NIS, kelas, ruangan, waktu, peninjau).

### Progres Akademik
- **Siswa**: rata-rata keseluruhan, predikat, tren nilai per bulan (line chart), rata-rata per mata pelajaran, riwayat penilaian.
- **Guru**: hanya mata pelajaran yang diampu; input nilai tugas/ujian, hapus nilai, rekap per kelas, detail per siswa.
- **Admin**: seluruh kelas & mata pelajaran, grafik rata-rata per mapel, distribusi predikat, rekap nilai siswa.

### Manajemen Pengguna (Admin)
- CRUD pengguna (admin / guru / siswa), penetapan role, kelas, mata pelajaran diampu, NIP/NIS, telepon.
- Aktif / nonaktifkan akun (soft disable) atau hapus permanen.
- Proteksi: admin tidak bisa menghapus/menonaktifkan/menurunkan role akunnya sendiri.

### Profil
- Ubah nama, NIP/NIS, nomor telepon.
- Ubah kata sandi (verifikasi kata sandi lama).
- Panduan penggunaan sesuai peran + logout.

---

### Booking bebas tanggal (v3)
- Wali kelas / guru boleh mengajukan peminjaman untuk **tanggal mendatang tanpa batas** — bukan hanya H+1. Contoh: hari ini 29 November 2026, booking untuk 28 Desember 2026 atau 5 Januari 2027 tetap bisa.
- Kalender punya tombol panah bulan **dan** pemilih bulan/tahun (klik judul bulan) untuk lompat cepat ke periode mana pun.
- **Tanggal lampau dikunci** (tidak bisa diklik) dan backend juga menolak tanggal lampau (422) memakai acuan **WIB (Asia/Jakarta)**.
- Ketersediaan dihitung per **ruangan + tanggal + jam**; jadwal di tanggal lain tidak dianggap bentrok.
- Yang tetap dijaga: format tanggal `YYYY-MM-DD`, jam selesai > jam mulai, jumlah peserta ≤ kapasitas, dan anti bentrok jadwal.

### Catatan tambahan pada booking (v2)
- Form pengajuan punya kolom **Catatan tambahan (opsional)** (maks. 500 karakter) untuk kebutuhan khusus seperti proyektor, sound system, atau mic tambahan.
- Catatan tersimpan di kolom `bookings.notes` dan ikut tampil di modal detail booking (admin & guru).

### Notifikasi (v2)
- Lonceng di header menampilkan **jumlah notifikasi belum dibaca** (titik biru).
- Notifikasi dibuat dari kejadian nyata di database (tabel `notifications`), bukan data contoh:
  - Guru: pengajuan terkirim, disetujui, ditolak (beserta alasannya), dibatalkan.
  - Admin: ada pengajuan baru masuk, pengajuan dibatalkan guru.
- Tombol **Tandai dibaca** menandai seluruh notifikasi milik pengguna.

### Riwayat pengajuan (v2)
- Setiap perubahan status dicatat di tabel `booking_logs` (siapa, kapan, aksi, catatan).
- Modal detail booking menampilkan **timeline**: Pengajuan dibuat → Disetujui / Ditolak / Dibatalkan, lengkap dengan nama pelaku.

---

## 2. Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend | HTML5, CSS3 (custom design system), Vanilla JavaScript (ES2020), Fetch API, SVG charts buatan sendiri |
| Backend | PHP 8 native, arsitektur REST, PDO prepared statement, session authentication |
| Database | MySQL / MariaDB (XAMPP) |
| Font | Plus Jakarta Sans (self-hosted, `frontend/assets/fonts/`) |
| Ikon | Inline SVG (stroke icons) |

Tidak memakai React/Vue/Angular/Laravel, tidak ada proses build (langsung buka di browser).

---

## 3. Struktur Proyek

```
backoffice-room-availability/
├── frontend/
│   ├── index.html                 # pemilihan peran (landing)
│   ├── login.html                 # login (3 tab peran + akun demo)
│   ├── register.html              # pendaftaran akun siswa
│   ├── dashboard.html             # beranda
│   ├── rooms.html                 # manajemen ruangan
│   ├── booking.html               # form pengajuan + kalender
│   ├── bookings.html              # daftar & persetujuan booking
│   ├── academic-progress.html     # progres akademik
│   ├── users.html                 # manajemen pengguna
│   ├── profile.html               # profil & pengaturan akun
│   ├── components/                # catatan arsitektur komponen UI
│   └── assets/
│       ├── css/style.css          # design system + layout + komponen + responsive
│       ├── js/
│       │   ├── api.js             # wrapper Fetch + CSRF
│       │   ├── ui.js              # ikon, toast, modal, chart, formatter
│       │   ├── layout.js          # sidebar, topbar, bottom nav, guard sesi
│       │   ├── auth.js            # logika login & register
│       │   └── pages/             # skrip per halaman
│       ├── fonts/                 # Plus Jakarta Sans (400–800)
│       └── images/
├── backend/
│   ├── config/
│   │   ├── config.php             # konstanta, base URL, session aman
│   │   └── database.php           # koneksi PDO (singleton)
│   ├── middleware/
│   │   └── AuthMiddleware.php     # login, role, CSRF, log aktivitas
│   ├── controllers/               # Auth, Room, Booking, User, Academic, Dashboard
│   ├── models/                    # User, Room, Booking, Academic, Activity
│   ├── api/                       # endpoint REST (auth, rooms, bookings, users, academic, dashboard)
│   ├── helpers/                   # response, request, validasi, auth (kompatibilitas)
│   ├── uploads/                   # foto ruangan (PHP execution diblokir via .htaccess)
│   └── storage/sessions/          # penyimpanan session PHP
├── database/
│   ├── schema.sql                 # struktur tabel + view
│   └── seed.sql                   # data contoh (12 ruangan, 12 pengguna, 14 booking, 46 nilai)
├── docs/screenshots/              # tangkapan layar
├── tests/api_test.py              # uji API otomatis (55 pemeriksaan)
└── README.md
```

---

## 4. Persyaratan

- **XAMPP** (Apache + MySQL/MariaDB) — disarankan versi terbaru.
- **PHP 8.0+** (XAMPP 8.2 sudah cukup).
- Browser modern (Chrome, Edge, Firefox, Safari).

---

## 5. Instalasi (XAMPP)

### Langkah 1 — Ambil / salin proyek

**Dari GitHub (disarankan):**

```bash
cd C:\xampp\htdocs
git clone https://github.com/Huga57/backoffice-room-availability.git
```

Folder hasil clone bernama **`backoffice-room-availability`**.

**Dari file ZIP:** ekstrak isi proyek ke `C:\xampp\htdocs\` lalu ganti nama foldernya menjadi
`backoffice-room-availability` (atau nama lain, bebas).

> Semua alamat di bawah memakai contoh folder `backoffice-room-availability`.
> Kalau nama folder di `htdocs` berbeda, sesuaikan bagian URL-nya.

### Langkah 2 — Jalankan Apache & MySQL
Buka **XAMPP Control Panel** → klik **Start** pada **Apache** dan **MySQL**.

### Langkah 3 — Import database (URUTAN PENTING)
1. Buka `http://localhost/phpmyadmin`.
2. Import **`database/schema.sql`** lebih dulu → tab **Import** → pilih file → **Impor**.
   Skrip ini membuat database `room_availability` beserta seluruh tabel.
3. **Baru** import **`database/seed.sql`** (data contoh) dengan cara yang sama.
   Di sidebar kiri phpMyAdmin, pastikan database **`room_availability`** yang dipilih —
   **jangan** memilih database `mysql` (itu database sistem, bukan milik aplikasi).

> ⚠️ Kalau `seed.sql` diimport lebih dulu (sebelum `schema.sql`), akan muncul error
> **`#1146 Table ... doesn't exist`** karena tabelnya belum dibuat. Urutannya harus schema → seed.

Alternatif lewat terminal (XAMPP `root` **tanpa** password, jadi jangan pakai `-p`):

```bash
cd C:\xampp\mysql\bin
mysql -u root < C:\xampp\htdocs\backoffice-room-availability\database\schema.sql
mysql -u root < C:\xampp\htdocs\backoffice-room-availability\database\seed.sql
```

### Langkah 3b — Database lama (update ke v2)

Kalau database `room_availability` **sudah pernah dipakai** (jangan import ulang `schema.sql`, data bisa hilang),
cukup jalankan migrasi:

```
C:\xampp\mysql\bin\mysql.exe -u root room_availability < database\migration_v2.sql
C:\xampp\php\php.exe database\update_accounts.php
```

Atau lewat phpMyAdmin: pilih database **room_availability** → tab **SQL** → tempel isi `database/migration_v2.sql` → **Go**.
Migrasi ini hanya menambah: `bookings.notes`, tabel `notifications`, dan tabel `booking_logs` — data lama tetap aman.

### Langkah 4 — Sesuaikan koneksi (bila perlu)
Buka `backend/config/config.php`:

```php
define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_NAME', 'room_availability');
define('DB_USER', 'root');
define('DB_PASS', '');      // default XAMPP: kosong
```

### Langkah 5 — Buka aplikasi
```
http://localhost/backoffice-room-availability/frontend/login.html
```
atau `http://localhost/backoffice-room-availability/` (otomatis diarahkan ke halaman pemilihan peran).

### Membuka dari HP (satu Wi-Fi dengan PC)

`localhost` di HP berarti **HP itu sendiri**, jadi tidak bisa dipakai. Gunakan **IP LAN komputer**:

1. Di PC, buka Command Prompt → ketik `ipconfig` → catat **IPv4 Address** pada adapter Wi-Fi
   (contoh: `192.168.18.157`).
2. Pastikan HP terhubung ke **Wi-Fi yang sama** dengan PC.
3. Di browser HP buka:
   ```
   http://192.168.18.157/backoffice-room-availability/
   ```

Kalau halaman tidak terbuka (timeout):

| Kemungkinan | Solusi |
|---|---|
| HP memakai data seluler | Matikan data seluler, sambungkan ke Wi-Fi yang sama. |
| Wi-Fi memakai *client/AP isolation* (umum di Wi-Fi kosan/sekolah) | Nyalakan **hotspot dari HP**, lalu sambungkan PC ke hotspot tersebut; cek IP baru di PC dengan `ipconfig` dan buka IP itu dari HP. |
| Windows Firewall memblokir Apache | Jalankan Command Prompt **as Administrator**, lalu:<br>`netsh advfirewall firewall add rule name="ROOMA Web (TCP 80)" dir=in action=allow protocol=TCP localport=80 profile=any` |
| Antivirus/firewall pihak ketiga (mis. Reason Cybersecurity) | Izinkan `C:\xampp\apache\bin\httpd.exe` pada jaringan **Private/Public**. |
| IP PC berubah (DHCP) | Cek ulang `ipconfig`; IP bisa berubah setelah reconnect. |

Catatan: alamat IP hanya berlaku di jaringan lokal. Untuk diakses dari luar jaringan (internet),
perlu tunnel seperti `cloudflared` atau `ngrok`.

### Alternatif tanpa Apache (PHP built-in server)

```bash
cd C:\xampp\htdocs\backoffice-room-availability
C:\xampp\php\php.exe -S 127.0.0.1:8090 -t .
```
Lalu buka `http://127.0.0.1:8090/frontend/login.html`.

---

## 6. Akun Demo

### Akun resmi sekolah (v2)

| Peran | Email | Kata sandi awal |
|---|---|---|
| Admin | `admin@admin.smktelkom-pwt.sch.id` | `Admin7510` |
| Wali Kelas | `ibu.peri@smktelkom-pwt.sch.id` | `Nadia0mdpl` |
| Siswa | `47@student.smktelkom-pwt.sch.id` | `hihuuu123` |
| Siswa | `77@student.smktelkom-pwt.sch.id` | `hihuuu123` |
| Siswa | `26@student.smktelkom-pwt.sch.id` | `hihuuu123` |
| Siswa | `50@student.smktelkom-pwt.sch.id` | `hihuuu123` |
| Siswa | `41@student.smktelkom-pwt.sch.id` | `hihuuu123` |

Akun admin sengaja **tidak disentuh**: email, kata sandi, role, dan dashboard-nya tetap sama.

### Akun demo lama (masih aktif)

| Peran | Email | Kata sandi |
|---|---|---|
| Wali Kelas | `budi.santoso@smktelkom-pwt.sch.id` | `guru123` |
| Siswa | `andi.saputra@student.smktelkom-pwt.sch.id` | `siswa123` |

Akun guru lain (password `guru123`): `siti.nurhaliza@…`, `rani.puspita@…`, `ahmad.rizky@…`.
Akun siswa lain (password `siswa123`): `siti.aminah@…`, `rizky.pratama@…`, `nadia.kusuma@…`, dst.

> Di halaman login terdapat daftar akun demo — klik salah satu untuk mengisi form otomatis.
>
> Membuat / memperbarui akun resmi di atas (kata sandi di-hash `password_hash()` bcrypt):
> ```
> C:\xampp\php\php.exe database\update_accounts.php
> ```

---

## 7. Hak Akses

| Fitur | Admin | Wali Kelas | Siswa |
|---|---|---|---|
| Dashboard statistik | ✅ semua | ✅ miliknya | ✅ akademik sendiri |
| Lihat ruangan | ✅ | ✅ | ✅ |
| Tambah/edit/hapus ruangan | ✅ | ❌ | ❌ |
| Ajukan booking | ✅ | ✅ | ❌ |
| Lihat semua booking | ✅ | ❌ (hanya miliknya) | ❌ |
| Setujui / tolak booking | ✅ | ❌ | ❌ |
| Batalkan booking | ✅ semua | ✅ miliknya | ❌ |
| Input nilai | ✅ semua mapel | ✅ mapel sendiri | ❌ |
| Lihat progres akademik | ✅ semua kelas | ✅ kelas/mapelnya | ✅ miliknya |
| CRUD pengguna | ✅ | ❌ | ❌ |
| Log aktivitas sistem | ✅ | ❌ | ❌ |

Hak akses ditegakkan di backend (`require_role()`), bukan hanya menyembunyikan tombol di frontend.

---

## 8. REST API

Semua endpoint berada di `backend/api/` dan mengembalikan JSON:

```json
{ "success": true, "message": "OK", "data": { } }
```

| Endpoint | Method | Akses | Keterangan |
|---|---|---|---|
| `auth.php?action=csrf` | GET | publik | Ambil token CSRF |
| `auth.php?action=classes` | GET | publik | Daftar kelas (form pendaftaran) |
| `auth.php?action=login` | POST | publik | Login (email + password) |
| `auth.php?action=register` | POST | publik | Daftar akun siswa |
| `auth.php?action=me` | GET | login | Data pengguna aktif |
| `auth.php?action=logout` | POST | login | Logout |
| `auth.php?action=profile` | POST | login | Ubah profil |
| `auth.php?action=password` | POST | login | Ubah kata sandi |
| `dashboard.php?action=summary` | GET | login | Ringkasan dashboard |
| `dashboard.php?action=activities` | GET | admin | Log aktivitas sistem |
| `rooms.php?action=index` | GET | login | Daftar ruangan + filter |
| `rooms.php?action=show&id=` | GET | login | Detail ruangan |
| `rooms.php?action=availability` | GET | login | Slot terpakai (ruangan + tanggal) |
| `rooms.php?action=create` | POST | admin | Tambah ruangan (multipart) |
| `rooms.php?action=update` | POST | admin | Ubah ruangan |
| `rooms.php?action=delete` | POST | admin | Hapus ruangan |
| `bookings.php?action=index` | GET | login | Daftar booking (otomatis difilter per role) |
| `bookings.php?action=show&id=` | GET | login | Detail booking |
| `bookings.php?action=calendar` | GET | login | Booking per bulan (kalender) |
| `bookings.php?action=create` | POST | admin, guru | Ajukan booking |
| `bookings.php?action=approve` | POST | admin | Setujui booking |
| `bookings.php?action=reject` | POST | admin | Tolak booking (+ alasan) |
| `bookings.php?action=cancel` | POST | pemilik/admin | Batalkan booking |
| `users.php?action=index` | GET | admin | Daftar pengguna + filter |
| `users.php?action=meta` | GET | login | Data kelas/guru/siswa |
| `users.php?action=create` | POST | admin | Tambah pengguna |
| `users.php?action=update` | POST | admin | Ubah pengguna |
| `users.php?action=toggle` | POST | admin | Aktif/nonaktifkan akun |
| `users.php?action=delete` | POST | admin | Hapus pengguna |
| `academic.php?action=overview` | GET | login | Ringkasan akademik per role |
| `academic.php?action=student&student_id=` | GET | login | Detail progres satu siswa |
| `academic.php?action=scores` | GET | login | Daftar nilai (terfilter) |
| `academic.php?action=subjects` | GET | login | Mata pelajaran |
| `academic.php?action=save-score` | POST | admin, guru | Simpan nilai |
| `academic.php?action=delete-score` | POST | admin, guru | Hapus nilai |

**Contoh memanggil API dengan Fetch (dari browser):**

```js
const res = await fetch('/backoffice-room-availability/backend/api/bookings.php?action=index&status=pending', {
    credentials: 'same-origin'
});
const json = await res.json();
console.log(json.data.bookings);
```

Untuk request `POST`, sertakan header `X-CSRF-Token` (diambil dari `auth.php?action=csrf` atau `auth.php?action=me`).

---

### Notifikasi

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `backend/api/notifications.php?action=index&limit=20` | Daftar notifikasi + jumlah belum dibaca |
| GET | `backend/api/notifications.php?action=unread` | Hanya jumlah belum dibaca (badge lonceng) |
| POST | `backend/api/notifications.php?action=read-all` | Tandai semua sudah dibaca |
| POST | `backend/api/notifications.php?action=read&id=1` | Tandai satu notifikasi |

Riwayat status booking ikut pada `bookings.php?action=show&id=…` (field `logs`).

---

## 9. Cara Kerja Anti Double Booking

1. **Frontend** memuat slot terpakai (`rooms.php?action=availability`) lalu memblokir submit jika rentang waktu bersinggungan (pesan bentrok muncul langsung di form).
2. **Backend** (`Booking::create`) memakai transaksi database:
   ```sql
   START TRANSACTION;
   SELECT id FROM rooms WHERE id = ? FOR UPDATE;   -- kunci baris ruangan
   SELECT ... FROM bookings
    WHERE room_id = ? AND booking_date = ?
      AND status IN ('approved','pending')
      AND start_time < ? AND end_time > ?;          -- irisan waktu
   INSERT INTO bookings ...;
   COMMIT;
   ```
   Kunci `FOR UPDATE` membuat dua request bersamaan diproses berurutan, sehingga tidak ada dua booking yang lolos pada slot yang sama.
3. **Saat approve**, pengecekan diulang (mengecualikan booking itu sendiri) sehingga booking lama yang menunggu tidak bisa disetujui jika sudah ada booking disetujui pada slot yang sama.

Dua rentang dianggap bentrok jika `start_A < end_B AND end_A > start_B`.

---

## 10. Keamanan

| Aspek | Implementasi |
|---|---|
| Password | `password_hash()` (bcrypt) saat simpan, `password_verify()` saat login, `password_needs_rehash()` otomatis |
| SQL Injection | 100% PDO prepared statement (`ATTR_EMULATE_PREPARES = false`) |
| XSS | Semua output di-escape (`UI.escapeHtml` di JS, `e()` di PHP), API mengirim JSON |
| CSRF | Token per session (`hash_equals`) wajib pada semua POST (`X-CSRF-Token`) |
| Session | Cookie `HttpOnly` + `SameSite=Lax`, `session.use_strict_mode`, regenerasi ID saat login, penyimpanan session di `backend/storage/sessions` |
| RBAC | `require_login()` / `require_role()` di setiap endpoint |
| Brute force | Maksimal 5 percobaan login per menit per session |
| Upload | Validasi MIME (`mime_content_type`), batas 3 MB, nama file acak, folder `uploads` menolak eksekusi PHP |
| Validasi input | Helper `validate()` (required, email, min/max, in, int, numeric, date, time, password) |
| Error | Exception ditangkap → JSON rapi; detail teknis hanya saat `APP_ENV=development` |

---

## 11. Pengujian

### Uji API otomatis

```bash
cd backoffice-room-availability
python tests/api_test.py
# atau dengan URL lain:
BASE_URL=http://localhost/backoffice-room-availability python tests/api_test.py
```

Cakupan: login/logout, password salah, RBAC (siswa/guru/admin), CRUD ruangan, CRUD pengguna,
pengajuan booking, **anti double booking** (slot sama, overlap sebagian, slot bersambung),
approve/reject/cancel, validasi tanggal & kapasitas, CRUD nilai akademik, dan CSRF.

Hasil terakhir: **55 pemeriksaan LULUS, 0 gagal.**

### Uji manual (sudah diverifikasi)

- [x] Login 3 peran, redirect sesuai role, logout.
- [x] Dashboard admin/guru/siswa menampilkan data berbeda.
- [x] Tambah ruangan + fasilitas + foto; edit; hapus (dengan proteksi booking aktif).
- [x] Pengajuan booking dari UI → muncul di daftar admin → disetujui.
- [x] Pengajuan kedua pada slot yang sama ditolak (pesan bentrok di form).
- [x] Input nilai → rata-rata, predikat, grafik, dan tabel ikut berubah.
- [x] Tambah pengguna, nonaktifkan, hapus.
- [x] Responsive: 1920 / 1440 / 1366 / 768 / 430 / 390 / 375 / 360 px tanpa horizontal scroll.

---

## 12. Responsive

| Breakpoint | Perilaku |
|---|---|
| ≥ 1280px | Sidebar tetap, grid 4 kolom, chart 2 kolom |
| 1025–1279px | Grid statistik 2 kolom, panel kanan turun ke bawah |
| ≤ 1024px | Sidebar menjadi drawer + hamburger, bottom navigation muncul |
| ≤ 760px | Satu kolom, modal menjadi bottom sheet, tabel scroll horizontal, font & tombol diperkecil |
| ≤ 420px | Statistik 2 kolom kompak, teks footer dipotong dengan ellipsis |

---

## 13. Kustomisasi

- **Warna & radius** → variabel CSS di bagian `:root` pada `frontend/assets/css/style.css`
  (`--accent`, `--text`, `--bg`, `--radius`, `--shadow`, …).
- **Logo** → glyph pintu diambil dari file desain Figma. Berkas favicon ada di
  `frontend/assets/images/logo-rooma.svg`; untuk logo di dalam halaman, path SVG-nya ada di
  `UI.logo()` (`frontend/assets/js/ui.js`) dan `layout.js` (`brandMark()`). Tile biru `#1765F5`
  diatur lewat CSS `.brand-mark`.
- **Font** → ganti berkas di `frontend/assets/fonts/` dan sesuaikan `@font-face` + `--font`.
- **Data contoh** → `database/seed.sql` (hapus baris yang tidak dibutuhkan, import ulang).

---

## 14. Troubleshooting

### Diagnostik cepat

Buka `http://localhost/backoffice-room-availability/backend/api/health.php` di browser.
Halaman ini menampilkan status koneksi database, daftar tabel yang sudah/belum ada, jumlah baris
tiap tabel, dan saran perbaikan. Kalau `"ready": true` dan `users` berisi 12, database sudah siap.

| Masalah | Penyebab & solusi |
|---|---|
| Error `#1146 Table ... doesn't exist` saat import | `seed.sql` diimport **sebelum** `schema.sql`, atau database yang dipilih di phpMyAdmin adalah `mysql` (database sistem). Import `schema.sql` dulu, lalu `seed.sql`, dengan database `room_availability` aktif. |
| Error `#1044 Access denied` / `#1045 Access denied` | Import dijalankan pada database `mysql` (tidak boleh) atau user/password salah. Pilih database `room_availability`; di terminal pakai `mysql -u root` **tanpa** `-p` (XAMPP root tanpa password). |
| Tampilan polos tanpa CSS (teks hitam, ikon besar) | Halaman dibuka dari folder root sehingga path `assets/...` salah. Buka `.../frontend/login.html`, atau `http://localhost/backoffice-room-availability/` (sudah otomatis dialihkan ke folder `frontend/`). |
| "Koneksi database gagal" | MySQL belum jalan, atau `DB_NAME`/`DB_USER`/`DB_PASS` salah di `backend/config/config.php`. Pastikan `schema.sql` sudah diimport. |
| Halaman putih / API error 500 | Cek `C:\xampp\apache\logs\error.log`. Pastikan PHP ≥ 8.0 dan ekstensi `pdo_mysql` aktif. |
| Login berhasil tapi kembali ke halaman login | Cookie session diblokir. Buka lewat `http://localhost/...` (bukan `file://`), dan pastikan folder `backend/storage/sessions` dapat ditulis. |
| Foto ruangan tidak tampil | Folder `backend/uploads` harus ada dan dapat ditulis; periksa `upload_url()` menghasilkan path yang benar. |
| "Token keamanan (CSRF) tidak valid" | Halaman dibuka lama / session kedaluwarsa. Muat ulang halaman lalu ulangi. |
| Port 3306 dipakai aplikasi lain | Hentikan MySQL lain atau ubah port XAMPP + `DB_PORT`. |
| Tabel tidak ditemukan | `schema.sql` belum diimport atau import gagal di tengah; import ulang dari awal (skrip melakukan `DROP DATABASE`). |

---

## 15. Lisensi & Kredit

Proyek tugas sekolah untuk **SMK Telkom Purwokerto**.
Desain mengikuti file Figma "ROOMA" (Room Availability Management).
Bebas digunakan dan dimodifikasi untuk keperluan pembelajaran.
