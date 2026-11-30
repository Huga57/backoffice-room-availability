/* ==========================================================================
   ROOMA — Halaman Manajemen Pengguna (admin)
   ========================================================================== */

(function () {
    const $ = (id) => document.getElementById(id);
    let user = null;
    let users = [];
    let stats = {};
    let classes = [];
    let roleLabels = { admin: 'Admin', teacher: 'Guru', student: 'Siswa' };

    const ROLE_BADGE = { admin: 'badge-violet', teacher: 'badge-accent', student: 'badge-approved' };

    function renderStats() {
        $('userStats').innerHTML = [
            { label: 'Total Pengguna', value: stats.total || 0, icon: 'users', tone: '' },
            { label: 'Admin', value: stats.admins || 0, icon: 'shield', tone: 'violet' },
            { label: 'Guru / Wali Kelas', value: stats.teachers || 0, icon: 'book', tone: 'green' },
            { label: 'Siswa', value: stats.students || 0, icon: 'graduation', tone: 'amber' },
        ].map((c) => `
            <div class="stat-card" data-tone="${c.tone}">
                <div class="stat-icon">${UI.icon(c.icon)}</div>
                <div class="stat-label">${c.label}</div>
                <div class="stat-value" data-count="${c.value}">0</div>
            </div>`).join('');

        $('userStats').querySelectorAll('[data-count]').forEach((el, i) => {
            setTimeout(() => UI.countUp(el, Number(el.dataset.count)), i * 80);
        });
    }

    function renderTable() {
        const holder = $('usersTable');

        if (!users.length) {
            holder.innerHTML = UI.emptyState({
                iconName: 'users',
                title: 'Pengguna tidak ditemukan',
                text: 'Coba ubah kata kunci atau reset filter.',
                action: `<button class="btn btn-soft btn-sm" id="emptyReset" type="button">Reset filter</button>`,
            });
            $('emptyReset')?.addEventListener('click', resetFilters);
            return;
        }

        holder.innerHTML = `
            <div class="table-wrap">
                <table class="data">
                    <thead>
                        <tr>
                            <th>Pengguna</th>
                            <th>Role</th>
                            <th>NIP / NIS</th>
                            <th>Kelas / Mapel</th>
                            <th>Status</th>
                            <th style="text-align:right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${users.map((u) => `
                            <tr data-id="${u.id}">
                                <td>
                                    <div class="cell-main">
                                        ${UI.avatar(u.name, { size: 'sm' })}
                                        <div style="min-width:0">
                                            <div class="cell-title">${UI.escapeHtml(u.name)}</div>
                                            <div class="cell-sub">${UI.escapeHtml(u.email)}</div>
                                        </div>
                                    </div>
                                </td>
                                <td><span class="badge no-dot ${ROLE_BADGE[u.role] || 'badge-accent'}">${UI.escapeHtml(roleLabels[u.role] || u.role)}</span></td>
                                <td class="nowrap">${UI.escapeHtml(u.identifier || '-')}</td>
                                <td>${u.role === 'student'
                                    ? UI.escapeHtml(u.class_name || '-')
                                    : u.role === 'teacher' ? UI.escapeHtml(u.subject_focus || 'Guru') : '<span class="text-muted">—</span>'}</td>
                                <td>${Number(u.is_active) === 1
                                    ? '<span class="badge badge-approved">Aktif</span>'
                                    : '<span class="badge badge-cancelled">Nonaktif</span>'}</td>
                                <td>
                                    <div class="row-actions">
                                        <button class="btn btn-soft btn-sm btn-icon-only" data-act="edit" type="button"
                                                aria-label="Edit ${UI.escapeAttr(u.name)}">${UI.icon('pencil')}</button>
                                        <button class="btn btn-ghost btn-sm btn-icon-only" data-act="toggle" type="button"
                                                aria-label="${Number(u.is_active) === 1 ? 'Nonaktifkan' : 'Aktifkan'} ${UI.escapeAttr(u.name)}">
                                            ${UI.icon(Number(u.is_active) === 1 ? 'lock' : 'checkCircle')}
                                        </button>
                                        <button class="btn btn-danger-soft btn-sm btn-icon-only" data-act="delete" type="button"
                                                aria-label="Hapus ${UI.escapeAttr(u.name)}">${UI.icon('trash')}</button>
                                    </div>
                                </td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
        UI.attachRipple(holder);
    }

    function filters() {
        return {
            search: $('searchInput').value.trim(),
            role: $('roleFilter').value,
            is_active: $('statusFilter').value,
        };
    }

    async function load(silent = false) {
        if (!silent) {
            $('usersTable').innerHTML = `<div class="card">${UI.skeletonRows(5)}</div>`;
        }
        try {
            const res = await API.users.list(filters());
            users = res.data.users || [];
            stats = res.data.stats || {};
            classes = res.data.classes || [];
            roleLabels = res.data.roles || roleLabels;
            renderStats();
            renderTable();
        } catch (err) {
            $('usersTable').innerHTML = UI.emptyState({
                iconName: 'alert', title: 'Gagal memuat pengguna', text: err.message,
                action: `<button class="btn btn-primary btn-sm" onclick="location.reload()">Coba lagi</button>`,
            });
            UI.notify.error(err.message);
        }
    }

    function resetFilters() {
        $('searchInput').value = '';
        $('roleFilter').value = '';
        $('statusFilter').value = '';
        load();
    }

    /* ----------------------------- Form ----------------------------- */
    function openForm(existing = null) {
        const isEdit = Boolean(existing);
        UI.modal({
            title: isEdit ? 'Edit Pengguna' : 'Tambah Pengguna',
            subtitle: isEdit ? `Perbarui data ${existing.name}` : 'Buat akun baru untuk admin, guru, atau siswa',
            size: 'lg',
            body: `
                <form id="userForm" novalidate>
                    <input type="hidden" name="id" value="${existing?.id || ''}">
                    <div class="form-row">
                        <div class="field">
                            <label class="label" for="uf-name">Nama lengkap <span class="req">*</span></label>
                            <input class="input" id="uf-name" name="name" value="${UI.escapeAttr(existing?.name || '')}"
                                   placeholder="Contoh: Budi Santoso" required>
                            <div class="field-error"></div>
                        </div>
                        <div class="field">
                            <label class="label" for="uf-email">Email <span class="req">*</span></label>
                            <input class="input" id="uf-email" name="email" type="email"
                                   value="${UI.escapeAttr(existing?.email || '')}"
                                   placeholder="nama@smktelkom-pwt.sch.id" required>
                            <div class="field-error"></div>
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="field">
                            <label class="label" for="uf-role">Role <span class="req">*</span></label>
                            <select class="select" id="uf-role" name="role">
                                <option value="student" ${existing?.role === 'student' ? 'selected' : ''}>Siswa</option>
                                <option value="teacher" ${existing?.role === 'teacher' ? 'selected' : ''}>Guru / Wali Kelas</option>
                                <option value="admin" ${existing?.role === 'admin' ? 'selected' : ''}>Admin</option>
                            </select>
                        </div>
                        <div class="field">
                            <label class="label" for="uf-identifier">NIP / NIS</label>
                            <input class="input" id="uf-identifier" name="identifier"
                                   value="${UI.escapeAttr(existing?.identifier || '')}" placeholder="GURU005 / NIS.20231010">
                        </div>
                    </div>

                    <div class="form-row" id="roleExtra">
                        <div class="field" id="classField">
                            <label class="label" for="uf-class">Kelas <span class="req">*</span></label>
                            <select class="select" id="uf-class" name="class_id">
                                <option value="">Pilih kelas</option>
                                ${classes.map((c) => `<option value="${c.id}" ${Number(existing?.class_id) === Number(c.id) ? 'selected' : ''}>${UI.escapeHtml(c.name)}</option>`).join('')}
                            </select>
                            <div class="field-error"></div>
                        </div>
                        <div class="field" id="subjectField">
                            <label class="label" for="uf-subject">Mata pelajaran diampu</label>
                            <input class="input" id="uf-subject" name="subject_focus"
                                   value="${UI.escapeAttr(existing?.subject_focus || '')}" placeholder="Contoh: Matematika">
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="field">
                            <label class="label" for="uf-phone">Nomor telepon</label>
                            <input class="input" id="uf-phone" name="phone" value="${UI.escapeAttr(existing?.phone || '')}"
                                   placeholder="0812-xxxx-xxxx">
                        </div>
                        <div class="field">
                            <label class="label" for="uf-password">
                                Kata sandi ${isEdit ? '' : '<span class="req">*</span>'}
                            </label>
                            <input class="input" id="uf-password" name="password" type="password"
                                   placeholder="${isEdit ? 'Kosongkan jika tidak diubah' : 'Minimal 8 karakter'}"
                                   autocomplete="new-password">
                            <div class="field-error"></div>
                        </div>
                    </div>

                    <div class="field" style="margin-bottom:0">
                        <label class="switch">
                            <input type="checkbox" id="uf-active" name="is_active" ${!existing || Number(existing.is_active) === 1 ? 'checked' : ''}>
                            <span class="switch-track"></span>
                            Akun aktif (dapat login)
                        </label>
                    </div>
                </form>`,
            footer: `
                <button class="btn btn-ghost" type="button" data-close>Batal</button>
                <button class="btn btn-primary" type="button" id="saveUser">${isEdit ? 'Simpan Perubahan' : 'Tambah Pengguna'}</button>`,
            onMount: (backdrop, close) => {
                const form = backdrop.querySelector('#userForm');
                const roleSelect = backdrop.querySelector('#uf-role');
                const classField = backdrop.querySelector('#classField');
                const subjectField = backdrop.querySelector('#subjectField');

                const syncRoleFields = () => {
                    const role = roleSelect.value;
                    classField.classList.toggle('hidden', role !== 'student');
                    subjectField.classList.toggle('hidden', role !== 'teacher');
                };
                roleSelect.addEventListener('change', syncRoleFields);
                syncRoleFields();

                backdrop.querySelector('[data-close]').addEventListener('click', () => close());

                backdrop.querySelector('#saveUser').addEventListener('click', async (e) => {
                    const btn = e.currentTarget;
                    UI.clearErrors(form);
                    const data = UI.formData(form);

                    let hasError = false;
                    if (!data.name || data.name.trim().length < 3) { UI.fieldError(form, 'name', 'Nama minimal 3 karakter.'); hasError = true; }
                    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { UI.fieldError(form, 'email', 'Email tidak valid.'); hasError = true; }
                    if (!isEdit && (!data.password || data.password.length < 8)) { UI.fieldError(form, 'password', 'Kata sandi minimal 8 karakter.'); hasError = true; }
                    if (isEdit && data.password && data.password.length < 8) { UI.fieldError(form, 'password', 'Kata sandi minimal 8 karakter.'); hasError = true; }
                    if (data.role === 'student' && !data.class_id) { UI.fieldError(form, 'class_id', 'Pilih kelas untuk siswa.'); hasError = true; }
                    if (hasError) return;

                    const payload = {
                        name: data.name,
                        email: data.email,
                        role: data.role,
                        identifier: data.identifier || '',
                        phone: data.phone || '',
                        class_id: data.role === 'student' ? Number(data.class_id) : 0,
                        subject_focus: data.role === 'teacher' ? (data.subject_focus || '') : '',
                        password: data.password || '',
                        is_active: backdrop.querySelector('#uf-active').checked ? 1 : 0,
                    };
                    if (isEdit) payload.id = existing.id;

                    UI.setLoading(btn, true);
                    try {
                        const res = isEdit ? await API.users.update(payload) : await API.users.create(payload);
                        UI.notify.success(res.message);
                        close();
                        await load(true);
                    } catch (err) {
                        UI.setLoading(btn, false);
                        Object.entries(err.errors || {}).forEach(([f, m]) => UI.fieldError(form, f, m));
                        UI.notify.error(err.message);
                    }
                });
            },
        });
    }

    /* ----------------------------- Actions ----------------------------- */
    async function toggle(u) {
        const activating = Number(u.is_active) !== 1;
        const ok = await UI.confirmDialog({
            title: activating ? 'Aktifkan akun?' : 'Nonaktifkan akun?',
            message: activating
                ? `${u.name} akan dapat login kembali ke sistem.`
                : `${u.name} tidak akan bisa login sampai akun diaktifkan kembali.`,
            confirmText: activating ? 'Ya, aktifkan' : 'Ya, nonaktifkan',
            danger: !activating,
            iconName: activating ? 'checkCircle' : 'lock',
        });
        if (!ok) return;

        try {
            const res = await API.users.toggle(u.id);
            UI.notify.success(res.message);
            await load(true);
        } catch (err) {
            UI.notify.error(err.message);
        }
    }

    async function remove(u) {
        const ok = await UI.confirmDialog({
            title: 'Hapus pengguna?',
            message: `Akun ${u.name} (${u.email}) akan dihapus permanen. Riwayat booking dan nilainya juga akan terhapus. Sebaiknya nonaktifkan akun jika hanya ingin menonaktifkan akses.`,
            confirmText: 'Ya, hapus permanen',
            danger: true,
            iconName: 'trash',
        });
        if (!ok) return;

        try {
            const res = await API.users.remove(u.id);
            UI.notify.success(res.message);
            await load(true);
        } catch (err) {
            UI.notify.error(err.message);
        }
    }

    /* ----------------------------- Boot ----------------------------- */
    async function boot() {
        user = await Layout.init({
            page: 'users',
            title: 'Pengguna',
            roles: ['admin'],
        });
        if (!user) return;

        $('addUserBtn').addEventListener('click', () => openForm(null));

        $('usersTable').addEventListener('click', (e) => {
            const row = e.target.closest('tr[data-id]');
            if (!row) return;
            const u = users.find((x) => x.id === Number(row.dataset.id));
            if (!u) return;

            const act = e.target.closest('[data-act]')?.dataset.act;
            if (act === 'edit') return openForm(u);
            if (act === 'toggle') return toggle(u);
            if (act === 'delete') return remove(u);
            return undefined;
        });

        $('searchInput').addEventListener('input', UI.debounce(() => load(true), 300));
        $('roleFilter').addEventListener('change', () => load());
        $('statusFilter').addEventListener('change', () => load());
        $('resetFilter').addEventListener('click', resetFilters);

        await load();
        window.addEventListener('rooma:refresh', () => load(true));
    }

    document.addEventListener('DOMContentLoaded', boot);
})();
