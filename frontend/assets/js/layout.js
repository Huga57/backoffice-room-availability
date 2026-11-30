/* ==========================================================================
   ROOMA — Layout & navigasi (sidebar desktop, bottom nav mobile)
   ========================================================================== */

const Layout = (() => {
    const NAV = {
        admin: [
            { page: 'dashboard', href: 'dashboard.html', label: 'Beranda', icon: 'home' },
            { page: 'rooms', href: 'rooms.html', label: 'Ruangan', icon: 'grid' },
            { page: 'bookings', href: 'bookings.html', label: 'Booking', icon: 'calendar', badge: 'pending' },
            { page: 'academic', href: 'academic-progress.html', label: 'Progres Akademik', icon: 'graduation' },
            { page: 'users', href: 'users.html', label: 'Pengguna', icon: 'users' },
            { page: 'profile', href: 'profile.html', label: 'Profil', icon: 'user' },
        ],
        teacher: [
            { page: 'dashboard', href: 'dashboard.html', label: 'Beranda', icon: 'home' },
            { page: 'rooms', href: 'rooms.html', label: 'Ruangan', icon: 'grid' },
            { page: 'booking', href: 'booking.html', label: 'Ajukan Booking', icon: 'plus' },
            { page: 'bookings', href: 'bookings.html', label: 'Booking Saya', icon: 'calendar', badge: 'pending' },
            { page: 'academic', href: 'academic-progress.html', label: 'Progres Akademik', icon: 'graduation' },
            { page: 'profile', href: 'profile.html', label: 'Profil', icon: 'user' },
        ],
        student: [
            { page: 'dashboard', href: 'dashboard.html', label: 'Beranda', icon: 'home' },
            { page: 'rooms', href: 'rooms.html', label: 'Ruangan', icon: 'grid' },
            { page: 'academic', href: 'academic-progress.html', label: 'Progres Akademik', icon: 'graduation' },
            { page: 'profile', href: 'profile.html', label: 'Profil', icon: 'user' },
        ],
    };

    const BOTTOM = {
        admin: ['dashboard', 'rooms', 'bookings', 'users', 'profile'],
        teacher: ['dashboard', 'rooms', 'bookings', 'academic', 'profile'],
        student: ['dashboard', 'rooms', 'academic', 'profile'],
    };

    let user = null;
    let pendingCount = 0;
    let unreadCount = 0;

    function brandMark() {
        return UI.logo();
    }

    function renderSidebar(role, activePage) {
        const items = NAV[role] || NAV.student;
        const el = document.getElementById('sidebar');
        if (!el) return;

        el.innerHTML = `
            <div class="brand">
                <div class="brand-mark">${brandMark()}</div>
                <div>
                    <div class="brand-name">ROOMA</div>
                    <div class="brand-sub">Room Availability</div>
                </div>
            </div>
            <div class="nav-section-label">Menu Utama</div>
            <nav class="nav" aria-label="Navigasi utama">
                ${items.map((item) => `
                    <a class="nav-link ${item.page === activePage ? 'active' : ''}" href="${item.href}">
                        ${UI.icon(item.icon)}
                        <span>${item.label}</span>
                        ${item.badge === 'pending' && pendingCount > 0
                            ? `<span class="nav-badge" data-badge="pending">${pendingCount}</span>` : ''}
                    </a>`).join('')}
            </nav>
            <div class="sidebar-foot">
                <a class="user-card" href="profile.html">
                    ${UI.avatar(user?.name || 'User', { size: 'sm' })}
                    <div class="user-card-meta">
                        <div class="user-card-name">${UI.escapeHtml(user?.name || '')}</div>
                        <div class="user-card-role">${UI.roleLabel(user?.role)}${user?.class_name ? ' • ' + UI.escapeHtml(user.class_name) : ''}</div>
                    </div>
                    ${UI.icon('chevronRight')}
                </a>
            </div>`;
    }

    function renderTopbar(title, subtitle) {
        const el = document.getElementById('topbar');
        if (!el) return;
        el.innerHTML = `
            <button class="icon-btn menu-toggle" id="menuToggle" type="button" aria-label="Buka menu">
                ${UI.icon('menu')}
            </button>
            <div>
                <div class="topbar-title">${UI.escapeHtml(title)}</div>
                ${subtitle ? `<div class="topbar-sub">${UI.escapeHtml(subtitle)}</div>` : ''}
            </div>
            <div class="topbar-actions">
                <button class="icon-btn" id="refreshBtn" type="button" aria-label="Muat ulang data" title="Muat ulang">
                    ${UI.icon('refresh')}
                </button>
                <button class="icon-btn" id="notifBtn" type="button" aria-label="Notifikasi" title="Notifikasi">
                    ${UI.icon('bell')}
                    ${unreadCount > 0 ? '<span class="dot"></span>' : ''}
                </button>
                <a class="avatar" href="profile.html" aria-label="Profil saya"
                   data-tone="${UI.toneFor(user?.name || '')}">${UI.escapeHtml(UI.initials(user?.name || ''))}</a>
            </div>`;
    }

    function renderBottomNav(role, activePage) {
        const el = document.getElementById('bottomNav');
        if (!el) return;
        const pages = BOTTOM[role] || BOTTOM.student;
        const all = NAV[role] || NAV.student;
        const items = pages.map((p) => all.find((i) => i.page === p)).filter(Boolean);

        el.style.setProperty('--nav-count', items.length);
        el.innerHTML = items.map((item) => `
            <a class="bottom-link ${item.page === activePage ? 'active' : ''}" href="${item.href}">
                ${UI.icon(item.icon)}
                <span>${item.page === 'academic' ? 'Akademik' : item.label.split(' ')[0]}</span>
            </a>`).join('');
    }

    function bindShell() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        const toggle = document.getElementById('menuToggle');

        const closeDrawer = () => {
            sidebar?.classList.remove('open');
            overlay?.classList.remove('show');
            document.body.style.overflow = '';
        };

        toggle?.addEventListener('click', () => {
            const open = !sidebar.classList.contains('open');
            sidebar.classList.toggle('open', open);
            overlay?.classList.toggle('show', open);
            document.body.style.overflow = open ? 'hidden' : '';
        });

        overlay?.addEventListener('click', closeDrawer);
        sidebar?.querySelectorAll('.nav-link').forEach((link) => link.addEventListener('click', closeDrawer));

        document.getElementById('refreshBtn')?.addEventListener('click', () => {
            const btn = document.getElementById('refreshBtn');
            btn.style.transition = 'transform .6s ease';
            btn.style.transform = 'rotate(360deg)';
            setTimeout(() => { btn.style.transition = 'none'; btn.style.transform = 'none'; }, 620);
            window.dispatchEvent(new CustomEvent('rooma:refresh'));
        });

        document.getElementById('notifBtn')?.addEventListener('click', openNotifications);
    }

    /** Perbarui titik merah pada tombol lonceng. */
    function updateDot() {
        const btn = document.getElementById('notifBtn');
        if (!btn) return;
        let dot = btn.querySelector('.dot');
        if (unreadCount > 0) {
            if (!dot) {
                dot = document.createElement('span');
                dot.className = 'dot';
                btn.appendChild(dot);
            }
            dot.classList.remove('hidden');
        } else if (dot) {
            dot.classList.add('hidden');
        }
    }

    async function openNotifications() {
        const body = `<div id="notifBody">${UI.skeletonRows(3)}</div>`;
        UI.modal({
            title: 'Notifikasi',
            subtitle: 'Pemberitahuan peminjaman ruangan',
            size: 'sm',
            body,
            footer: `<button class="btn btn-ghost" data-close type="button">Tutup</button>
                     <button class="btn btn-primary" id="markAllRead" type="button">Tandai dibaca</button>`,
            onMount: async (backdrop, close) => {
                backdrop.querySelector('[data-close]')?.addEventListener('click', () => close());
                const holder = backdrop.querySelector('#notifBody');
                const markBtn = backdrop.querySelector('#markAllRead');

                const render = (items) => {
                    if (!items.length) {
                        holder.innerHTML = UI.emptyState({
                            iconName: 'bell',
                            title: 'Belum ada notifikasi',
                            text: 'Pemberitahuan pengajuan dan persetujuan akan muncul di sini.',
                        });
                        return;
                    }
                    holder.innerHTML = `<div class="list">${items.map((n) => `
                        <div class="list-item notif-item ${n.is_read ? '' : 'is-unread'}">
                            <span class="notif-mark" aria-hidden="true"></span>
                            <div class="list-main">
                                <div class="list-title">${UI.escapeHtml(n.title)}</div>
                                <div class="list-meta"><span>${UI.escapeHtml(n.message)}</span></div>
                                <div class="list-meta"><span class="muted">${UI.escapeHtml(n.time_ago)}</span></div>
                            </div>
                        </div>`).join('')}</div>`;
                };

                const reload = async () => {
                    const res = await API.notifications.list({ limit: 20 });
                    unreadCount = res.data.unread ?? 0;
                    updateDot();
                    render(res.data.notifications || []);
                };

                try {
                    await reload();
                } catch (err) {
                    holder.innerHTML = UI.emptyState({ iconName: 'alert', title: 'Gagal memuat', text: err.message });
                    return;
                }

                markBtn?.addEventListener('click', async () => {
                    UI.setLoading(markBtn, true);
                    try {
                        await API.notifications.readAll();
                        await reload();
                        UI.notify.success('Semua notifikasi ditandai sudah dibaca.');
                    } catch (err) {
                        UI.notify.error(err.message);
                    } finally {
                        UI.setLoading(markBtn, false);
                    }
                });
            },
        });
    }

    async function loadPendingBadge(role) {
        if (role !== 'student') {
            try {
                const res = await API.bookings.list({ status: 'pending', limit: 1 });
                pendingCount = res.data.stats?.pending ?? (res.data.bookings?.length || 0);
            } catch {
                pendingCount = 0;
            }
        }

        try {
            const res = await API.notifications.unread();
            unreadCount = res.data.unread ?? 0;
        } catch {
            unreadCount = 0;
        }
    }

    /**
     * Inisialisasi halaman. Mengembalikan objek user atau melempar redirect.
     */
    async function init({ page, title, subtitle = '', roles = null }) {
        UI.attachRipple();
        document.body.classList.add('is-ready');

        let me;
        try {
            me = await API.auth.me();
        } catch (err) {
            if (err.status === 401) {
                const next = encodeURIComponent(location.pathname.split('/').pop() + location.search);
                location.replace(`login.html?next=${next}`);
                return null;
            }
            document.getElementById('content')?.insertAdjacentHTML('afterbegin', UI.emptyState({
                iconName: 'alert',
                title: 'Tidak dapat terhubung ke server',
                text: err.message,
            }));
            return null;
        }

        user = me.data.user;
        window.APP = { user, page };

        if (roles && !roles.includes(user.role)) {
            UI.notify.warning('Anda tidak memiliki akses ke halaman tersebut.');
            setTimeout(() => location.replace('dashboard.html'), 900);
            return null;
        }

        await loadPendingBadge(user.role);
        renderSidebar(user.role, page);
        renderTopbar(title, subtitle || `Selamat datang, ${user.name.split(' ')[0]}`);
        renderBottomNav(user.role, page);
        bindShell();
        UI.reveal();

        return user;
    }

    async function logout() {
        const ok = await UI.confirmDialog({
            title: 'Keluar dari akun?',
            message: 'Anda akan keluar dari sesi ini. Perlu login kembali untuk mengakses data.',
            confirmText: 'Ya, keluar',
            danger: true,
            iconName: 'logout',
        });
        if (!ok) return;

        try {
            await API.auth.logout();
        } catch {
            /* tetap lanjut */
        }
        sessionStorage.removeItem('rooma_csrf');
        location.replace('login.html');
    }

    function refreshBadge(count) {
        pendingCount = count;
        const badge = document.querySelector('[data-badge="pending"]');
        if (badge) {
            badge.textContent = count;
            badge.classList.toggle('hidden', count <= 0);
        }
        const dot = document.querySelector('#notifBtn .dot');
        if (dot) dot.classList.toggle('hidden', unreadCount <= 0);
    }

    function getUser() { return user; }

    return { init, logout, getUser, refreshBadge, NAV, openNotifications };
})();
