/* ==========================================================================
   ROOMA — UI kit (ikon, toast, modal, chart, formatter)
   Tanpa framework. Semua komponen dibuat dengan vanilla JS + SVG.
   ========================================================================== */

const UI = (() => {
    /* ----------------------------- Icons ----------------------------- */
    const ICONS = {
        home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
        grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
        calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
        users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
        chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
        bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
        logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
        filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
        chevronRight: '<path d="m9 18 6-6-6-6"/>',
        chevronLeft: '<path d="m15 18-6-6 6-6"/>',
        chevronDown: '<path d="m6 9 6 6 6-6"/>',
        pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
        trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        x: '<path d="M18 6 6 18M6 6l12 12"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        mapPin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
        door: '<path d="M13 4h3a2 2 0 0 1 2 2v14"/><path d="M2 20h3M13 20h9"/><path d="M10 12v.01"/><path d="M13 4.56v16.88a1 1 0 0 1-1.24.97l-5.5-1.4A1 1 0 0 1 5.5 20V6.04a1 1 0 0 1 .76-.97l5.5-1.4A1 1 0 0 1 13 4.56Z"/>',
        monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
        wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
        download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
        settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.36.44.66.8.8H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
        lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
        eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
        eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a13.2 13.2 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
        alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
        checkCircle: '<path d="M21.8 10A10 10 0 1 1 17 3.34"/><path d="m9 11 3 3L22 4"/>',
        xCircle: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
        arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
        arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
        sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
        clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
        graduation: '<path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c0 1 3 3 6 3s6-2 6-3v-5"/>',
        building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M8 10h.01M8 14h.01M16 10h.01M16 14h.01"/>',
        trending: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
        refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
        menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
        award: '<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/>',
        play: '<path d="m6 3 14 9-14 9V3Z"/>',
        phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    };

    function icon(name, cls = '') {
        const body = ICONS[name] || ICONS.info;
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"
            stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${body}</svg>`;
    }

    /* Logo ROOMA — glyph pintu, diambil langsung dari file desain Figma.
       Digambar dengan currentColor agar bisa dipakai di tile biru maupun panel putih. */
    const LOGO_PATH = 'M0 36V32H4V0H24V2H32V32H36V36H28V6H24V36H0V0M8 4V4V32V32V4V4'
        + 'M16 20C16.5667 20 17.0417 19.8083 17.425 19.425C17.8083 19.0417 18 18.5667 18 18'
        + 'C18 17.4333 17.8083 16.9583 17.425 16.575C17.0417 16.1917 16.5667 16 16 16'
        + 'C15.4333 16 14.9583 16.1917 14.575 16.575C14.1917 16.9583 14 17.4333 14 18'
        + 'C14 18.5667 14.1917 19.0417 14.575 19.425C14.9583 19.8083 15.4333 20 16 20V20'
        + 'M8 32H20V4H8V32V32';

    function logo(cls = '') {
        return `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg"
            class="${cls}" aria-hidden="true"><path fill="currentColor" d="${LOGO_PATH}"/></svg>`;
    }

    /* ----------------------------- Formatter ----------------------------- */
    const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
        'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

    function parseDate(value) {
        if (!value) return null;
        if (value instanceof Date) return value;
        const clean = String(value).slice(0, 10);
        const [y, m, d] = clean.split('-').map(Number);
        if (!y || !m || !d) return null;
        return new Date(y, m - 1, d);
    }

    function formatDate(value, opts = {}) {
        const d = parseDate(value);
        if (!d) return '-';
        const { withYear = true, short = false } = opts;
        const month = short ? MONTHS_SHORT[d.getMonth()] : MONTHS[d.getMonth()];
        return `${d.getDate()} ${month}${withYear ? ' ' + d.getFullYear() : ''}`;
    }

    function formatDateLong(value) {
        const d = parseDate(value);
        if (!d) return '-';
        return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    }

    function formatDateTime(value) {
        if (!value) return '-';
        const iso = String(value).replace(' ', 'T');
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return String(value);
        const time = `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
        return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()} • ${time}`;
    }

    function timeAgo(value) {
        if (!value) return '-';
        const d = new Date(String(value).replace(' ', 'T'));
        if (Number.isNaN(d.getTime())) return '-';
        const diff = Math.floor((Date.now() - d.getTime()) / 1000);
        if (diff < 60) return 'baru saja';
        if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
        if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
        if (diff < 604800) return `${Math.floor(diff / 86400)} hari lalu`;
        return formatDate(value, { short: true });
    }

    const numberFormat = new Intl.NumberFormat('id-ID');

    function num(value, fallback = '0') {
        return value === null || value === undefined || value === ''
            ? fallback
            : numberFormat.format(Number(value));
    }

    function initials(name) {
        return String(name || '?')
            .replace(/[^\p{L}\s.]/gu, '')
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => w[0])
            .join('')
            .toUpperCase();
    }

    const TONES = ['', 'green', 'amber', 'violet', 'red'];

    function toneFor(seed) {
        let hash = 0;
        const s = String(seed || '');
        for (let i = 0; i < s.length; i += 1) hash = (hash * 31 + s.charCodeAt(i)) % 9973;
        return TONES[hash % TONES.length];
    }

    function avatar(name, opts = {}) {
        const { size = '', photo = null, tone = null } = opts;
        const cls = ['avatar', size ? `avatar-${size}` : ''].filter(Boolean).join(' ');
        const t = tone === null ? toneFor(name) : tone;
        if (photo) {
            return `<div class="${cls}" data-tone="${t}"><img src="${escapeAttr(photo)}" alt="${escapeAttr(name)}"></div>`;
        }
        return `<div class="${cls}" data-tone="${t}" aria-hidden="true">${escapeHtml(initials(name))}</div>`;
    }

    /* ----------------------------- Escaping ----------------------------- */
    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escapeAttr(value) {
        return escapeHtml(value).replace(/`/g, '&#96;');
    }

    /* ----------------------------- Badges ----------------------------- */
    const STATUS_LABEL = {
        pending: 'Menunggu',
        approved: 'Disetujui',
        rejected: 'Ditolak',
        cancelled: 'Dibatalkan',
        available: 'Tersedia',
        occupied: 'Dipakai',
        maintenance: 'Perbaikan',
        inactive: 'Nonaktif',
    };

    function statusBadge(status) {
        const label = STATUS_LABEL[status] || status;
        return `<span class="badge badge-${status}">${escapeHtml(label)}</span>`;
    }

    function roleLabel(role) {
        return { admin: 'Admin', teacher: 'Wali Kelas', student: 'Siswa' }[role] || role;
    }

    /* ----------------------------- Toast ----------------------------- */
    function toastRoot() {
        let root = document.querySelector('.toast-root');
        if (!root) {
            root = document.createElement('div');
            root.className = 'toast-root';
            root.setAttribute('role', 'status');
            root.setAttribute('aria-live', 'polite');
            document.body.appendChild(root);
        }
        return root;
    }

    const TOAST_ICON = { success: 'checkCircle', error: 'xCircle', warning: 'alert', info: 'info' };
    const TOAST_TITLE = { success: 'Berhasil', error: 'Gagal', warning: 'Perhatian', info: 'Informasi' };

    function toast(type, message, title) {
        const root = toastRoot();
        const el = document.createElement('div');
        el.className = `toast toast-${type}`;
        el.innerHTML = `
            <div class="toast-icon">${icon(TOAST_ICON[type] || 'info')}</div>
            <div class="toast-body">
                <div class="toast-title">${escapeHtml(title || TOAST_TITLE[type] || 'Info')}</div>
                <div class="toast-msg">${escapeHtml(message)}</div>
            </div>`;
        root.appendChild(el);

        const remove = () => {
            el.classList.add('is-hiding');
            setTimeout(() => el.remove(), 260);
        };
        el.addEventListener('click', remove);
        setTimeout(remove, 4200);
        return el;
    }

    const notify = {
        success: (m, t) => toast('success', m, t),
        error: (m, t) => toast('error', m, t),
        warning: (m, t) => toast('warning', m, t),
        info: (m, t) => toast('info', m, t),
    };

    /* ----------------------------- Modal ----------------------------- */
    let openModal = null;

    function modal(options = {}) {
        const {
            title = '',
            subtitle = '',
            body = '',
            footer = '',
            size = '',
            closable = true,
            onMount = null,
            onClose = null,
        } = options;

        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML = `
            <div class="modal ${size ? 'modal-' + size : ''}" role="dialog" aria-modal="true" aria-label="${escapeAttr(title)}">
                <div class="modal-head">
                    <div>
                        <div class="modal-title">${escapeHtml(title)}</div>
                        ${subtitle ? `<div class="modal-sub">${escapeHtml(subtitle)}</div>` : ''}
                    </div>
                    ${closable ? `<button class="modal-close" type="button" aria-label="Tutup">${icon('x')}</button>` : ''}
                </div>
                <div class="modal-body">${body}</div>
                ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
            </div>`;

        document.body.appendChild(backdrop);
        document.body.style.overflow = 'hidden';

        const close = (result) => {
            if (!backdrop.parentNode) return;
            backdrop.style.animation = 'fadeIn .18s ease reverse both';
            const panel = backdrop.querySelector('.modal');
            if (panel) panel.style.animation = 'scaleIn .18s ease reverse both';
            setTimeout(() => {
                backdrop.remove();
                if (!document.querySelector('.modal-backdrop')) document.body.style.overflow = '';
            }, 170);
            document.removeEventListener('keydown', onKey);
            openModal = null;
            if (onClose) onClose(result);
        };

        const onKey = (e) => {
            if (e.key === 'Escape' && closable) close(null);
        };

        backdrop.addEventListener('mousedown', (e) => {
            if (e.target === backdrop && closable) close(null);
        });
        const closeBtn = backdrop.querySelector('.modal-close');
        if (closeBtn) closeBtn.addEventListener('click', () => close(null));
        document.addEventListener('keydown', onKey);

        openModal = { backdrop, close };
        if (onMount) onMount(backdrop, close);
        const focusable = backdrop.querySelector('input, select, textarea, button.btn-primary');
        if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 120);

        return { backdrop, close, el: backdrop.querySelector('.modal') };
    }

    function confirmDialog(options = {}) {
        const {
            title = 'Konfirmasi',
            message = 'Apakah Anda yakin?',
            confirmText = 'Ya, lanjutkan',
            cancelText = 'Batal',
            danger = false,
            iconName = 'alert',
        } = options;

        return new Promise((resolve) => {
            let settled = false;
            const { backdrop, close } = modal({
                title,
                size: 'sm',
                body: `
                    <div class="flex gap-12 items-center" style="align-items:flex-start">
                        <div class="setting-icon" style="width:42px;height:42px;border-radius:12px;background:${danger ? 'var(--red-soft)' : 'var(--accent-soft)'};color:${danger ? 'var(--red)' : 'var(--accent)'}">
                            ${icon(iconName)}
                        </div>
                        <p style="font-size:13.5px;line-height:1.6;color:var(--text-soft)">${escapeHtml(message)}</p>
                    </div>`,
                footer: `
                    <button class="btn btn-ghost" data-act="cancel" type="button">${escapeHtml(cancelText)}</button>
                    <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-act="ok" type="button">${escapeHtml(confirmText)}</button>`,
                onClose: () => { if (!settled) resolve(false); },
            });

            backdrop.querySelector('[data-act="cancel"]').addEventListener('click', () => {
                settled = true; resolve(false); close();
            });
            backdrop.querySelector('[data-act="ok"]').addEventListener('click', () => {
                settled = true; resolve(true); close();
            });
        });
    }

    /* ----------------------------- Loading states ----------------------------- */
    function skeletonCards(count = 4, opts = {}) {
        const { media = false } = opts;
        return Array.from({ length: count }).map(() => `
            <div class="card" style="padding:0;overflow:hidden">
                ${media ? '<div class="skeleton sk-media"></div>' : ''}
                <div style="padding:16px">
                    <div class="skeleton sk-title" style="width:60%;margin-bottom:10px"></div>
                    <div class="skeleton sk-line" style="width:90%;margin-bottom:8px"></div>
                    <div class="skeleton sk-line" style="width:45%"></div>
                </div>
            </div>`).join('');
    }

    function skeletonRows(count = 4) {
        return Array.from({ length: count }).map(() => `
            <div class="list-item" style="pointer-events:none">
                <div class="skeleton" style="width:40px;height:40px;border-radius:999px"></div>
                <div style="flex:1">
                    <div class="skeleton sk-line" style="width:40%;margin-bottom:7px"></div>
                    <div class="skeleton sk-line" style="width:65%;height:10px"></div>
                </div>
            </div>`).join('');
    }

    function emptyState({ iconName = 'info', title = 'Belum ada data', text = '', action = '' }) {
        return `
            <div class="empty">
                <div class="empty-icon">${icon(iconName)}</div>
                <h3>${escapeHtml(title)}</h3>
                ${text ? `<p>${escapeHtml(text)}</p>` : ''}
                ${action}
            </div>`;
    }

    function setLoading(button, loading) {
        if (!button) return;
        if (loading) {
            button.dataset.originalText = button.innerHTML;
            button.classList.add('is-loading');
            button.disabled = true;
        } else {
            button.classList.remove('is-loading');
            button.disabled = false;
            if (button.dataset.originalText) button.innerHTML = button.dataset.originalText;
        }
    }

    /* ----------------------------- Count up ----------------------------- */
    function countUp(el, target, duration = 900) {
        if (!el) return;
        const end = Number(target) || 0;
        const start = performance.now();
        const from = 0;

        function frame(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = numberFormat.format(Math.round(from + (end - from) * eased));
            if (progress < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    /* ----------------------------- Ripple ----------------------------- */
    function attachRipple(root = document) {
        root.querySelectorAll('.btn').forEach((btn) => {
            if (btn.dataset.ripple) return;
            btn.dataset.ripple = '1';
            btn.addEventListener('click', (e) => {
                const rect = btn.getBoundingClientRect();
                const span = document.createElement('span');
                const size = Math.max(rect.width, rect.height);
                span.className = 'ripple';
                span.style.width = span.style.height = `${size}px`;
                span.style.left = `${e.clientX - rect.left - size / 2}px`;
                span.style.top = `${e.clientY - rect.top - size / 2}px`;
                btn.appendChild(span);
                setTimeout(() => span.remove(), 620);
            });
        });
    }

    /* ----------------------------- Charts ----------------------------- */
    function chartWidth(el) {
        return Math.max(240, Math.floor(el.clientWidth || el.getBoundingClientRect().width || 520));
    }

    function observeResize(el, render) {
        if (!window.ResizeObserver) return;
        if (el.__ro) el.__ro.disconnect();
        let timer = null;
        let lastWidth = el.clientWidth;
        const ro = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                const width = el.clientWidth;
                if (Math.abs(width - lastWidth) < 8) return;   // hindari render berulang
                lastWidth = width;
                render();
            }, 160);
        });
        ro.observe(el);
        el.__ro = ro;
    }

    /** Bar chart vertikal. data: [{label, value}] */
    function barChart(container, data, options = {}) {
        if (!container) return;
        const {
            height = 170,
            color = 'var(--accent)',
            suffix = '',
            highlightLast = false,
            maxValue = null,
            grid = false,
        } = options;

        const render = () => {
            const width = chartWidth(container);
            const padding = { top: 18, right: 6, bottom: 24, left: grid ? 32 : 6 };
            const innerW = width - padding.left - padding.right;
            const innerH = height - padding.top - padding.bottom;
            const max = maxValue ?? Math.max(1, ...data.map((d) => d.value));
            const step = innerW / Math.max(1, data.length);
            const barW = Math.min(30, step * 0.46);

            const gridLines = !grid ? '' : [0, 0.25, 0.5, 0.75, 1].map((r) => {
                const y = padding.top + innerH * r;
                const val = Math.round(max * (1 - r));
                return `<line class="chart-grid-line" x1="${padding.left}" y1="${y.toFixed(1)}"
                            x2="${width - padding.right}" y2="${y.toFixed(1)}"></line>
                        <text class="chart-axis-label" x="${padding.left - 8}" y="${(y + 3).toFixed(1)}"
                            text-anchor="end">${val}</text>`;
            }).join('');

            const bars = data.map((d, i) => {
                const h = Math.max(3, (d.value / max) * innerH);
                const x = padding.left + step * i + (step - barW) / 2;
                const y = padding.top + innerH - h;
                const isLast = highlightLast && i === data.length - 1;
                return `
                    <g>
                        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}"
                            width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(7, barW / 2).toFixed(1)}"
                            fill="${isLast ? 'var(--accent-dark)' : color}"></rect>
                        <text class="chart-value-label" x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}"
                            text-anchor="middle">${d.value}${suffix}</text>
                        <text class="chart-axis-label" x="${(x + barW / 2).toFixed(1)}"
                            y="${height - 6}" text-anchor="middle">${escapeHtml(d.label)}</text>
                    </g>`;
            }).join('');

            container.innerHTML = `
                <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img"
                     aria-label="Grafik batang">
                    ${gridLines}
                    ${bars}
                </svg>`;
        };

        render();
        observeResize(container, render);
    }

    /** Line chart dengan area gradient. data: [{label, value}] */
    function lineChart(container, data, options = {}) {
        if (!container) return;
        const {
            height = 200,
            suffix = '',
            maxValue = null,
            minValue = 0,
        } = options;

        const render = () => {
            const width = chartWidth(container);
            const pad = { top: 18, right: 12, bottom: 26, left: 30 };
            const innerW = width - pad.left - pad.right;
            const innerH = height - pad.top - pad.bottom;
            const values = data.map((d) => Number(d.value) || 0);
            const max = maxValue ?? Math.max(1, ...values) * 1.15;
            const min = minValue;
            const span = Math.max(1, max - min);
            const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;

            const pts = data.map((d, i) => ({
                x: pad.left + stepX * i,
                y: pad.top + innerH - ((Number(d.value) || 0) - min) / span * innerH,
                ...d,
            }));

            // smooth path (midpoint quadratic)
            let path = `M ${pts[0].x} ${pts[0].y}`;
            for (let i = 1; i < pts.length; i += 1) {
                const prev = pts[i - 1];
                const cur = pts[i];
                const midX = (prev.x + cur.x) / 2;
                path += ` Q ${midX} ${prev.y} ${midX} ${(prev.y + cur.y) / 2} Q ${midX} ${cur.y} ${cur.x} ${cur.y}`;
            }

            const area = `${path} L ${pts[pts.length - 1].x} ${pad.top + innerH} L ${pts[0].x} ${pad.top + innerH} Z`;

            const gridLines = [0, 0.25, 0.5, 0.75, 1].map((r) => {
                const y = pad.top + innerH * r;
                const val = Math.round(max - span * r);
                return `<line class="chart-grid-line" x1="${pad.left}" y1="${y.toFixed(1)}"
                            x2="${width - pad.right}" y2="${y.toFixed(1)}"></line>
                        <text class="chart-axis-label" x="${pad.left - 8}" y="${(y + 3).toFixed(1)}"
                            text-anchor="end">${val}</text>`;
            }).join('');

            const dots = pts.map((p) => `
                <circle class="chart-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.6">
                    <title>${escapeHtml(p.label)}: ${p.value}${suffix}</title>
                </circle>`).join('');

            const labels = pts.map((p) => `
                <text class="chart-axis-label" x="${p.x.toFixed(1)}" y="${height - 7}"
                    text-anchor="middle">${escapeHtml(p.label)}</text>`).join('');

            container.innerHTML = `
                <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img"
                     aria-label="Grafik garis">
                    <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="#2563eb" stop-opacity="0.22"></stop>
                            <stop offset="100%" stop-color="#2563eb" stop-opacity="0"></stop>
                        </linearGradient>
                    </defs>
                    ${gridLines}
                    <path class="chart-area" d="${area}"></path>
                    <path class="chart-line" d="${path}" pathLength="1000"></path>
                    ${dots}
                    ${labels}
                </svg>`;
        };

        if (!data.length) {
            container.innerHTML = emptyState({ iconName: 'chart', title: 'Belum ada data', text: 'Grafik akan muncul setelah ada nilai.' });
            return;
        }

        render();
        observeResize(container, render);
    }

    /** Donut chart. segments: [{label, value, color}] */
    function donutChart(container, segments, options = {}) {
        if (!container) return;
        const { centerLabel = 'Total', size = 132 } = options;
        const total = segments.reduce((sum, s) => sum + Number(s.value || 0), 0);
        const radius = 52;
        const stroke = 15;
        const circumference = 2 * Math.PI * radius;
        let offset = 0;

        const arcs = segments.filter((s) => Number(s.value || 0) > 0).map((s) => {
            const value = Number(s.value || 0);
            const fraction = total > 0 ? value / total : 0;
            const dash = fraction * circumference;
            const el = `<circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none"
                stroke="${s.color}" stroke-width="${stroke}" stroke-linecap="round"
                stroke-dasharray="${dash} ${circumference - dash}"
                stroke-dashoffset="${-offset}"
                style="transition: stroke-dasharray .8s ease"></circle>`;
            offset += dash;
            return el;
        }).join('');

        container.innerHTML = `
            <div class="donut-wrap">
                <div class="donut" style="width:${size}px;height:${size}px">
                    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
                        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none"
                            stroke="var(--bg-soft)" stroke-width="${stroke}"></circle>
                        ${arcs}
                    </svg>
                    <div class="donut-center">
                        <div class="n">${num(total)}</div>
                        <div class="l">${escapeHtml(centerLabel)}</div>
                    </div>
                </div>
                <div class="donut-legend">
                    ${segments.map((s) => `
                        <div class="donut-legend-row">
                            <span class="dot" style="background:${s.color}"></span>
                            <span>${escapeHtml(s.label)}</span>
                            <span class="n">${num(s.value)}</span>
                        </div>`).join('')}
                </div>
            </div>`;
    }

    /* ----------------------------- Misc ----------------------------- */
    function debounce(fn, wait = 300) {
        let timer = null;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn(...args), wait);
        };
    }

    function qs(selector, root = document) { return root.querySelector(selector); }
    function qsa(selector, root = document) { return Array.from(root.querySelectorAll(selector)); }

    function fieldError(form, name, message) {
        const field = form.querySelector(`[name="${name}"]`)?.closest('.field');
        if (!field) return;
        field.classList.toggle('has-error', Boolean(message));
        let el = field.querySelector('.field-error');
        if (!el) {
            el = document.createElement('div');
            el.className = 'field-error';
            field.appendChild(el);
        }
        el.textContent = message || '';
    }

    function clearErrors(form) {
        form.querySelectorAll('.field').forEach((f) => f.classList.remove('has-error'));
        form.querySelectorAll('.field-error').forEach((e) => { e.textContent = ''; });
    }

    function formData(form) {
        const data = {};
        new FormData(form).forEach((value, key) => {
            if (value instanceof File) return;
            if (key in data) {
                data[key] = [].concat(data[key], value);
            } else {
                data[key] = value;
            }
        });
        return data;
    }

    function reveal(selector = '[data-reveal]') {
        qsa(selector).forEach((el, i) => {
            el.classList.add('reveal');
            if (i < 6) el.classList.add(`reveal-${i + 1}`);
        });
    }

    return {
        icon,
        logo,
        formatDate,
        formatDateLong,
        formatDateTime,
        timeAgo,
        num,
        initials,
        avatar,
        toneFor,
        escapeHtml,
        escapeAttr,
        statusBadge,
        roleLabel,
        toast,
        notify,
        modal,
        confirmDialog,
        skeletonCards,
        skeletonRows,
        emptyState,
        setLoading,
        countUp,
        attachRipple,
        barChart,
        lineChart,
        donutChart,
        debounce,
        qs,
        qsa,
        fieldError,
        clearErrors,
        formData,
        reveal,
        MONTHS,
        MONTHS_SHORT,
        DAYS,
    };
})();
