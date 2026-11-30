/* ==========================================================================
   ROOMA — Halaman Beranda (dashboard)
   ========================================================================== */

(function () {
    const $ = (id) => document.getElementById(id);
    let data = null;
    let user = null;

    const QUICK = {
        admin: [
            { icon: 'grid', label: 'Ruangan', href: 'rooms.html', desc: 'Kelola data ruangan' },
            { icon: 'calendar', label: 'Persetujuan', href: 'bookings.html', desc: 'Tinjau pengajuan' },
            { icon: 'users', label: 'Pengguna', href: 'users.html', desc: 'Kelola akun' },
            { icon: 'graduation', label: 'Akademik', href: 'academic-progress.html', desc: 'Rekap nilai' },
        ],
        teacher: [
            { icon: 'plus', label: 'Ajukan Booking', href: 'booking.html', desc: 'Pinjam ruangan' },
            { icon: 'grid', label: 'Ruangan', href: 'rooms.html', desc: 'Cek ketersediaan' },
            { icon: 'calendar', label: 'Booking Saya', href: 'bookings.html', desc: 'Status pengajuan' },
            { icon: 'graduation', label: 'Akademik', href: 'academic-progress.html', desc: 'Input nilai' },
        ],
        student: [
            { icon: 'graduation', label: 'Progres Saya', href: 'academic-progress.html', desc: 'Lihat nilai' },
            { icon: 'grid', label: 'Ruangan', href: 'rooms.html', desc: 'Ketersediaan kelas' },
            { icon: 'user', label: 'Profil', href: 'profile.html', desc: 'Pengaturan akun' },
        ],
    };

    function greetingText() {
        const hour = new Date().getHours();
        if (hour < 11) return 'Selamat pagi';
        if (hour < 15) return 'Selamat siang';
        if (hour < 18) return 'Selamat sore';
        return 'Selamat malam';
    }

    function statCard({ tone = '', iconName, label, value, foot = '', href = null }) {
        const inner = `
            <div class="stat-icon">${UI.icon(iconName)}</div>
            <div class="stat-label">${UI.escapeHtml(label)}</div>
            <div class="stat-value" data-count="${value}">0</div>
            ${foot ? `<div class="stat-foot">${foot}</div>` : ''}`;
        return href
            ? `<a class="stat-card" data-tone="${tone}" href="${href}" style="color:inherit">${inner}</a>`
            : `<div class="stat-card" data-tone="${tone}">${inner}</div>`;
    }

    function renderHeadActions(role) {
        const holder = $('headActions');
        if (role === 'admin') {
            holder.innerHTML = `
                <a class="btn btn-ghost" href="bookings.html">
                    ${UI.icon('clipboard')} Tinjau Booking
                </a>
                <a class="btn btn-primary" href="booking.html">
                    ${UI.icon('plus')} Buat Booking
                </a>`;
        } else if (role === 'teacher') {
            holder.innerHTML = `
                <a class="btn btn-ghost" href="bookings.html">${UI.icon('calendar')} Booking Saya</a>
                <a class="btn btn-primary" href="booking.html">${UI.icon('plus')} Ajukan Booking</a>`;
        } else {
            holder.innerHTML = `<a class="btn btn-primary" href="academic-progress.html">
                ${UI.icon('graduation')} Lihat Progres Saya</a>`;
        }
    }

    function renderStats() {
        const holder = $('statsGrid');
        const { rooms, bookings, users, academic_mine: mine } = data;

        if (user.role === 'admin') {
            holder.innerHTML = [
                statCard({
                    iconName: 'grid', label: 'Total Ruangan', value: rooms.total,
                    foot: `${rooms.total_capacity} kapasitas total`, href: 'rooms.html',
                }),
                statCard({
                    tone: 'green', iconName: 'checkCircle', label: 'Ruangan Tersedia',
                    value: rooms.available - rooms.occupied,
                    foot: `${rooms.available} aktif • ${rooms.maintenance} perbaikan`, href: 'rooms.html',
                }),
                statCard({
                    tone: 'violet', iconName: 'calendar', label: 'Total Booking',
                    value: bookings.total, foot: `${rooms.occupied} ruangan dipakai hari ini`, href: 'bookings.html',
                }),
                statCard({
                    tone: 'amber', iconName: 'clock', label: 'Menunggu',
                    value: bookings.pending, foot: `${bookings.approved} disetujui`, href: 'bookings.html',
                }),
            ].join('');
        } else if (user.role === 'teacher') {
            holder.innerHTML = [
                statCard({
                    iconName: 'calendar', label: 'Booking Saya', value: bookings.total,
                    foot: `${bookings.approved} disetujui`, href: 'bookings.html',
                }),
                statCard({
                    tone: 'amber', iconName: 'clock', label: 'Menunggu', value: bookings.pending,
                    foot: 'Menunggu persetujuan admin', href: 'bookings.html',
                }),
                statCard({
                    tone: 'green', iconName: 'checkCircle', label: 'Disetujui', value: bookings.approved,
                    foot: `${bookings.rejected} ditolak`, href: 'bookings.html',
                }),
                statCard({
                    tone: 'violet', iconName: 'grid', label: 'Ruangan Aktif', value: rooms.available,
                    foot: `${rooms.occupied} sedang dipakai`, href: 'rooms.html',
                }),
            ].join('');
        } else {
            holder.innerHTML = [
                statCard({
                    iconName: 'award', label: 'Rata-rata Nilai',
                    value: Math.round(mine?.overall || 0),
                    foot: `Predikat ${mine?.grade || '-'}`, href: 'academic-progress.html',
                }),
                statCard({
                    tone: 'violet', iconName: 'book', label: 'Mata Pelajaran',
                    value: mine?.subject_count || 0, foot: 'Semester Ganjil', href: 'academic-progress.html',
                }),
                statCard({
                    tone: 'green', iconName: 'trending', label: 'Nilai Tertinggi',
                    value: Math.round(mine?.best_subject?.average || 0),
                    foot: UI.escapeHtml(mine?.best_subject?.name || 'Belum ada nilai'), href: 'academic-progress.html',
                }),
                statCard({
                    tone: 'amber', iconName: 'grid', label: 'Ruangan Tersedia',
                    value: rooms.available - rooms.occupied, foot: `dari ${rooms.total} ruangan`, href: 'rooms.html',
                }),
            ].join('');
        }

        holder.querySelectorAll('[data-count]').forEach((el, i) => {
            setTimeout(() => UI.countUp(el, Number(el.dataset.count)), i * 90);
        });
    }

    function renderChart() {
        const holder = $('chartHolder');
        if (user.role === 'student') {
            $('chartTitle').textContent = 'Tren Nilai per Bulan';
            $('chartBadge').textContent = 'Semester ini';
            const trend = (data.academic_mine?.trend || []).map((t) => ({ label: t.label, value: Math.round(t.average) }));
            if (!trend.length) {
                holder.innerHTML = UI.emptyState({
                    iconName: 'chart', title: 'Belum ada nilai',
                    text: 'Grafik akan tampil setelah guru memasukkan nilai.',
                });
                return;
            }
            UI.lineChart(holder, trend, { height: 190, maxValue: 100 });
            return;
        }

        $('chartTitle').textContent = 'Aktivitas Peminjaman';
        $('chartBadge').textContent = '7 hari terakhir';
        UI.barChart(holder, data.weekly.map((d) => ({ label: d.label, value: d.value })), {
            height: 176, highlightLast: true,
        });
    }

    function renderDonut() {
        const holder = $('donutHolder');
        const { rooms } = data;

        if (user.role === 'student') {
            $('donutTitle').textContent = 'Rata-rata per Mapel';
            const subjects = data.academic_mine?.subjects || [];
            if (!subjects.length) {
                holder.innerHTML = UI.emptyState({
                    iconName: 'book', title: 'Belum ada nilai', text: 'Nilai akan muncul setelah diinput guru.',
                });
                return;
            }
            holder.innerHTML = subjects.slice(0, 5).map((s) => {
                const avg = s.average === null ? 0 : Math.round(s.average);
                const tone = avg >= 85 ? 'green' : avg >= 70 ? '' : 'amber';
                return `
                    <div style="margin-bottom:13px">
                        <div class="flex items-center justify-between" style="margin-bottom:6px">
                            <span style="font-size:12.5px;font-weight:600">${UI.escapeHtml(s.name)}</span>
                            <span class="tabular" style="font-size:12.5px;font-weight:700">${avg}</span>
                        </div>
                        <div class="progress ${tone}"><span style="width:${avg}%"></span></div>
                    </div>`;
            }).join('');
            setTimeout(() => {
                holder.querySelectorAll('.progress > span').forEach((el) => {
                    const w = el.style.width;
                    el.style.width = '0';
                    requestAnimationFrame(() => { el.style.width = w; });
                });
            }, 60);
            return;
        }

        $('donutTitle').textContent = 'Status Ruangan';
        UI.donutChart(holder, [
            { label: 'Tersedia', value: Math.max(0, rooms.available - rooms.occupied), color: '#22c55e' },
            { label: 'Dipakai', value: rooms.occupied, color: '#2563eb' },
            { label: 'Perbaikan', value: rooms.maintenance, color: '#f5a623' },
            { label: 'Nonaktif', value: rooms.inactive, color: '#cbd3e6' },
        ], { centerLabel: 'Ruangan' });
    }

    function renderToday() {
        const holder = $('todayHolder');
        const list = data.today || [];

        if (user.role === 'student') {
            $('listTitle').textContent = 'Riwayat Nilai Terakhir';
            const scores = (data.academic_mine?.subjects || []).slice(0, 4);
            if (!scores.length) {
                holder.innerHTML = UI.emptyState({ iconName: 'book', title: 'Belum ada nilai', text: 'Nilai tugas dan ujian akan tampil di sini.' });
                return;
            }
            holder.innerHTML = `<div class="list">${scores.map((s) => `
                <div class="list-item">
                    <div class="avatar" data-tone="${s.average >= 85 ? 'green' : s.average >= 70 ? '' : 'amber'}">
                        ${UI.escapeHtml(s.grade || '-')}
                    </div>
                    <div class="list-main">
                        <div class="list-title">${UI.escapeHtml(s.name)}</div>
                        <div class="list-meta">
                            <span>${s.total_scores} penilaian</span>
                            <span>${UI.escapeHtml(s.teacher_name || 'Guru')}</span>
                        </div>
                    </div>
                    <div class="list-aside">
                        <span class="tabular fw-700">${s.average === null ? '-' : Math.round(s.average)}</span>
                    </div>
                </div>`).join('')}</div>`;
            return;
        }

        $('listTitle').textContent = 'Jadwal Hari Ini';
        if (!list.length) {
            holder.innerHTML = UI.emptyState({
                iconName: 'calendar', title: 'Tidak ada jadwal hari ini',
                text: 'Semua ruangan bebas dipakai. Anda bisa mengajukan peminjaman baru.',
            });
            return;
        }

        holder.innerHTML = `<div class="list">${list.slice(0, 5).map((b) => `
            <div class="list-item">
                ${UI.avatar(b.room_name, { size: 'sm', tone: b.status === 'approved' ? 'green' : 'amber' })}
                <div class="list-main">
                    <div class="list-title">${UI.escapeHtml(b.room_name)}</div>
                    <div class="list-meta">
                        <span>${b.time_range}</span>
                        <span>${UI.escapeHtml(b.user_name)}</span>
                    </div>
                </div>
                <div class="list-aside">${UI.statusBadge(b.status)}</div>
            </div>`).join('')}</div>`;
    }

    function renderActivity() {
        const holder = $('activityHolder');
        const items = data.recent_activity || [];

        if (!items.length) {
            holder.innerHTML = UI.emptyState({ iconName: 'clipboard', title: 'Belum ada aktivitas' });
            return;
        }

        const ACTION_ICON = {
            approve: 'checkCircle', reject: 'xCircle', booking: 'calendar', cancel: 'xCircle',
            login: 'user', logout: 'logout', room: 'grid', user: 'users', score: 'book',
            register: 'user', profile: 'user', password: 'lock',
        };

        holder.innerHTML = `<div class="list">${items.slice(0, 5).map((a) => `
            <div class="list-item">
                <div class="avatar avatar-sm" data-tone="${a.action === 'reject' || a.action === 'cancel' ? 'red' : a.action === 'approve' ? 'green' : ''}">
                    ${UI.icon(ACTION_ICON[a.action] || 'info')}
                </div>
                <div class="list-main">
                    <div class="list-title" style="font-weight:600;font-size:12.5px">${UI.escapeHtml(a.description)}</div>
                    <div class="list-meta"><span>${UI.escapeHtml(a.user_name)}</span><span>${UI.timeAgo(a.created_at)}</span></div>
                </div>
            </div>`).join('')}</div>`;
    }

    function renderQuick() {
        const items = QUICK[user.role] || QUICK.student;
        $('quickSection').innerHTML = `
            <div class="section-head" style="margin-top:0"><h2>Aksi Cepat</h2></div>
            <div class="grid grid-4">
                ${items.map((q) => `
                    <a class="card card-hover" href="${q.href}"
                       style="display:flex;align-items:center;gap:12px;color:inherit;padding:16px">
                        <div class="stat-icon" style="margin:0">${UI.icon(q.icon)}</div>
                        <div style="min-width:0">
                            <div style="font-size:13px;font-weight:700">${q.label}</div>
                            <div style="font-size:11px;color:var(--muted)">${q.desc}</div>
                        </div>
                    </a>`).join('')}
            </div>`;
    }

    function openActivityModal() {
        UI.modal({
            title: 'Log Aktivitas Sistem',
            subtitle: 'Riwayat tindakan pengguna pada aplikasi',
            size: 'lg',
            body: `<div id="logHolder">${UI.skeletonRows(5)}</div>`,
            footer: `<button class="btn btn-ghost" data-close type="button">Tutup</button>`,
            onMount: async (backdrop, close) => {
                backdrop.querySelector('[data-close]').addEventListener('click', () => close());
                const holder = backdrop.querySelector('#logHolder');
                try {
                    const res = await API.activities({});
                    const logs = res.data.activities || [];
                    if (!logs.length) {
                        holder.innerHTML = UI.emptyState({ iconName: 'clipboard', title: 'Belum ada log' });
                        return;
                    }
                    holder.innerHTML = `<div class="list">${logs.map((a) => `
                        <div class="list-item">
                            <div class="avatar avatar-sm" data-tone="${a.action === 'reject' || a.action === 'cancel' ? 'red' : a.action === 'approve' ? 'green' : ''}">
                                ${UI.icon('info')}
                            </div>
                            <div class="list-main">
                                <div class="list-title" style="font-size:12.5px;font-weight:600">${UI.escapeHtml(a.description)}</div>
                                <div class="list-meta">
                                    <span>${UI.escapeHtml(a.user_name)}</span>
                                    <span>${UI.formatDateTime(a.created_at)}</span>
                                    <span>${UI.escapeHtml(a.ip_address || '-')}</span>
                                </div>
                            </div>
                        </div>`).join('')}</div>`;
                } catch (err) {
                    holder.innerHTML = UI.emptyState({ iconName: 'alert', title: 'Gagal memuat log', text: err.message });
                }
            },
        });
    }

    async function load() {
        const res = await API.dashboard();
        data = res.data;
        renderStats();
        renderChart();
        renderDonut();
        renderToday();
        renderActivity();
        renderQuick();
        Layout.refreshBadge(data.bookings?.pending || 0);
    }

    async function boot() {
        user = await Layout.init({
            page: 'dashboard',
            title: 'Beranda',
            roles: ['admin', 'teacher', 'student'],
        });
        if (!user) return;

        $('greeting').textContent = `Halo, ${user.name.split(' ')[0]} 👋`;
        $('greetingSub').textContent = user.role === 'admin'
            ? 'Selamat datang di ROOMA'
            : user.role === 'teacher'
                ? `Selamat datang di ROOMA${user.class_name ? ' • wali kelas ' + user.class_name : ''}`
                : `Selamat datang di ROOMA${user.class_name ? ' • kelas ' + user.class_name : ''}`;

        renderHeadActions(user.role);

        try {
            await load();
        } catch (err) {
            UI.notify.error(err.message);
            $('statsGrid').innerHTML = UI.emptyState({
                iconName: 'alert', title: 'Gagal memuat data', text: err.message,
                action: `<button class="btn btn-primary btn-sm" onclick="location.reload()">Coba lagi</button>`,
            });
        }

        if (user.role === 'admin') {
            $('viewAllActivity').addEventListener('click', openActivityModal);
        } else {
            $('viewAllActivity').classList.add('hidden');
        }

        window.addEventListener('rooma:refresh', async () => {
            try {
                await load();
                UI.notify.success('Data dashboard diperbarui.');
            } catch (err) {
                UI.notify.error(err.message);
            }
        });
    }

    document.addEventListener('DOMContentLoaded', boot);
})();
