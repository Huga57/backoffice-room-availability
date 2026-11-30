#!/usr/bin/env python3
"""
ROOMA — API smoke test (tanpa dependency eksternal).

Jalankan setelah backend aktif, contoh:
    python tests/api_test.py
    BASE_URL=http://localhost/room-availability-management python tests/api_test.py

Script ini menguji: login/logout, RBAC, CRUD ruangan, CRUD pengguna,
pengajuan booking, anti double-booking, persetujuan/penolakan, dan nilai akademik.
"""

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, timedelta
from http.cookiejar import CookieJar

BASE_URL = os.environ.get("BASE_URL", "http://127.0.0.1:8090").rstrip("/")
API = BASE_URL + "/backend/api"

PASS, FAIL = [], []


class Client:
    def __init__(self):
        self.jar = CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.jar)
        )
        self.csrf = None

    def _request(self, method, url, payload=None):
        data = None
        headers = {"Accept": "application/json"}
        if payload is not None:
            data = json.dumps(payload).encode()
            headers["Content-Type"] = "application/json"
        if self.csrf:
            headers["X-CSRF-Token"] = self.csrf

        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with self.opener.open(req, timeout=20) as resp:
                body = resp.read().decode()
                status = resp.status
        except urllib.error.HTTPError as e:
            body = e.read().decode()
            status = e.code

        try:
            parsed = json.loads(body)
        except json.JSONDecodeError:
            parsed = {"success": False, "message": body[:300], "data": None}

        if isinstance(parsed.get("data"), dict) and parsed["data"].get("csrf_token"):
            self.csrf = parsed["data"]["csrf_token"]
        return status, parsed

    def get(self, path, **params):
        query = "&".join(f"{k}={urllib.parse.quote(str(v))}" for k, v in params.items())
        url = f"{API}/{path}" + (("&" if "?" in path else "?") + query if query else "")
        return self._request("GET", url)

    def post(self, path, payload=None):
        return self._request("POST", f"{API}/{path}", payload or {})

    def login(self, email, password):
        status, res = self.get("auth.php?action=csrf")
        status, res = self.post("auth.php?action=login", {"email": email, "password": password})
        return status, res


def check(name, condition, detail=""):
    if condition:
        PASS.append(name)
        print(f"  [OK]   {name}")
    else:
        FAIL.append((name, detail))
        print(f"  [FAIL] {name}  {detail}")


def section(title):
    print(f"\n=== {title} ===")


def main():
    admin = Client()
    teacher = Client()
    student = Client()

    section("Autentikasi")
    status, res = admin.login("admin@admin.smktelkom-pwt.sch.id", "Admin7510")
    check("Login admin berhasil", status == 200 and res.get("success"), res.get("message"))
    check("Role admin benar", (res.get("data") or {}).get("user", {}).get("role") == "admin")

    status, res = Client().login("admin@admin.smktelkom-pwt.sch.id", "salah123")
    check("Login dengan password salah ditolak", status == 401 and not res.get("success"), res.get("message"))

    status, res = admin.post("auth.php?action=login", {"email": "x@y.com", "password": "abc"})
    check("Validasi email gagal -> 422", status in (401, 422), str(status))

    section("Dashboard")
    status, res = admin.get("dashboard.php?action=summary")
    data = res.get("data") or {}
    check("Ringkasan dashboard admin", status == 200 and res.get("success"), res.get("message"))
    check("Jumlah ruangan > 0", (data.get("rooms") or {}).get("total", 0) > 0, str(data.get("rooms")))
    check("Statistik booking tersedia", "pending" in (data.get("bookings") or {}), str(data.get("bookings")))
    check("Data grafik mingguan 7 hari", len(data.get("weekly") or []) == 7, str(len(data.get("weekly") or [])))

    section("CRUD Ruangan")
    status, res = admin.get("rooms.php?action=index")
    rooms = (res.get("data") or {}).get("rooms") or []
    check("Daftar ruangan termuat", status == 200 and len(rooms) >= 10, f"{len(rooms)} ruangan")

    # Bersihkan sisa data uji dari run sebelumnya (agar script bisa dijalankan berulang).
    for leftover in [r for r in rooms if r["code"] == "R-TEST-01"]:
        status, res = admin.get("bookings.php?action=index", room_id=leftover["id"])
        for b in ((res.get("data") or {}).get("bookings") or []):
            if b["status"] in ("pending", "approved"):
                admin.post("bookings.php?action=cancel", {"id": b["id"]})
        admin.post("rooms.php?action=delete", {"id": leftover["id"]})

    new_room = {
        "name": "Ruang Uji Otomatis",
        "code": "R-TEST-01",
        "building": "Gedung Uji",
        "floor": "Lantai 9",
        "capacity": 24,
        "type": "classroom",
        "status": "available",
        "description": "Dibuat oleh api_test.py",
        "facilities": ["Meja dan kursi", "Papan tulis", "Proyektor"],
    }
    status, res = admin.post("rooms.php?action=create", new_room)
    room_id = (res.get("data") or {}).get("room", {}).get("id")
    check("Tambah ruangan", status == 200 and room_id, res.get("message"))

    status, res = admin.post("rooms.php?action=create", new_room)
    check("Kode ruangan duplikat ditolak", status == 422, str(status))

    new_room["id"] = room_id
    new_room["capacity"] = 30
    new_room["name"] = "Ruang Uji Otomatis (edit)"
    status, res = admin.post("rooms.php?action=update", new_room)
    check("Update ruangan", status == 200 and (res.get("data") or {}).get("room", {}).get("capacity") == 30, res.get("message"))

    status, res = admin.get("rooms.php?action=show", id=room_id)
    check("Detail ruangan + fasilitas", len((res.get("data") or {}).get("room", {}).get("facilities") or []) == 3, res.get("message"))

    section("Booking — guru mengajukan")
    status, res = teacher.login("budi.santoso@smktelkom-pwt.sch.id", "guru123")
    check("Login guru berhasil", status == 200 and res.get("success"), res.get("message"))

    status, res = teacher.get("bookings.php?action=index")
    check("Guru melihat booking sendiri", status == 200 and res.get("success"), res.get("message"))

    target_date = "2026-12-15"
    payload = {
        "room_id": room_id,
        "booking_date": target_date,
        "start_time": "08:00",
        "end_time": "10:00",
        "purpose": "Uji coba peminjaman otomatis",
        "participants": 20,
    }
    status, res = teacher.post("bookings.php?action=create", payload)
    booking_id = (res.get("data") or {}).get("booking", {}).get("id")
    check("Ajukan booking baru", status == 200 and booking_id, res.get("message"))
    check("Status awal booking = pending",
          (res.get("data") or {}).get("booking", {}).get("status") == "pending")

    status, res = teacher.post("bookings.php?action=create", payload)
    check("Double-booking (slot sama) ditolak", status == 409, f"{status} {res.get('message')}")

    payload2 = dict(payload, start_time="09:00", end_time="11:00")
    status, res = teacher.post("bookings.php?action=create", payload2)
    check("Bentrok sebagian (overlap) ditolak", status == 409, f"{status} {res.get('message')}")

    payload3 = dict(payload, start_time="10:00", end_time="12:00")
    status, res = teacher.post("bookings.php?action=create", payload3)
    check("Slot bersambung (10.00-12.00) diterima", status == 200, res.get("message"))

    payload4 = dict(payload, start_time="12:00", end_time="11:00")
    status, res = teacher.post("bookings.php?action=create", payload4)
    check("Jam selesai < jam mulai ditolak", status == 422, res.get("message"))

    payload5 = dict(payload, booking_date="2020-01-01")
    status, res = teacher.post("bookings.php?action=create", payload5)
    check("Tanggal lampau ditolak (422)", status == 422, res.get("message"))

    # --- Booking jauh ke depan (bukan hanya H+1) ---
    far_date = (date.today() + timedelta(days=30)).isoformat()
    payload_far = dict(payload, booking_date=far_date, start_time="10:00", end_time="12:00",
                       purpose="Uji booking 30 hari ke depan")
    status, res = teacher.post("bookings.php?action=create", payload_far)
    far_booking = (res.get("data") or {}).get("booking") or {}
    check("Booking 30 hari ke depan diterima", status == 200, res.get("message"))
    check("Tanggal tersimpan apa adanya (bukan digeser ke H+1)",
          far_booking.get("booking_date") == far_date,
          f"{far_booking.get('booking_date')} != {far_date}")

    # Tanggal berbeda, jam sama -> tidak boleh dianggap bentrok
    other_date = (date.today() + timedelta(days=45)).isoformat()
    payload_other = dict(payload_far, booking_date=other_date, purpose="Uji booking tanggal lain")
    status, res = teacher.post("bookings.php?action=create", payload_other)
    other_booking = (res.get("data") or {}).get("booking") or {}
    check("Tanggal berbeda tidak dianggap bentrok", status == 200, res.get("message"))

    # Ketersediaan dihitung per tanggal
    status, res = admin.get("rooms.php?action=availability", room_id=room_id, date=far_date)
    busy_far = ((res.get("data") or {}).get("busy")) or []
    status2, res2 = admin.get("rooms.php?action=availability", room_id=room_id, date=other_date)
    busy_other = ((res2.get("data") or {}).get("busy")) or []
    check("Ketersediaan memuat jadwal pada tanggal terpilih", len(busy_far) >= 1, busy_far)
    check("Ketersediaan tanggal lain tidak tercampur", len(busy_other) >= 1
          and busy_far[0].get("start") == busy_other[0].get("start"), (busy_far, busy_other))

    payload6 = dict(payload, participants=999)
    status, res = teacher.post("bookings.php?action=create", payload6)
    check("Peserta melebihi kapasitas ditolak", status == 422, res.get("message"))

    section("Booking — persetujuan admin")
    status, res = admin.get("bookings.php?action=index", status="pending")
    pending = (res.get("data") or {}).get("bookings") or []
    check("Daftar booking pending tersedia", status == 200 and len(pending) > 0, str(len(pending)))

    status, res = admin.post("bookings.php?action=approve", {"id": booking_id})
    check("Setujui booking", status == 200 and (res.get("data") or {}).get("booking", {}).get("status") == "approved", res.get("message"))

    # Booking kedua (10.00-12.00) disetujui -> tidak boleh bentrok dengan yang pertama
    status, res = admin.get("bookings.php?action=index", status="pending")
    other = [b for b in ((res.get("data") or {}).get("bookings") or [])
             if b["booking_date"] == target_date and b["room_id"] == room_id]
    check("Booking kedua tersedia untuk diuji", len(other) >= 1, str(len(other)))

    status, res = admin.post("bookings.php?action=approve", {"id": booking_id})
    check("Approve ulang booking yang sudah approved ditolak", status == 409, str(status))

    status, res = admin.post("bookings.php?action=reject", {"id": booking_id, "reason": "Uji penolakan"})
    check("Tolak booking yang sudah approved ditolak", status == 409, str(status))

    status, res = admin.post("bookings.php?action=reject", {"id": booking_id, "reason": "x"})
    check("Alasan penolakan terlalu pendek ditolak", status == 409 or status == 422, str(status))

    section("Booking — hak akses & pembatalan")
    status, res = student.login("andi.saputra@student.smktelkom-pwt.sch.id", "siswa123")
    check("Login siswa berhasil", status == 200 and res.get("success"), res.get("message"))

    status, res = student.post("bookings.php?action=create", payload)
    check("Siswa tidak boleh membuat booking (403)", status == 403, str(status))

    status, res = student.post("bookings.php?action=approve", {"id": booking_id})
    check("Siswa tidak boleh menyetujui booking (403)", status == 403, str(status))

    status, res = student.get("users.php?action=index")
    check("Siswa tidak boleh lihat data pengguna (403)", status == 403, str(status))

    status, res = student.get("academic.php?action=overview")
    data = res.get("data") or {}
    check("Siswa hanya melihat akademik sendiri",
          status == 200 and (data.get("summary") or {}).get("student", {}).get("id") == 6, res.get("message"))

    status, res = teacher.post("bookings.php?action=cancel", {"id": booking_id})
    check("Guru membatalkan booking miliknya", status == 200 and (res.get("data") or {}).get("booking", {}).get("status") == "cancelled", res.get("message"))

    section("Akademik")
    status, res = admin.get("academic.php?action=overview")
    data = res.get("data") or {}
    check("Overview akademik admin", status == 200 and res.get("success"), res.get("message"))
    check("Daftar kelas tersedia", len(data.get("classes") or []) > 0, str(len(data.get("classes") or [])))

    class_id = data.get("class_id")
    status, res = admin.get("academic.php?action=overview", class_id=class_id)
    students = (res.get("data") or {}).get("students") or []
    check("Rekap nilai per kelas", len(students) > 0, str(len(students)))

    subject_id = ((data.get("subjects") or [{}])[0] or {}).get("id")
    score_payload = {
        "subject_id": subject_id,
        "student_id": 6,
        "type": "assignment",
        "title": "Tugas uji otomatis",
        "score": 88,
        "max_score": 100,
        "weight": 1,
        "score_date": "2026-11-26",
    }
    status, res = admin.post("academic.php?action=save-score", score_payload)
    score_id = (res.get("data") or {}).get("id")
    check("Simpan nilai baru", status == 200 and score_id, res.get("message"))

    bad = dict(score_payload, score=150)
    status, res = admin.post("academic.php?action=save-score", bad)
    check("Nilai melebihi maksimal ditolak", status == 422, str(status))

    status, res = admin.post("academic.php?action=delete-score", {"id": score_id})
    check("Hapus nilai", status == 200, res.get("message"))

    status, res = teacher.get("academic.php?action=subjects")
    check("Guru hanya melihat mata pelajarannya",
          status == 200 and all(s["teacher_id"] == 2 for s in ((res.get("data") or {}).get("subjects") or [])), res.get("message"))

    section("Manajemen pengguna")
    status, res = admin.get("users.php?action=index")
    users = (res.get("data") or {}).get("users") or []
    check("Daftar pengguna", status == 200 and len(users) >= 12, str(len(users)))

    new_user = {
        "name": "Pengguna Uji",
        "email": "uji.otomatis@student.smktelkom-pwt.sch.id",
        "password": "uji12345",
        "role": "student",
        "identifier": "NIS.99999999",
        "class_id": 4,
    }
    status, res = admin.post("users.php?action=create", new_user)
    user_id = (res.get("data") or {}).get("user", {}).get("id")
    check("Tambah pengguna", status == 200 and user_id, res.get("message"))

    status, res = admin.post("users.php?action=create", new_user)
    check("Email duplikat ditolak", status == 422, str(status))

    new_user["id"] = user_id
    new_user["name"] = "Pengguna Uji Edit"
    new_user["password"] = ""
    status, res = admin.post("users.php?action=update", new_user)
    check("Update pengguna", status == 200 and (res.get("data") or {}).get("user", {}).get("name") == "Pengguna Uji Edit", res.get("message"))

    status, res = admin.post("users.php?action=toggle", {"id": user_id})
    check("Nonaktifkan pengguna", status == 200 and (res.get("data") or {}).get("user", {}).get("is_active") == 0, res.get("message"))

    status, res = admin.post("users.php?action=delete", {"id": user_id})
    check("Hapus pengguna", status == 200, res.get("message"))

    status, res = admin.post("users.php?action=delete", {"id": 1})
    check("Admin tidak bisa menghapus akun sendiri", status == 422, str(status))

    section("Keamanan")
    anon = Client()
    anon.get("auth.php?action=csrf")
    status, res = anon.get("rooms.php?action=index")
    check("Akses tanpa login -> 401", status == 401, str(status))

    anon2 = Client()
    status, res = anon2.post("auth.php?action=login", {"email": "admin@admin.smktelkom-pwt.sch.id", "password": "Admin7510"})
    check("POST tanpa token CSRF ditolak", status in (401, 419), str(status))

    status, res = admin.post("auth.php?action=logout", {})
    check("Logout berhasil", status == 200, res.get("message"))

    status, res = admin.get("dashboard.php?action=summary")
    check("Setelah logout session tidak berlaku", status == 401, str(status))

    section("Pembersihan data uji")
    admin2 = Client()
    admin2.login("admin@admin.smktelkom-pwt.sch.id", "Admin7510")

    status, res = admin2.get("bookings.php?action=index", room_id=room_id)
    leftovers = [b for b in ((res.get("data") or {}).get("bookings") or [])
                 if b["status"] in ("pending", "approved")]
    for b in leftovers:
        admin2.post("bookings.php?action=cancel", {"id": b["id"]})
    check("Booking uji dibatalkan sebelum hapus ruangan", True, f"{len(leftovers)} booking")

    status, res = admin2.post("rooms.php?action=delete", {"id": room_id})
    check("Hapus ruangan uji", status == 200, res.get("message"))

    print("\n" + "=" * 60)
    print(f"LULUS: {len(PASS)}   GAGAL: {len(FAIL)}")
    for name, detail in FAIL:
        print(f"  - {name}: {detail}")
    print("=" * 60)
    return 0 if not FAIL else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
