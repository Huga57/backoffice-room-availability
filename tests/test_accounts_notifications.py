#!/usr/bin/env python3
"""
Uji akun baru + catatan + notifikasi + riwayat booking (ROOMA v2).

Jalankan:
    python tests/test_accounts_notifications.py
BASE_URL bisa diatur lewat environment variable.
"""

import http.cookiejar
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, timedelta

BASE_URL = os.environ.get("BASE_URL", "http://127.0.0.1:8090").rstrip("/")

PASSED = 0
FAILED = 0


class Session:
    def __init__(self):
        self.jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.jar)
        )
        self.csrf = None

    def _url(self, endpoint, params):
        url = f"{BASE_URL}/backend/api/{endpoint}"
        if params:
            url += "?" + urllib.parse.urlencode(params)
        return url

    def get(self, endpoint, params=None):
        req = urllib.request.Request(self._url(endpoint, params), method="GET")
        return self._send(req)

    def post(self, endpoint, payload=None, params=None):
        if self.csrf is None:
            self.get("auth.php", {"action": "csrf"})
        data = json.dumps(payload or {}).encode()
        req = urllib.request.Request(
            self._url(endpoint, params),
            data=data,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "X-CSRF-Token": self.csrf or "",
            },
        )
        return self._send(req)

    def _send(self, req):
        try:
            with self.opener.open(req, timeout=20) as resp:
                body = json.loads(resp.read().decode() or "{}")
                status = resp.status
        except urllib.error.HTTPError as e:
            raw = e.read().decode()
            try:
                body = json.loads(raw or "{}")
            except json.JSONDecodeError:
                body = {"success": False, "message": raw[:200]}
            status = e.code

        token = (body.get("data") or {}).get("csrf_token")
        if token:
            self.csrf = token
        return status, body

    def login(self, email, password):
        return self.post("auth.php", {"email": email, "password": password}, {"action": "login"})


def check(label, condition, detail=""):
    global PASSED, FAILED
    if condition:
        PASSED += 1
        print(f"  OK   {label}")
    else:
        FAILED += 1
        print(f"  GAGAL {label}  {detail}")


def main():
    print(f"BASE_URL = {BASE_URL}\n")

    # ---------------------------------------------------------------- akun
    print("[1] Akun admin (tidak boleh berubah)")
    admin = Session()
    status, body = admin.login("admin@admin.smktelkom-pwt.sch.id", "Admin7510")
    check("Admin login tetap berhasil", status == 200 and body.get("success"), body.get("message"))
    check("Role admin tetap admin", (body.get("data") or {}).get("user", {}).get("role") == "admin")

    print("[2] Akun wali kelas baru")
    teacher = Session()
    status, body = teacher.login("ibu.peri@smktelkom-pwt.sch.id", "Nadia0mdpl")
    check("Login ibu.peri", status == 200 and body.get("success"), body.get("message"))
    teacher_user = (body.get("data") or {}).get("user") or {}
    check("Role = teacher", teacher_user.get("role") == "teacher", teacher_user.get("role"))
    check("Nama = Ibu Peri", teacher_user.get("name") == "Ibu Peri", teacher_user.get("name"))

    print("[3] Lima akun siswa")
    student_emails = [
        "47@student.smktelkom-pwt.sch.id",
        "77@student.smktelkom-pwt.sch.id",
        "26@student.smktelkom-pwt.sch.id",
        "50@student.smktelkom-pwt.sch.id",
        "41@student.smktelkom-pwt.sch.id",
    ]
    student_sessions = {}
    for email in student_emails:
        s = Session()
        status, body = s.login(email, "hihuuu123")
        role = ((body.get("data") or {}).get("user") or {}).get("role")
        check(f"Login {email.split('@')[0]} -> {role}", status == 200 and role == "student",
              body.get("message"))
        student_sessions[email] = s

    print("[4] Siswa tidak boleh mengajukan booking")
    status, body = student_sessions[student_emails[0]].post(
        "bookings.php", {"room_id": 1, "booking_date": str(date.today()), "start_time": "10:00",
                         "end_time": "11:00", "purpose": "Uji akses siswa"}, {"action": "create"})
    check("Siswa ditolak (403)", status == 403, f"status={status} {body.get('message')}")

    # ------------------------------------------------------------ booking
    print("[5] Guru mengajukan booking + catatan")
    rooms = admin.get("rooms.php", {"action": "index", "status": "available"})
    room_list = (rooms[1].get("data") or {}).get("rooms") or []
    check("Ada ruangan tersedia", bool(room_list))
    room = room_list[0]
    target_date = (date.today() + timedelta(days=9)).isoformat()

    status, body = teacher.post("bookings.php", {
        "room_id": room["id"],
        "booking_date": target_date,
        "start_time": "13:00",
        "end_time": "15:00",
        "purpose": "UJI rapat wali kelas",
        "notes": "Butuh proyektor dan mic tambahan",
        "participants": 20,
    }, {"action": "create"})
    check("Pengajuan tersimpan", status == 200 and body.get("success"), body.get("message"))
    booking = ((body.get("data") or {}).get("booking") or {})
    booking_id = booking.get("id")
    check("Status pending", booking.get("status") == "pending", booking.get("status"))
    check("Catatan tersimpan", booking.get("notes") == "Butuh proyektor dan mic tambahan",
          booking.get("notes"))

    print("[6] Notifikasi admin untuk pengajuan baru")
    status, body = admin.get("notifications.php", {"action": "index", "limit": 20})
    notifs = (body.get("data") or {}).get("notifications") or []
    unread = (body.get("data") or {}).get("unread")
    check("Admin punya notifikasi", len(notifs) > 0)
    check("Ada notifikasi 'submitted'", any(n.get("type") == "submitted" for n in notifs))
    check("Unread > 0", isinstance(unread, int) and unread > 0, unread)

    print("[7] Notifikasi konfirmasi untuk guru")
    status, body = teacher.get("notifications.php", {"action": "index", "limit": 20})
    t_notifs = (body.get("data") or {}).get("notifications") or []
    check("Guru dapat konfirmasi pengajuan", any("terkirim" in (n.get("title") or "").lower()
                                                 for n in t_notifs), [n.get("title") for n in t_notifs])

    print("[8] Bentrok jadwal ditolak")
    status, body = teacher.post("bookings.php", {
        "room_id": room["id"], "booking_date": target_date,
        "start_time": "14:00", "end_time": "16:00",
        "purpose": "UJI bentrok jadwal", "participants": 10,
    }, {"action": "create"})
    check("Bentrok ditolak (409)", status == 409, f"status={status} {body.get('message')}")

    print("[9] Admin menyetujui")
    status, body = admin.post("bookings.php", {"id": booking_id}, {"action": "approve"})
    check("Approve sukses", status == 200 and body.get("success"), body.get("message"))

    status, body = teacher.get("notifications.php", {"action": "index", "limit": 20})
    t_notifs = (body.get("data") or {}).get("notifications") or []
    check("Guru dapat notifikasi disetujui",
          any(n.get("type") == "approved" for n in t_notifs),
          [n.get("type") for n in t_notifs])

    print("[10] Riwayat status booking")
    status, body = admin.get("bookings.php", {"action": "show", "id": booking_id})
    logs = (body.get("data") or {}).get("logs") or []
    actions = [l.get("action") for l in logs]
    check("Log 'created' ada", "created" in actions, actions)
    check("Log 'approved' ada", "approved" in actions, actions)
    check("Pelaku tercatat", all(l.get("actor_name") for l in logs))

    print("[11] Admin menolak dengan alasan")
    status, body = teacher.post("bookings.php", {
        "room_id": room["id"], "booking_date": (date.today() + timedelta(days=11)).isoformat(),
        "start_time": "08:00", "end_time": "09:00",
        "purpose": "UJI pengajuan untuk ditolak", "participants": 5,
    }, {"action": "create"})
    reject_id = ((body.get("data") or {}).get("booking") or {}).get("id")
    check("Pengajuan kedua dibuat", status == 200 and reject_id, body.get("message"))

    status, body = admin.post("bookings.php",
                              {"id": reject_id, "reason": "Ruangan dipakai kegiatan sekolah"},
                              {"action": "reject"})
    check("Reject sukses", status == 200 and body.get("success"), body.get("message"))

    status, body = teacher.get("notifications.php", {"action": "index", "limit": 30})
    t_notifs = (body.get("data") or {}).get("notifications") or []
    rejected = [n for n in t_notifs if n.get("type") == "rejected"]
    check("Guru dapat notifikasi ditolak", bool(rejected))
    check("Alasan penolakan ikut terkirim",
          bool(rejected) and "kegiatan sekolah" in (rejected[0].get("message") or ""),
          rejected[0].get("message") if rejected else "-")

    print("[12] Guru membatalkan pengajuan")
    status, body = teacher.post("bookings.php", {
        "room_id": room["id"], "booking_date": (date.today() + timedelta(days=12)).isoformat(),
        "start_time": "10:00", "end_time": "11:00",
        "purpose": "UJI pengajuan untuk dibatalkan", "participants": 5,
    }, {"action": "create"})
    cancel_id = ((body.get("data") or {}).get("booking") or {}).get("id")
    status, body = teacher.post("bookings.php", {"id": cancel_id}, {"action": "cancel"})
    check("Cancel sukses", status == 200 and body.get("success"), body.get("message"))

    status, body = admin.get("notifications.php", {"action": "index", "limit": 30})
    a_notifs = (body.get("data") or {}).get("notifications") or []
    check("Admin diberi tahu pembatalan",
          any(n.get("type") == "cancelled" for n in a_notifs),
          [n.get("type") for n in a_notifs])

    print("[13] Tandai notifikasi dibaca")
    status, body = teacher.post("notifications.php", {}, {"action": "read-all"})
    check("read-all sukses", status == 200 and body.get("success"), body.get("message"))
    status, body = teacher.get("notifications.php", {"action": "unread"})
    check("Unread guru = 0", (body.get("data") or {}).get("unread") == 0,
          (body.get("data") or {}).get("unread"))

    print("[14] Data tersimpan di database (bukan data palsu)")
    status, body = teacher.get("bookings.php", {"action": "index", "limit": 50})
    mine = (body.get("data") or {}).get("bookings") or []
    check("Booking guru ada di daftar", any(b.get("id") == booking_id for b in mine), len(mine))
    check("Notes ikut terkirim ke frontend",
          any(b.get("notes") == "Butuh proyektor dan mic tambahan" for b in mine))

    print(f"\nLULUS: {PASSED}   GAGAL: {FAILED}")
    print("ID uji -> booking:", booking_id, "| reject:", reject_id, "| cancel:", cancel_id)
    return 0 if FAILED == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
