/* ==========================================================================
   ROOMA — Halaman pengajuan peminjaman (form + kalender interaktif)
   ========================================================================== */

(function () {
    const $ = (id) => document.getElementById(id);
    const today = new Date();
    let user = null;
    let rooms = [];
    let selectedDate = null;
    let viewMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    let busy = [];
    let monthBookings = new Set();

    const TIME_SLOTS = (() => {
        const out = [];
        for (let h = 6; h <= 18; h += 1) {
            out.push(`${String(h).padStart(2, '0')}:00`);
            if (h < 18) out.push(`${String(h).padStart(2, '0')}:30`);
        }
        return out;
    })();

    function iso(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    /** Tanggal hari ini menurut WIB (Asia/Jakarta), bukan zona waktu perangkat. */
    function wibTodayIso() {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
        }).format(new Date());
    }

    const TODAY_ISO = wibTodayIso();

    function toMinutes(time) {
        const [h, m] = String(time).split(':').map(Number);
        return h * 60 + m;
    }

    /* ----------------------------- Time selects ----------------------------- */
    function fillTimes() {
        const start = $('startTime');
        const end = $('endTime');
        const opts = TIME_SLOTS.map((t) => `<option value="${t}">${t.replace(':', '.')}</option>`).join('');
        start.innerHTML = opts;
        end.innerHTML = opts;
        start.value = '08:00';
        end.value = '10:00';
    }

    function updateDateDisplay() {
        const el = $('dateText');
        if (!el) return;
        el.textContent = selectedDate ? UI.formatDateLong(selectedDate) : 'Pilih tanggal pada kalender';
        $('dateDisplay').style.borderColor = selectedDate ? 'var(--accent-line)' : 'var(--border-strong)';
    }

    function updateSubmitState() {
        const hasRoom = Boolean($('roomSelect').value);
        const btn = $('submitBooking');
        btn.disabled = !hasRoom;
        $('submitHint').textContent = hasRoom
            ? 'Pastikan ruangan belum terpakai pada jam yang dipilih.'
            : 'Pilih ruangan terlebih dahulu untuk mengirim pengajuan.';
    }

    /* ----------------------------- Rooms ----------------------------- */
    async function loadRooms() {
        try {
            const res = await API.rooms.list({ status: 'available' });
            rooms = res.data.rooms || [];
            const select = $('roomSelect');
            const groups = {};
            rooms.forEach((r) => {
                groups[r.type_label] = groups[r.type_label] || [];
                groups[r.type_label].push(r);
            });

            select.innerHTML = '<option value="">Pilih ruangan…</option>' + Object.entries(groups).map(([type, list]) => `
                <optgroup label="${UI.escapeAttr(type)}">
                    ${list.map((r) => `<option value="${r.id}">${UI.escapeHtml(r.name)} — ${r.capacity} orang${r.occupied_now ? ' (sedang dipakai)' : ''}</option>`).join('')}
                </optgroup>`).join('');

            const preselect = new URLSearchParams(location.search).get('room');
            if (preselect && rooms.some((r) => String(r.id) === preselect)) {
                select.value = preselect;
                onRoomChange();
            }
        } catch (err) {
            UI.notify.error('Gagal memuat ruangan: ' + err.message);
            $('roomSelect').innerHTML = '<option value="">Gagal memuat ruangan</option>';
        }
    }

    function onRoomChange() {
        const room = rooms.find((r) => r.id === Number($('roomSelect').value));
        const preview = $('roomPreview');

        if (!room) {
            preview.classList.add('hidden');
            preview.innerHTML = '';
            busy = [];
            monthBookings = new Set();
            updateSubmitState();
            renderBusy();
            renderCalendar();
            return;
        }

        preview.classList.remove('hidden');
        preview.innerHTML = `
            <div style="display:flex;gap:12px;align-items:center;padding:12px;border-radius:12px;background:var(--surface-alt)">
                <div class="stat-icon" style="margin:0">${UI.icon(room.type === 'lab' ? 'monitor' : 'door')}</div>
                <div style="min-width:0;flex:1">
                    <div style="font-size:13px;font-weight:700">${UI.escapeHtml(room.name)}</div>
                    <div style="font-size:11.5px;color:var(--muted);margin-top:2px">
                        ${UI.escapeHtml(room.building)} • ${UI.escapeHtml(room.floor)} • ${room.capacity} orang
                    </div>
                </div>
                ${UI.statusBadge(room.live_status)}
            </div>
            <div class="room-facilities" style="margin-top:8px">
                ${(room.facilities || []).slice(0, 5).map((f) => `<span class="tag">${UI.escapeHtml(f)}</span>`).join('')}
            </div>`;

        $('capacityHint').textContent = `Kapasitas ruangan ini maksimal ${room.capacity} orang.`;
        $('participants').max = room.capacity;
        if (Number($('participants').value) > room.capacity) $('participants').value = room.capacity;

        updateSubmitState();
        loadMonthBookings();
        loadAvailability();
    }

    /* ----------------------------- Availability ----------------------------- */
    async function loadAvailability() {
        const roomId = Number($('roomSelect').value);
        if (!roomId || !selectedDate) {
            busy = [];
            renderBusy();
            return;
        }

        $('busyHolder').innerHTML = UI.skeletonRows(2);
        try {
            const res = await API.rooms.availability(roomId, selectedDate);
            busy = res.data.busy || [];
            renderBusy();
            renderCalendar();
        } catch (err) {
            $('busyHolder').innerHTML = `<p class="fs-12 text-muted">${UI.escapeHtml(err.message)}</p>`;
        }
    }

    async function loadMonthBookings() {
        const roomId = Number($('roomSelect').value);
        if (!roomId) {
            monthBookings = new Set();
            renderCalendar();
            return;
        }
        const month = `${viewMonth.getFullYear()}-${String(viewMonth.getMonth() + 1).padStart(2, '0')}`;
        try {
            const res = await API.bookings.calendar({ month, room_id: roomId });
            monthBookings = new Set(Object.keys(res.data.days || {}));
        } catch {
            monthBookings = new Set();
        }
        renderCalendar();
    }

    function renderBusy() {
        const hasRoom = Boolean($('roomSelect').value);
        $('busyDate').textContent = !hasRoom
            ? 'Pilih ruangan'
            : selectedDate ? UI.formatDate(selectedDate) : 'Pilih tanggal';
        if (!busy.length) {
            $('busyHolder').innerHTML = `
                <div class="empty" style="padding:22px 10px">
                    <div class="empty-icon" style="width:44px;height:44px;border-radius:14px">${UI.icon('checkCircle')}</div>
                    <h3 style="font-size:13px">Belum ada jadwal</h3>
                    <p style="font-size:11.5px">Ruangan masih kosong pada tanggal ini.</p>
                </div>`;
            return;
        }

        $('busyHolder').innerHTML = `<div class="list">${busy.map((b) => `
            <div class="list-item" style="padding:10px 12px">
                <div class="avatar avatar-sm" data-tone="${b.status === 'approved' ? 'red' : 'amber'}">
                    ${UI.icon('clock')}
                </div>
                <div class="list-main">
                    <div class="list-title" style="font-size:12.5px">${b.start} – ${b.end}</div>
                    <div class="list-meta"><span>${UI.escapeHtml(b.purpose)}</span></div>
                </div>
                ${UI.statusBadge(b.status)}
            </div>`).join('')}</div>`;
    }

    /* ----------------------------- Calendar ----------------------------- */
    function renderCalendar() {
        const grid = $('calendarGrid');
        const year = viewMonth.getFullYear();
        const month = viewMonth.getMonth();
        $('calTitle').textContent = `${UI.MONTHS[month]} ${year}`;

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const prevDays = new Date(year, month, 0).getDate();

        let html = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
            .map((d) => `<div class="calendar-dow">${d}</div>`).join('');

        // Senin sebagai hari pertama
        const offset = (firstDay + 6) % 7;
        for (let i = offset - 1; i >= 0; i -= 1) {
            html += `<div class="cal-day is-muted">${prevDays - i}</div>`;
        }

        const todayIso = TODAY_ISO;
        for (let d = 1; d <= daysInMonth; d += 1) {
            const date = new Date(year, month, d);
            const dateIso = iso(date);
            // Tanggal lampau dikunci; semua tanggal mendatang (tanpa batas) bisa dipilih.
            const isPast = dateIso < TODAY_ISO;
            const classes = ['cal-day'];
            if (isPast) classes.push('is-past');
            if (dateIso === todayIso) classes.push('is-today');
            if (dateIso === selectedDate) classes.push('is-selected');
            if (monthBookings.has(dateIso)) classes.push('has-booking');
            html += `<button type="button" class="${classes.join(' ')}" data-date="${dateIso}"
                        ${isPast ? 'disabled' : ''} aria-label="${UI.formatDate(dateIso)}">${d}</button>`;
        }

        const totalCells = offset + daysInMonth;
        for (let i = 1; i <= (7 - (totalCells % 7)) % 7; i += 1) {
            html += `<div class="cal-day is-muted">${i}</div>`;
        }

        grid.innerHTML = html;
    }

    /** Modal kecil untuk lompat ke bulan/tahun mana pun (tanpa mengubah desain halaman). */
    function openMonthPicker() {
        const baseYear = viewMonth.getFullYear();
        const baseMonth = viewMonth.getMonth();
        const years = [];
        for (let y = baseYear - 2; y <= baseYear + 6; y += 1) years.push(y);

        UI.modal({
            title: 'Pilih bulan & tahun',
            subtitle: 'Lompat cepat ke periode peminjaman',
            size: 'sm',
            body: `
                <div class="mp-years" id="mpYears">
                    ${years.map((y) => `<button type="button" class="mp-year ${y === baseYear ? 'is-active' : ''}"
                        data-year="${y}">${y}</button>`).join('')}
                </div>
                <div class="mp-months" id="mpMonths">
                    ${UI.MONTHS.map((m, i) => `<button type="button" class="mp-month ${i === baseMonth ? 'is-active' : ''}"
                        data-month="${i}">${m.slice(0, 3)}</button>`).join('')}
                </div>`,
            footer: `<button class="btn btn-ghost" type="button" data-close>Tutup</button>`,
            onMount: (backdrop, close) => {
                backdrop.querySelector('[data-close]').addEventListener('click', () => close());

                let year = baseYear;
                backdrop.querySelectorAll('.mp-year').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        year = Number(btn.dataset.year);
                        backdrop.querySelectorAll('.mp-year').forEach((x) => x.classList.toggle('is-active', x === btn));
                    });
                });

                backdrop.querySelectorAll('.mp-month').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        viewMonth = new Date(year, Number(btn.dataset.month), 1);
                        renderCalendar();
                        loadMonthBookings();
                        close();
                    });
                });
            },
        });
    }

    /* ----------------------------- Submit ----------------------------- */
    function checkOverlap(start, end) {
        const s = toMinutes(start);
        const e = toMinutes(end);
        return busy.find((b) => s < toMinutes(b.end) && e > toMinutes(b.start));
    }

    function showConflict(message) {
        const alert = $('conflictAlert');
        if (!message) {
            alert.classList.add('hidden');
            alert.innerHTML = '';
            return;
        }
        alert.classList.remove('hidden');
        alert.innerHTML = `
            <div class="auth-note" style="background:var(--red-soft);color:#8f2f2a;margin-bottom:0">
                ${UI.icon('alert')}
                <span>${UI.escapeHtml(message)}</span>
            </div>`;
    }

    async function submit(e) {
        e.preventDefault();
        const form = $('bookingForm');
        UI.clearErrors(form);
        showConflict('');

        const roomId = Number($('roomSelect').value);
        const start = $('startTime').value;
        const end = $('endTime').value;
        const purpose = $('purpose').value.trim();
        const notes = $('notes').value.trim();
        const participants = Number($('participants').value);

        let hasError = false;
        if (!roomId) { UI.fieldError(form, 'room_id', 'Pilih ruangan terlebih dahulu.'); hasError = true; }
        if (!selectedDate) { UI.notify.warning('Pilih tanggal peminjaman pada kalender.'); hasError = true; }
        if (toMinutes(end) <= toMinutes(start)) {
            UI.fieldError(form, 'end_time', 'Jam selesai harus lebih besar dari jam mulai.');
            hasError = true;
        }
        if (purpose.length < 5) {
            UI.fieldError(form, 'purpose', 'Tujuan peminjaman minimal 5 karakter.');
            hasError = true;
        }
        if (!participants || participants < 1) {
            UI.fieldError(form, 'participants', 'Jumlah peserta minimal 1 orang.');
            hasError = true;
        }
        if (hasError) return;

        const conflict = checkOverlap(start, end);
        if (conflict) {
            showConflict(`Jadwal bentrok dengan peminjaman ${conflict.start}–${conflict.end} (${conflict.purpose}). Pilih waktu lain.`);
            return;
        }

        const btn = $('submitBooking');
        UI.setLoading(btn, true);
        try {
            const res = await API.bookings.create({
                room_id: roomId,
                booking_date: selectedDate,
                start_time: start,
                end_time: end,
                purpose,
                notes,
                participants,
            });
            UI.notify.success(res.message, 'Pengajuan terkirim');
            setTimeout(() => location.href = 'bookings.html', 900);
        } catch (err) {
            UI.setLoading(btn, false);
            Object.entries(err.errors || {}).forEach(([field, message]) => UI.fieldError(form, field, message));
            if (err.status === 409) showConflict(err.message);
            UI.notify.error(err.message);
        }
    }

    /* ----------------------------- Boot ----------------------------- */
    async function boot() {
        user = await Layout.init({
            page: 'booking',
            title: 'Ajukan Booking',
            roles: ['admin', 'teacher'],
        });
        if (!user) return;

        fillTimes();
        await loadRooms();

        // Default: hari ini
        selectedDate = TODAY_ISO;
        $('bookingDate').value = selectedDate;
        updateDateDisplay();
        updateSubmitState();
        renderCalendar();

        $('calendarGrid').addEventListener('click', (e) => {
            const btn = e.target.closest('.cal-day[data-date]');
            if (!btn || btn.disabled) return;
            selectedDate = btn.dataset.date;
            $('bookingDate').value = selectedDate;
            busy = [];
            updateDateDisplay();
            updateSubmitState();
            renderCalendar();
            loadAvailability();
        });

        $('calPrev').addEventListener('click', () => {
            viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1);
            renderCalendar();
            loadMonthBookings();
        });
        $('calNext').addEventListener('click', () => {
            viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1);
            renderCalendar();
            loadMonthBookings();
        });

        // Judul bulan bisa diklik untuk lompat ke bulan/tahun mana pun.
        $('calTitle')?.addEventListener('click', openMonthPicker);

        $('roomSelect').addEventListener('change', onRoomChange);
        $('bookingForm').addEventListener('submit', submit);
        $('resetForm').addEventListener('click', () => {
            setTimeout(() => {
                $('roomSelect').value = '';
                $('roomPreview').classList.add('hidden');
                busy = [];
                monthBookings = new Set();
                renderBusy();
                showConflict('');
                fillTimes();
                updateSubmitState();
                renderCalendar();
            }, 10);
        });

        // Jika ruangan sudah dipilih dari URL
        if ($('roomSelect').value) onRoomChange();
    }

    document.addEventListener('DOMContentLoaded', boot);
})();
