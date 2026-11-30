/* ==========================================================================
   ROOMA — Halaman Profil
   ========================================================================== */

(function () {
    const $ = (id) => document.getElementById(id);
    let user = null;

    function renderProfile() {
        $('profileHero').innerHTML = `
            ${UI.avatar(user.name, { size: 'xl' })}
            <div style="flex:1;min-width:0">
                <div class="profile-name">${UI.escapeHtml(user.name)}</div>
                <div class="profile-meta">${UI.roleLabel(user.role)}${user.class_name ? ' • ' + UI.escapeHtml(user.class_name) : ''}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                    <span class="badge badge-approved">Akun aktif</span>
                    ${user.subject_focus ? `<span class="badge badge-accent no-dot">${UI.escapeHtml(user.subject_focus)}</span>` : ''}
                </div>
            </div>
            <button class="btn btn-soft" id="editProfileBtn" type="button">${UI.icon('pencil')} Ubah Profil</button>`;

        $('profileInfo').innerHTML = `
            <div class="detail-row"><span class="k">Nama lengkap</span><span class="v">${UI.escapeHtml(user.name)}</span></div>
            <div class="detail-row"><span class="k">Email</span><span class="v">${UI.escapeHtml(user.email)}</span></div>
            <div class="detail-row"><span class="k">NIP / NIS</span><span class="v">${UI.escapeHtml(user.identifier || '-')}</span></div>
            <div class="detail-row"><span class="k">Role</span><span class="v">${UI.roleLabel(user.role)}</span></div>
            ${user.class_name ? `<div class="detail-row"><span class="k">Kelas</span><span class="v">${UI.escapeHtml(user.class_name)}</span></div>` : ''}
            <div class="detail-row"><span class="k">Nomor telepon</span><span class="v">${UI.escapeHtml(user.phone || '-')}</span></div>
            <div class="detail-row"><span class="k">Login terakhir</span><span class="v">${user.last_login ? UI.formatDateTime(user.last_login) : '-'}</span></div>`;

        $('settingsList').innerHTML = `
            <button class="setting-row" data-act="edit" type="button">
                <span class="setting-icon">${UI.icon('user')}</span>
                <span class="setting-text"><span class="t">Ubah profil</span><span class="d">Nama, NIP/NIS, nomor telepon</span></span>
                <span class="role-chevron">${UI.icon('chevronRight')}</span>
            </button>
            <button class="setting-row" data-act="password" type="button">
                <span class="setting-icon">${UI.icon('lock')}</span>
                <span class="setting-text"><span class="t">Ubah kata sandi</span><span class="d">Perbarui keamanan akun</span></span>
                <span class="role-chevron">${UI.icon('chevronRight')}</span>
            </button>
            <button class="setting-row" data-act="about" type="button">
                <span class="setting-icon">${UI.icon('info')}</span>
                <span class="setting-text"><span class="t">Bantuan penggunaan</span><span class="d">Panduan fitur ROOMA</span></span>
                <span class="role-chevron">${UI.icon('chevronRight')}</span>
            </button>
            <button class="setting-row" data-act="logout" type="button" style="border-color:#f6d6d4">
                <span class="setting-icon" style="background:var(--red-soft);color:var(--red)">${UI.icon('logout')}</span>
                <span class="setting-text"><span class="t" style="color:var(--red)">Keluar dari akun</span><span class="d">Akhiri sesi ini</span></span>
                <span class="role-chevron">${UI.icon('chevronRight')}</span>
            </button>`;

        $('editProfileBtn').addEventListener('click', openEditProfile);
    }

    function openEditProfile() {
        UI.modal({
            title: 'Ubah Profil',
            subtitle: 'Perbarui informasi akun Anda',
            body: `
                <form id="profileForm" novalidate>
                    <div class="field">
                        <label class="label" for="pf-name">Nama lengkap <span class="req">*</span></label>
                        <input class="input" id="pf-name" name="name" value="${UI.escapeAttr(user.name)}">
                        <div class="field-error"></div>
                    </div>
                    <div class="field">
                        <label class="label" for="pf-email">Email</label>
                        <input class="input" id="pf-email" value="${UI.escapeAttr(user.email)}" disabled>
                        <div class="hint">Email hanya dapat diubah oleh administrator.</div>
                    </div>
                    <div class="form-row">
                        <div class="field">
                            <label class="label" for="pf-identifier">NIP / NIS</label>
                            <input class="input" id="pf-identifier" name="identifier" value="${UI.escapeAttr(user.identifier || '')}">
                        </div>
                        <div class="field">
                            <label class="label" for="pf-phone">Nomor telepon</label>
                            <input class="input" id="pf-phone" name="phone" value="${UI.escapeAttr(user.phone || '')}"
                                   placeholder="0812-xxxx-xxxx">
                        </div>
                    </div>
                </form>`,
            footer: `
                <button class="btn btn-ghost" type="button" data-close>Batal</button>
                <button class="btn btn-primary" type="button" id="saveProfile">Simpan</button>`,
            onMount: (backdrop, close) => {
                const form = backdrop.querySelector('#profileForm');
                backdrop.querySelector('[data-close]').addEventListener('click', () => close());
                const btn = backdrop.querySelector('#saveProfile');

                btn.addEventListener('click', async () => {
                    UI.clearErrors(form);
                    const data = UI.formData(form);
                    if (!data.name || data.name.trim().length < 3) {
                        UI.fieldError(form, 'name', 'Nama minimal 3 karakter.');
                        return;
                    }
                    UI.setLoading(btn, true);
                    try {
                        const res = await API.auth.updateProfile({
                            name: data.name,
                            identifier: data.identifier || '',
                            phone: data.phone || '',
                        });
                        user = { ...user, ...res.data.user };
                        UI.notify.success(res.message);
                        close();
                        renderProfile();
                        // perbarui avatar/nav
                        const side = document.querySelector('.user-card-name');
                        if (side) side.textContent = user.name;
                    } catch (err) {
                        UI.setLoading(btn, false);
                        Object.entries(err.errors || {}).forEach(([f, m]) => UI.fieldError(form, f, m));
                        UI.notify.error(err.message);
                    }
                });
            },
        });
    }

    function openChangePassword() {
        UI.modal({
            title: 'Ubah Kata Sandi',
            subtitle: 'Gunakan kombinasi huruf, angka, dan simbol',
            size: 'sm',
            body: `
                <form id="passwordForm" novalidate>
                    <div class="field">
                        <label class="label" for="pw-current">Kata sandi saat ini <span class="req">*</span></label>
                        <input class="input" type="password" id="pw-current" name="current_password" autocomplete="current-password">
                        <div class="field-error"></div>
                    </div>
                    <div class="field">
                        <label class="label" for="pw-new">Kata sandi baru <span class="req">*</span></label>
                        <input class="input" type="password" id="pw-new" name="new_password" autocomplete="new-password">
                        <div class="hint">Minimal 8 karakter.</div>
                        <div class="field-error"></div>
                    </div>
                    <div class="field" style="margin-bottom:0">
                        <label class="label" for="pw-confirm">Konfirmasi kata sandi baru <span class="req">*</span></label>
                        <input class="input" type="password" id="pw-confirm" name="confirm_password" autocomplete="new-password">
                        <div class="field-error"></div>
                    </div>
                </form>`,
            footer: `
                <button class="btn btn-ghost" type="button" data-close>Batal</button>
                <button class="btn btn-primary" type="button" id="savePassword">Ubah Kata Sandi</button>`,
            onMount: (backdrop, close) => {
                const form = backdrop.querySelector('#passwordForm');
                backdrop.querySelector('[data-close]').addEventListener('click', () => close());
                const btn = backdrop.querySelector('#savePassword');

                btn.addEventListener('click', async () => {
                    UI.clearErrors(form);
                    const data = UI.formData(form);
                    let hasError = false;
                    if (!data.current_password) { UI.fieldError(form, 'current_password', 'Wajib diisi.'); hasError = true; }
                    if (!data.new_password || data.new_password.length < 8) { UI.fieldError(form, 'new_password', 'Minimal 8 karakter.'); hasError = true; }
                    if (data.new_password !== data.confirm_password) { UI.fieldError(form, 'confirm_password', 'Konfirmasi tidak sama.'); hasError = true; }
                    if (hasError) return;

                    UI.setLoading(btn, true);
                    try {
                        const res = await API.auth.changePassword({
                            current_password: data.current_password,
                            new_password: data.new_password,
                            confirm_password: data.confirm_password,
                        });
                        UI.notify.success(res.message);
                        close();
                    } catch (err) {
                        UI.setLoading(btn, false);
                        UI.notify.error(err.message);
                    }
                });
            },
        });
    }

    function openAbout() {
        UI.modal({
            title: 'Panduan Penggunaan',
            subtitle: 'Ringkasan fitur sesuai peran Anda',
            body: `
                <div class="detail-list">
                    <div class="detail-row"><span class="k">Beranda</span><span class="v" style="text-align:right;font-weight:500">
                        Statistik ruangan, jadwal hari ini, dan aktivitas terbaru.</span></div>
                    <div class="detail-row"><span class="k">Ruangan</span><span class="v" style="text-align:right;font-weight:500">
                        Cari ruangan, lihat fasilitas, dan cek ketersediaan.</span></div>
                    ${user.role !== 'student' ? `
                    <div class="detail-row"><span class="k">Booking</span><span class="v" style="text-align:right;font-weight:500">
                        Ajukan peminjaman; sistem menolak jadwal yang bentrok otomatis.</span></div>` : ''}
                    ${user.role === 'admin' ? `
                    <div class="detail-row"><span class="k">Persetujuan</span><span class="v" style="text-align:right;font-weight:500">
                        Setujui atau tolak pengajuan guru dengan alasan.</span></div>` : ''}
                    ${user.role !== 'student' ? `
                    <div class="detail-row"><span class="k">Akademik</span><span class="v" style="text-align:right;font-weight:500">
                        Input nilai tugas/ujian dan pantau rata-rata siswa.</span></div>` : `
                    <div class="detail-row"><span class="k">Akademik</span><span class="v" style="text-align:right;font-weight:500">
                        Lihat tren nilai, rata-rata per mapel, dan riwayat penilaian.</span></div>`}
                </div>
                <p style="font-size:11.5px;color:var(--muted);margin-top:14px;line-height:1.6">
                    Jika mengalami kendala, hubungi administrator sekolah di
                    <b>admin@admin.smktelkom-pwt.sch.id</b>.
                </p>`,
            footer: `<button class="btn btn-primary" type="button" data-close>Mengerti</button>`,
            onMount: (backdrop, close) => {
                backdrop.querySelector('[data-close]').addEventListener('click', () => close());
            },
        });
    }

    async function boot() {
        user = await Layout.init({
            page: 'profile',
            title: 'Profil',
            roles: ['admin', 'teacher', 'student'],
        });
        if (!user) return;

        renderProfile();

        $('settingsList').addEventListener('click', (e) => {
            const act = e.target.closest('[data-act]')?.dataset.act;
            if (act === 'edit') return openEditProfile();
            if (act === 'password') return openChangePassword();
            if (act === 'about') return openAbout();
            if (act === 'logout') return Layout.logout();
            return undefined;
        });
    }

    document.addEventListener('DOMContentLoaded', boot);
})();
