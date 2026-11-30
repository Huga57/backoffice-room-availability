/* ==========================================================================
   ROOMA — Halaman daftar & persetujuan booking
   ========================================================================== */

(function () {
    const $ = (id) => document.getElementById(id);
    let user = null;
    let bookings = [];
    let stats = {};
    let activeStatus = 'all';
    let searchTerm = '';

    const TABS = [
        { key: 'all', label: 'Semua' },
        { key: 'pending', label: 'Menunggu' },
        { key: 'approved', label: 'Disetujui' },
        { key: 'rejected', label: 'Ditolak' },
        { key: 'cancelled', label: 'Dibatalkan' },
    ];

    function renderChips() {
        const counts = {
            all: stats.total || 0,
            pending: stats.pending || 0,
            approved: stats.approved || 0,
            rejected: stats.rejected || 0,
            cancelled: stats.cancelled || 0,
        };
        $('statusChips').innerHTML = TABS.map((t) => `
            <button class="chip ${activeStatus === t.key ? 'active' : ''}" data-status="${t.key}" type="button">
                ${t.label}<span class="chip-count">${counts[t.key]}</span>
            </button>`).join('');
    }

    function renderSummary() {
        const items = user.role === 'admin'
            ? [
                { label: 'Menunggu Persetujuan', value: stats.pending || 0, tone: 'amber', icon: 'clock' },
                { label: 'Disetujui', value: stats.approved || 0, tone: 'green', icon: 'checkCircle' },
                { label: 'Ditolak', value: stats.rejected || 0, tone: 'red', icon: 'xCircle' },
                { label: 'Booking Hari Ini', value: stats.today || 0, tone: '', icon: 'calendar' },
            ]
            : [
                { label: 'Total Pengajuan', value: stats.total || 0, tone: '', icon: 'clipboard' },
                { label: 'Menunggu', value: stats.pending || 0, tone: 'amber', icon: 'clock' },
                { label: 'Disetujui', value: stats.approved || 0, tone: 'green', icon: 'checkCircle' },
                { label: 'Ditolak', value: stats.rejected || 0, tone: 'red', icon: 'xCircle' },
            ];

        $('summaryStrip').innerHTML = items.map((s) => `
            <div class="stat-card" data-tone="${s.tone}">
                <div class="stat-icon">${UI.icon(s.icon)}</div>
                <div class="stat-label">${s.label}</div>
                <div class="stat-value" data-count="${s.value}">0</div>
            </div>`).join('');

        $('summaryStrip').querySelectorAll('[data-count]').forEach((el, i) => {
            setTimeout(() => UI.countUp(el, Number(el.dataset.count)), i * 70);
        });
    }

    function bookingCard(b) {
        const isAdmin = user.role === 'admin';
        const canApprove = isAdmin && b.status === 'pending';
        const canCancel = (b.status === 'pending' || b.status === 'approved')
            && (isAdmin || Number(b.user_id) === Number(user.id));

        return `
            <article class="booking-card" data-id="${b.id}">
                <div class="booking-card-head">
                    ${UI.avatar(b.room_name, { size: 'sm', tone: b.status === 'approved' ? 'green' : b.status === 'pending' ? 'amber' : 'red' })}
                    <div style="flex:1;min-width:0">
                        <div class="booking-room">${UI.escapeHtml(b.room_name)}</div>
                        <div class="booking-purpose">${UI.escapeHtml(b.purpose)}</div>
                    </div>
                    ${UI.statusBadge(b.status)}
                </div>

                <div class="booking-facts">
                    <div>
                        <div class="fact-label">Tanggal</div>
                        <div class="fact-value">${UI.formatDate(b.booking_date)}</div>
                    </div>
                    <div>
                        <div class="fact-label">Waktu</div>
                        <div class="fact-value">${b.time_range}</div>
                    </div>
                    <div>
                        <div class="fact-label">Pemohon</div>
                        <div class="fact-value">${UI.escapeHtml(b.user_name)}</div>
                    </div>
                    <div>
                        <div class="fact-label">Peserta</div>
                        <div class="fact-value">${b.participants} orang</div>
                    </div>
                </div>

                ${b.status === 'rejected' && b.rejection_reason ? `
                    <div style="font-size:11.5px;color:var(--red);background:var(--red-soft);padding:9px 11px;border-radius:9px;line-height:1.5">
                        <b>Alasan ditolak:</b> ${UI.escapeHtml(b.rejection_reason)}
                    </div>` : ''}

                <div class="booking-actions">
                    <button class="btn btn-ghost btn-sm" data-act="detail" type="button">Lihat detail</button>
                    ${canApprove ? `
                        <button class="btn btn-danger-soft btn-sm" data-act="reject" type="button">Tolak</button>
                        <button class="btn btn-success btn-sm" data-act="approve" type="button">Setujui</button>` : ''}
                    ${!canApprove && canCancel ? `
                        <button class="btn btn-danger-soft btn-sm" data-act="cancel" type="button">Batalkan</button>` : ''}
                </div>
            </article>`;
    }

    function render() {
        const holder = $('bookingList');
        const term = searchTerm.toLowerCase();
        const list = bookings.filter((b) => {
            const matchStatus = activeStatus === 'all' || b.status === activeStatus;
            const matchTerm = !term
                || b.room_name.toLowerCase().includes(term)
                || b.user_name.toLowerCase().includes(term)
                || b.purpose.toLowerCase().includes(term);
            return matchStatus && matchTerm;
        });

        if (!list.length) {
            holder.innerHTML = `<div style="grid-column:1/-1">${UI.emptyState({
                iconName: 'calendar',
                title: activeStatus === 'pending' ? 'Tidak ada pengajuan menunggu' : 'Belum ada booking',
                text: user.role === 'admin'
                    ? 'Pengajuan baru dari guru akan muncul di sini untuk ditinjau.'
                    : 'Ajukan peminjaman ruangan dan pantau statusnya di halaman ini.',
                action: user.role === 'teacher' || user.role === 'admin'
                    ? `<a class="btn btn-primary btn-sm" href="booking.html">Buat pengajuan</a>` : '',
            })}</div>`;
            return;
        }

        holder.innerHTML = list.map(bookingCard).join('');
        UI.attachRipple(holder);
    }

    async function load(silent = false) {
        if (!silent) {
            $('bookingList').innerHTML = Array.from({ length: 2 }).map(() => `
                <div class="card"><div class="skeleton sk-title" style="margin-bottom:12px"></div>
                <div class="skeleton sk-line" style="margin-bottom:8px"></div>
                <div class="skeleton sk-line" style="width:60%"></div></div>`).join('');
        }

        try {
            const res = await API.bookings.list({
                status: 'all',
                search: searchTerm,
            });
            bookings = res.data.bookings || [];
            stats = res.data.stats || {};
            renderChips();
            renderSummary();
            render();
            Layout.refreshBadge(stats.pending || 0);
        } catch (err) {
            $('bookingList').innerHTML = `<div style="grid-column:1/-1">${UI.emptyState({
                iconName: 'alert', title: 'Gagal memuat booking', text: err.message,
                action: `<button class="btn btn-primary btn-sm" onclick="location.reload()">Coba lagi</button>`,
            })}</div>`;
            UI.notify.error(err.message);
        }
    }

    /* ----------------------------- Actions ----------------------------- */
    async function approve(b) {
        const ok = await UI.confirmDialog({
            title: 'Setujui peminjaman?',
            message: `Setujui penggunaan ${b.room_name} pada ${UI.formatDate(b.booking_date)} pukul ${b.time_range}? Sistem akan memeriksa bentrok jadwal secara otomatis.`,
            confirmText: 'Ya, setujui',
            iconName: 'checkCircle',
        });
        if (!ok) return;

        try {
            const res = await API.bookings.approve(b.id);
            UI.notify.success(res.message);
            await load(true);
        } catch (err) {
            UI.notify.error(err.message);
        }
    }

    function reject(b) {
        UI.modal({
            title: 'Tolak pengajuan',
            subtitle: `${b.room_name} • ${UI.formatDate(b.booking_date)} • ${b.time_range}`,
            size: 'sm',
            body: `
                <form id="rejectForm">
                    <div class="field" style="margin-bottom:6px">
                        <label class="label" for="rejectReason">Alasan penolakan <span class="req">*</span></label>
                        <textarea class="textarea" id="rejectReason" name="reason"
                            placeholder="Contoh: ruangan sedang digunakan untuk ujian sekolah."></textarea>
                        <div class="hint">Alasan akan ditampilkan kepada pemohon.</div>
                        <div class="field-error"></div>
                    </div>
                </form>`,
            footer: `
                <button class="btn btn-ghost" type="button" data-close>Batal</button>
                <button class="btn btn-danger" type="button" id="confirmReject">Tolak Pengajuan</button>`,
            onMount: (backdrop, close) => {
                const form = backdrop.querySelector('#rejectForm');
                backdrop.querySelector('[data-close]').addEventListener('click', () => close());
                const btn = backdrop.querySelector('#confirmReject');
                btn.addEventListener('click', async () => {
                    UI.clearErrors(form);
                    const reason = backdrop.querySelector('#rejectReason').value.trim();
                    if (reason.length < 5) {
                        UI.fieldError(form, 'reason', 'Alasan minimal 5 karakter.');
                        return;
                    }
                    UI.setLoading(btn, true);
                    try {
                        const res = await API.bookings.reject(b.id, reason);
                        UI.notify.success(res.message);
                        close();
                        await load(true);
                    } catch (err) {
                        UI.setLoading(btn, false);
                        UI.notify.error(err.message);
                    }
                });
            },
        });
    }

    async function cancel(b) {
        const ok = await UI.confirmDialog({
            title: 'Batalkan booking?',
            message: `Booking ${b.room_name} pada ${UI.formatDate(b.booking_date)} (${b.time_range}) akan dibatalkan dan slot waktu kembali tersedia.`,
            confirmText: 'Ya, batalkan',
            danger: true,
            iconName: 'xCircle',
        });
        if (!ok) return;

        try {
            const res = await API.bookings.cancel(b.id);
            UI.notify.success(res.message);
            await load(true);
        } catch (err) {
            UI.notify.error(err.message);
        }
    }

    function openDetail(b) {
        const isAdmin = user.role === 'admin';
        UI.modal({
            title: b.room_name,
            subtitle: `${b.room_code} • ${UI.formatDateLong(b.booking_date)}`,
            body: `
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
                    ${UI.statusBadge(b.status)}
                    <span class="badge badge-accent no-dot">${b.time_range}</span>
                    <span class="badge no-dot" style="background:var(--bg-soft);color:var(--text-soft)">${b.participants} peserta</span>
                </div>

                <div style="background:var(--surface-alt);border-radius:12px;padding:13px;margin-bottom:16px">
                    <div class="fact-label">Tujuan peminjaman</div>
                    <div style="font-size:13px;font-weight:600;margin-top:3px;line-height:1.5">${UI.escapeHtml(b.purpose)}</div>
                    ${b.notes ? `<div class="fact-label" style="margin-top:10px">Catatan tambahan</div>
                        <div style="font-size:12.5px;margin-top:3px;line-height:1.55;color:var(--text-soft)">${UI.escapeHtml(b.notes)}</div>` : ''}
                </div>

                <div class="detail-list">
                    <div class="detail-row"><span class="k">Pemohon</span><span class="v">${UI.escapeHtml(b.user_name)}</span></div>
                    <div class="detail-row"><span class="k">NIP / NIS</span><span class="v">${UI.escapeHtml(b.user_identifier || '-')}</span></div>
                    <div class="detail-row"><span class="k">Kelas / unit</span><span class="v">${UI.escapeHtml(b.user_class || '-')}</span></div>
                    <div class="detail-row"><span class="k">Ruangan</span><span class="v">${UI.escapeHtml(b.room_name)} (${UI.escapeHtml(b.room_code)})</span></div>
                    <div class="detail-row"><span class="k">Lokasi</span><span class="v">${UI.escapeHtml(b.building)} • ${UI.escapeHtml(b.floor)}</span></div>
                    <div class="detail-row"><span class="k">Tanggal</span><span class="v">${UI.formatDateLong(b.booking_date)}</span></div>
                    <div class="detail-row"><span class="k">Waktu</span><span class="v">${b.time_range} WIB</span></div>
                    <div class="detail-row"><span class="k">Diajukan pada</span><span class="v">${UI.formatDateTime(b.created_at)}</span></div>
                    ${b.reviewed_at ? `<div class="detail-row"><span class="k">Ditinjau oleh</span><span class="v">${UI.escapeHtml(b.reviewer_name || '-')}</span></div>` : ''}
                    ${b.rejection_reason ? `<div class="detail-row"><span class="k">Alasan ditolak</span><span class="v" style="color:var(--red)">${UI.escapeHtml(b.rejection_reason)}</span></div>` : ''}
                </div>

                <div class="fact-label" style="margin:16px 0 8px">Riwayat pengajuan</div>
                <div id="bookingLogs"><div class="hint">Memuat riwayat…</div></div>`,
            footer: `
                <button class="btn btn-ghost" type="button" data-close>Tutup</button>
                ${isAdmin && b.status === 'pending'
                    ? `<button class="btn btn-danger-soft" type="button" data-reject>Tolak</button>
                       <button class="btn btn-success" type="button" data-approve>Setujui</button>` : ''}`,
            onMount: async (backdrop, close) => {
                backdrop.querySelector('[data-close]').addEventListener('click', () => close());
                backdrop.querySelector('[data-approve]')?.addEventListener('click', () => { close(); approve(b); });
                backdrop.querySelector('[data-reject]')?.addEventListener('click', () => { close(); reject(b); });

                const holder = backdrop.querySelector('#bookingLogs');
                try {
                    const res = await API.bookings.detail(b.id);
                    const logs = res.data.logs || [];
                    holder.innerHTML = logs.length
                        ? `<div class="timeline">${logs.map((l) => `
                            <div class="timeline-item">
                                <span class="timeline-dot"></span>
                                <div>
                                    <div class="timeline-title">${UI.escapeHtml(l.label)}
                                        <span class="muted">• ${UI.escapeHtml(l.actor_name)}</span></div>
                                    <div class="timeline-meta">${UI.formatDateTime(l.created_at)}${l.note ? ' — ' + UI.escapeHtml(l.note) : ''}</div>
                                </div>
                            </div>`).join('')}</div>`
                        : `<div class="hint">Belum ada riwayat.</div>`;
                } catch {
                    holder.innerHTML = `<div class="hint">Riwayat tidak dapat dimuat.</div>`;
                }
            },
        });
    }

    /* ----------------------------- Boot ----------------------------- */
    async function boot() {
        user = await Layout.init({
            page: 'bookings',
            title: 'Booking',
            roles: ['admin', 'teacher'],
        });
        if (!user) return;

        if (user.role === 'admin') {
            $('pageTitle').textContent = 'Persetujuan Booking';
            $('pageSub').textContent = 'Tinjau pengajuan peminjaman dari guru dan wali kelas.';
            $('newBookingBtn').textContent = 'Buat Booking';
        } else {
            $('pageTitle').textContent = 'Booking Saya';
            $('pageSub').textContent = 'Pantau status pengajuan peminjaman ruangan Anda.';
        }

        $('statusChips').addEventListener('click', (e) => {
            const chip = e.target.closest('[data-status]');
            if (!chip) return;
            activeStatus = chip.dataset.status;
            renderChips();
            render();
        });

        $('searchInput').addEventListener('input', UI.debounce((e) => {
            searchTerm = e.target.value.trim();
            render();
        }, 220));

        $('bookingList').addEventListener('click', (e) => {
            const card = e.target.closest('.booking-card');
            if (!card) return;
            const b = bookings.find((x) => x.id === Number(card.dataset.id));
            if (!b) return;

            const act = e.target.closest('[data-act]')?.dataset.act;
            if (act === 'approve') return approve(b);
            if (act === 'reject') return reject(b);
            if (act === 'cancel') return cancel(b);
            return openDetail(b);
        });

        await load();
        window.addEventListener('rooma:refresh', () => load(true));
    }

    document.addEventListener('DOMContentLoaded', boot);
})();
