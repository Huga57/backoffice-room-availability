/* ==========================================================================
   ROOMA — Halaman Manajemen Ruangan
   ========================================================================== */

(function () {
    const $ = (id) => document.getElementById(id);
    let user = null;
    let rooms = [];
    let stats = {};

    const COMMON_FACILITIES = [
        'Meja dan kursi', 'Papan tulis', 'Proyektor', 'AC', 'Kipas angin',
        'Komputer', 'Sound system', 'Jaringan internet', 'Printer', 'Panggung',
    ];

    const TYPE_ICON = { classroom: 'door', lab: 'monitor', hall: 'building', office: 'building' };

    /* ----------------------------- Render ----------------------------- */
    function renderStats() {
        $('roomStats').innerHTML = [
            { label: 'Total Ruangan', value: stats.total, tone: '', icon: 'grid' },
            { label: 'Tersedia', value: Math.max(0, (stats.available || 0) - (stats.occupied || 0)), tone: 'green', icon: 'checkCircle' },
            { label: 'Dipakai Sekarang', value: stats.occupied || 0, tone: 'amber', icon: 'door' },
            { label: 'Perbaikan / Nonaktif', value: (stats.maintenance || 0) + (stats.inactive || 0), tone: 'red', icon: 'wrench' },
        ].map((s) => `
            <div class="stat-card" data-tone="${s.tone}">
                <div class="stat-icon">${UI.icon(s.icon)}</div>
                <div class="stat-label">${s.label}</div>
                <div class="stat-value" data-count="${s.value}">0</div>
            </div>`).join('');

        $('roomStats').querySelectorAll('[data-count]').forEach((el, i) => {
            setTimeout(() => UI.countUp(el, Number(el.dataset.count)), i * 80);
        });
    }

    function roomCard(room) {
        const isAdmin = user.role === 'admin';
        const canBook = user.role === 'teacher' || user.role === 'admin';
        const media = room.photo_url
            ? `<img src="${UI.escapeAttr(room.photo_url)}" alt="Foto ${UI.escapeAttr(room.name)}" loading="lazy">`
            : `<div class="placeholder-icon">${UI.icon(TYPE_ICON[room.type] || 'door')}</div>`;

        return `
            <article class="room-card" data-id="${room.id}">
                <div class="room-media">
                    ${media}
                    <span class="badge badge-${room.live_status} room-badge">${UI.escapeHtml(room.status_label === 'Perbaikan' ? 'Perbaikan' : room.live_status === 'occupied' ? 'Dipakai' : room.status_label)}</span>
                    <span class="room-type">${UI.escapeHtml(room.type_label)}</span>
                </div>
                <div class="room-body">
                    <div>
                        <div class="room-name">${UI.escapeHtml(room.name)}</div>
                        <div class="room-meta" style="margin-top:4px">
                            <span>${UI.icon('building')} ${UI.escapeHtml(room.building)}</span>
                            <span>${UI.icon('mapPin')} ${UI.escapeHtml(room.floor)}</span>
                        </div>
                    </div>
                    <div class="room-meta">
                        <span>${UI.icon('users')} ${room.capacity} orang</span>
                        <span class="tag">${UI.escapeHtml(room.code)}</span>
                    </div>
                    <div class="room-facilities">
                        ${(room.facilities || []).slice(0, 3).map((f) => `<span class="tag">${UI.escapeHtml(f)}</span>`).join('')}
                        ${(room.facilities || []).length > 3 ? `<span class="tag">+${room.facilities.length - 3}</span>` : ''}
                        ${(room.facilities || []).length === 0 ? '<span class="tag" style="background:var(--amber-soft);color:var(--amber)">Belum ada fasilitas</span>' : ''}
                    </div>
                </div>
                <div class="room-foot">
                    <button class="btn btn-ghost btn-sm" data-act="detail" type="button">Detail</button>
                    ${canBook && room.status === 'available'
                        ? `<a class="btn btn-primary btn-sm" href="booking.html?room=${room.id}">${UI.icon('plus')} Pinjam</a>`
                        : ''}
                    ${isAdmin ? `
                        <div class="room-card-actions">
                            <button class="btn btn-soft btn-sm btn-icon-only" data-act="edit" type="button" aria-label="Edit ${UI.escapeAttr(room.name)}">${UI.icon('pencil')}</button>
                            <button class="btn btn-danger-soft btn-sm btn-icon-only" data-act="delete" type="button" aria-label="Hapus ${UI.escapeAttr(room.name)}">${UI.icon('trash')}</button>
                        </div>` : ''}
                </div>
            </article>`;
    }

    function renderGrid() {
        const grid = $('roomsGrid');
        if (!rooms.length) {
            grid.innerHTML = `<div style="grid-column:1/-1">${UI.emptyState({
                iconName: 'grid',
                title: 'Ruangan tidak ditemukan',
                text: 'Coba ubah kata kunci pencarian atau reset filter.',
                action: `<button class="btn btn-soft btn-sm" id="emptyReset" type="button">Reset filter</button>`,
            })}</div>`;
            $('emptyReset')?.addEventListener('click', resetFilters);
            $('resultInfo').textContent = '0 ruangan ditemukan';
            return;
        }

        grid.innerHTML = rooms.map(roomCard).join('');
        UI.attachRipple(grid);
        $('resultInfo').textContent = `Menampilkan ${rooms.length} dari ${stats.total || rooms.length} ruangan`;
    }

    /* ----------------------------- Data ----------------------------- */
    function filters() {
        return {
            search: $('searchInput').value.trim(),
            type: $('typeFilter').value,
            status: $('statusFilter').value,
            capacity: $('capacityFilter').value,
        };
    }

    async function load(silent = false) {
        if (!silent) {
            $('resultInfo').textContent = 'Memuat data ruangan…';
        }
        try {
            const res = await API.rooms.list(filters());
            rooms = res.data.rooms || [];
            stats = res.data.stats || {};
            renderStats();
            renderGrid();
        } catch (err) {
            $('roomsGrid').innerHTML = `<div style="grid-column:1/-1">${UI.emptyState({
                iconName: 'alert', title: 'Gagal memuat ruangan', text: err.message,
                action: `<button class="btn btn-primary btn-sm" onclick="location.reload()">Coba lagi</button>`,
            })}</div>`;
            UI.notify.error(err.message);
        }
    }

    function resetFilters() {
        $('searchInput').value = '';
        $('typeFilter').value = '';
        $('statusFilter').value = '';
        $('capacityFilter').value = '';
        load();
    }

    /* ----------------------------- Detail modal ----------------------------- */
    async function openDetail(id) {
        const room = rooms.find((r) => r.id === Number(id));
        if (!room) return;

        const media = room.photo_url
            ? `<img src="${UI.escapeAttr(room.photo_url)}" alt="Foto ${UI.escapeAttr(room.name)}"
                 style="width:100%;height:190px;object-fit:cover;border-radius:14px">`
            : `<div style="height:150px;border-radius:14px;background:linear-gradient(135deg,#eef2fd,#e2e9fa);
                 display:grid;place-items:center;color:var(--periwinkle)">
                 <div style="width:58px;height:58px;border-radius:16px;background:rgba(255,255,255,.7);display:grid;place-items:center">
                    ${UI.icon(TYPE_ICON[room.type] || 'door')}
                 </div></div>`;

        const canBook = (user.role === 'teacher' || user.role === 'admin') && room.status === 'available';

        UI.modal({
            title: room.name,
            subtitle: `${room.code} • ${room.type_label}`,
            body: `
                ${media}
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 6px">
                    ${UI.statusBadge(room.live_status)}
                    <span class="badge badge-accent no-dot">${UI.escapeHtml(room.type_label)}</span>
                    <span class="badge no-dot" style="background:var(--bg-soft);color:var(--text-soft)">${room.capacity} orang</span>
                </div>
                <div class="detail-list">
                    <div class="detail-row"><span class="k">Gedung</span><span class="v">${UI.escapeHtml(room.building)}</span></div>
                    <div class="detail-row"><span class="k">Lantai</span><span class="v">${UI.escapeHtml(room.floor)}</span></div>
                    <div class="detail-row"><span class="k">Kode ruangan</span><span class="v">${UI.escapeHtml(room.code)}</span></div>
                    <div class="detail-row"><span class="k">Kapasitas</span><span class="v">${room.capacity} orang</span></div>
                    <div class="detail-row"><span class="k">Booking mendatang</span><span class="v">${room.upcoming || 0} jadwal</span></div>
                </div>
                <div style="margin-top:16px">
                    <div class="label" style="margin-bottom:8px">Fasilitas ruangan</div>
                    <div class="room-facilities">
                        ${(room.facilities || []).length
                            ? room.facilities.map((f) => `<span class="tag">${UI.escapeHtml(f)}</span>`).join('')
                            : '<span class="text-muted fs-12">Belum ada fasilitas yang dicatat.</span>'}
                    </div>
                </div>
                ${room.description ? `<div style="margin-top:14px">
                    <div class="label" style="margin-bottom:4px">Deskripsi</div>
                    <p style="font-size:12.5px;color:var(--text-soft);line-height:1.6">${UI.escapeHtml(room.description)}</p>
                </div>` : ''}`,
            footer: `
                <button class="btn btn-ghost" type="button" data-close>Tutup</button>
                ${canBook ? `<a class="btn btn-primary" href="booking.html?room=${room.id}">${UI.icon('calendar')} Ajukan Peminjaman</a>` : ''}`,
            onMount: (backdrop, close) => {
                backdrop.querySelector('[data-close]')?.addEventListener('click', () => close());
            },
        });
    }

    /* ----------------------------- Form modal ----------------------------- */
    function facilityChips(selected = []) {
        return COMMON_FACILITIES.map((f) => `
            <button type="button" class="chip ${selected.includes(f) ? 'active' : ''}" data-fac="${UI.escapeAttr(f)}"
                    style="height:29px;font-size:11.5px">${f}</button>`).join('');
    }

    function openForm(room = null) {
        const isEdit = Boolean(room);
        const selectedFac = room?.facilities || [];
        const customFac = selectedFac.filter((f) => !COMMON_FACILITIES.includes(f)).join(', ');

        UI.modal({
            title: isEdit ? 'Edit Ruangan' : 'Tambah Ruangan',
            subtitle: isEdit ? `Perbarui data ${room.name}` : 'Lengkapi informasi ruangan baru',
            size: 'lg',
            body: `
                <form id="roomForm" novalidate enctype="multipart/form-data">
                    <input type="hidden" name="id" value="${room?.id || ''}">
                    <div class="form-row">
                        <div class="field">
                            <label class="label" for="rf-name">Nama ruangan <span class="req">*</span></label>
                            <input class="input" id="rf-name" name="name" value="${UI.escapeAttr(room?.name || '')}"
                                   placeholder="Contoh: Lab RPL" required>
                            <div class="field-error"></div>
                        </div>
                        <div class="field">
                            <label class="label" for="rf-code">Kode ruangan <span class="req">*</span></label>
                            <input class="input" id="rf-code" name="code" value="${UI.escapeAttr(room?.code || '')}"
                                   placeholder="R-RPL-01" required>
                            <div class="field-error"></div>
                        </div>
                    </div>
                    <div class="form-row form-row-3">
                        <div class="field">
                            <label class="label" for="rf-type">Jenis <span class="req">*</span></label>
                            <select class="select" id="rf-type" name="type">
                                ${Object.entries({ classroom: 'Ruang Kelas', lab: 'Laboratorium', hall: 'Aula', office: 'Ruang Kantor' })
                                    .map(([v, l]) => `<option value="${v}" ${room?.type === v ? 'selected' : ''}>${l}</option>`).join('')}
                            </select>
                        </div>
                        <div class="field">
                            <label class="label" for="rf-capacity">Kapasitas <span class="req">*</span></label>
                            <input class="input" id="rf-capacity" name="capacity" type="number" min="1" max="500"
                                   value="${room?.capacity || 30}" required>
                            <div class="field-error"></div>
                        </div>
                        <div class="field">
                            <label class="label" for="rf-status">Status <span class="req">*</span></label>
                            <select class="select" id="rf-status" name="status">
                                ${Object.entries({ available: 'Tersedia', maintenance: 'Perbaikan', inactive: 'Nonaktif' })
                                    .map(([v, l]) => `<option value="${v}" ${room?.status === v ? 'selected' : ''}>${l}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="field">
                            <label class="label" for="rf-building">Gedung <span class="req">*</span></label>
                            <input class="input" id="rf-building" name="building" value="${UI.escapeAttr(room?.building || 'Gedung Utama')}" required>
                            <div class="field-error"></div>
                        </div>
                        <div class="field">
                            <label class="label" for="rf-floor">Lantai <span class="req">*</span></label>
                            <input class="input" id="rf-floor" name="floor" value="${UI.escapeAttr(room?.floor || 'Lantai 1')}" required>
                            <div class="field-error"></div>
                        </div>
                    </div>
                    <div class="field">
                        <label class="label">Fasilitas</label>
                        <div style="display:flex;flex-wrap:wrap;gap:6px" id="facChips">${facilityChips(selectedFac)}</div>
                        <input class="input mt-8" id="rf-customFac" name="custom_facilities" style="margin-top:10px"
                               value="${UI.escapeAttr(customFac)}" placeholder="Fasilitas lain, pisahkan dengan koma">
                    </div>
                    <div class="field">
                        <label class="label" for="rf-desc">Deskripsi</label>
                        <textarea class="textarea" id="rf-desc" name="description"
                                  placeholder="Keterangan singkat mengenai ruangan…">${UI.escapeHtml(room?.description || '')}</textarea>
                    </div>
                    <div class="field" style="margin-bottom:4px">
                        <label class="label" for="rf-photo">Foto ruangan</label>
                        <input class="input" id="rf-photo" name="photo" type="file" accept="image/png,image/jpeg,image/webp"
                               style="padding:9px 12px;height:auto">
                        <div class="hint">Format JPG/PNG/WEBP, maksimal 3 MB. ${isEdit && room?.photo_url ? 'Biarkan kosong jika tidak ingin mengganti foto.' : ''}</div>
                    </div>
                </form>`,
            footer: `
                <button class="btn btn-ghost" type="button" data-close>Batal</button>
                <button class="btn btn-primary" type="button" id="saveRoom">${isEdit ? 'Simpan Perubahan' : 'Tambah Ruangan'}</button>`,
            onMount: (backdrop, close) => {
                const form = backdrop.querySelector('#roomForm');
                const chips = backdrop.querySelector('#facChips');

                chips.addEventListener('click', (e) => {
                    const btn = e.target.closest('[data-fac]');
                    if (btn) btn.classList.toggle('active');
                });

                backdrop.querySelector('[data-close]').addEventListener('click', () => close());

                backdrop.querySelector('#saveRoom').addEventListener('click', async (e) => {
                    const btn = e.currentTarget;
                    UI.clearErrors(form);

                    const data = UI.formData(form);
                    const facilities = Array.from(chips.querySelectorAll('.chip.active')).map((c) => c.dataset.fac);
                    (data.custom_facilities || '').split(',').map((s) => s.trim()).filter(Boolean)
                        .forEach((f) => { if (!facilities.includes(f)) facilities.push(f); });

                    const payload = new FormData();
                    payload.append('name', data.name || '');
                    payload.append('code', data.code || '');
                    payload.append('type', data.type || 'classroom');
                    payload.append('capacity', data.capacity || '30');
                    payload.append('status', data.status || 'available');
                    payload.append('building', data.building || '');
                    payload.append('floor', data.floor || '');
                    payload.append('description', data.description || '');
                    facilities.forEach((f) => payload.append('facilities[]', f));
                    if (isEdit) payload.append('id', room.id);
                    const fileInput = form.querySelector('#rf-photo');
                    if (fileInput.files && fileInput.files[0]) payload.append('photo', fileInput.files[0]);

                    UI.setLoading(btn, true);
                    try {
                        const res = await API.upload(
                            `rooms.php?action=${isEdit ? 'update' : 'create'}`,
                            payload,
                        );
                        UI.notify.success(res.message);
                        close();
                        await load(true);
                    } catch (err) {
                        UI.setLoading(btn, false);
                        Object.entries(err.errors || {}).forEach(([field, message]) => {
                            UI.fieldError(form, field, message);
                        });
                        UI.notify.error(err.message);
                    }
                });
            },
        });
    }

    /* ----------------------------- Delete ----------------------------- */
    async function remove(room) {
        const ok = await UI.confirmDialog({
            title: 'Hapus ruangan?',
            message: `Ruangan "${room.name}" akan dihapus permanen beserta fasilitasnya. Tindakan ini tidak dapat dibatalkan.`,
            confirmText: 'Ya, hapus',
            danger: true,
            iconName: 'trash',
        });
        if (!ok) return;

        try {
            const res = await API.rooms.remove(room.id);
            UI.notify.success(res.message);
            await load(true);
        } catch (err) {
            UI.notify.error(err.message);
        }
    }

    /* ----------------------------- Boot ----------------------------- */
    async function boot() {
        user = await Layout.init({
            page: 'rooms',
            title: 'Ruangan',
            roles: ['admin', 'teacher', 'student'],
        });
        if (!user) return;

        $('headActions').innerHTML = user.role === 'admin'
            ? `<button class="btn btn-primary" id="addRoom" type="button">${UI.icon('plus')} Tambah Ruangan</button>`
            : `<a class="btn btn-primary" href="booking.html">${UI.icon('calendar')} Ajukan Booking</a>`;

        $('addRoom')?.addEventListener('click', () => openForm(null));

        $('roomsGrid').addEventListener('click', (e) => {
            const card = e.target.closest('.room-card');
            if (!card) return;
            const room = rooms.find((r) => r.id === Number(card.dataset.id));
            if (!room) return;

            const act = e.target.closest('[data-act]')?.dataset.act;
            if (act === 'edit') return openForm(room);
            if (act === 'delete') return remove(room);
            if (act === 'detail' || !act) return openDetail(room.id);
            return undefined;
        });

        const debounced = UI.debounce(() => load(true), 320);
        $('searchInput').addEventListener('input', debounced);
        ['typeFilter', 'statusFilter', 'capacityFilter'].forEach((id) => {
            $(id).addEventListener('change', () => load());
        });
        $('resetFilter').addEventListener('click', resetFilters);

        await load();

        window.addEventListener('rooma:refresh', () => load(true));
    }

    document.addEventListener('DOMContentLoaded', boot);
})();
