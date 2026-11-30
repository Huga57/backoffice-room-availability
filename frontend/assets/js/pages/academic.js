/* ==========================================================================
   ROOMA — Halaman Progres Akademik
   ========================================================================== */

(function () {
    const $ = (id) => document.getElementById(id);
    let user = null;
    let overview = null;
    let meta = { classes: [], students: [] };
    let classId = 0;

    const gradeTone = (avg) => {
        if (avg === null || avg === undefined) return '';
        if (avg >= 85) return 'green';
        if (avg >= 70) return '';
        return 'amber';
    };

    const gradeColor = (grade) => ({
        A: '#22c55e', B: '#2563eb', C: '#f5a623', D: '#f97316', E: '#ef4444',
    }[grade] || '#cbd3e6');

    const gradeBadge = (grade) => ({
        A: 'approved', B: 'accent', C: 'pending', D: 'pending', E: 'rejected',
    }[grade] || 'accent');

    /* =========================== SISWA =========================== */
    async function renderStudent() {
        $('studentView').classList.remove('hidden');
        $('pageTitle').textContent = 'Progres Akademik Saya';
        $('pageSub').textContent = 'Pantau nilai tugas, ujian, dan perkembangan belajar Anda.';

        let data;
        try {
            const res = await API.academic.overview();
            data = res.data.summary;
        } catch (err) {
            $('studentView').innerHTML = UI.emptyState({
                iconName: 'alert', title: 'Gagal memuat data akademik', text: err.message,
                action: `<button class="btn btn-primary btn-sm" onclick="location.reload()">Coba lagi</button>`,
            });
            return;
        }

        const s = data.student || {};
        $('studentAvatar').innerHTML = UI.avatar(s.name, { size: 'xl' });
        $('studentName').textContent = s.name || '—';
        $('studentMeta').textContent = `${s.class_name || 'Tanpa kelas'} • ${
            String(s.identifier || '-').match(/^(NIS|NIP)/i) ? s.identifier : 'NIS ' + (s.identifier || '-')
        }`;
        $('overallScore').textContent = data.overall === null ? '—' : Math.round(data.overall);
        $('overallGrade').innerHTML = data.grade && data.grade !== '-'
            ? `<span class="badge badge-${gradeBadge(data.grade)}">Predikat ${data.grade}</span>`
            : '';

        $('studentStats').innerHTML = [
            { label: 'Mata Pelajaran', value: data.subject_count, icon: 'book', tone: '' },
            { label: 'Total Penilaian', value: data.score_count, icon: 'clipboard', tone: 'violet' },
            {
                label: 'Nilai Terbaik', value: Math.round(data.best_subject?.average || 0),
                icon: 'award', tone: 'green', foot: data.best_subject?.name || '',
            },
            { label: 'Predikat', value: data.grade === '-' ? 0 : data.grade, icon: 'trending', tone: 'amber', text: true },
        ].map((c) => `
            <div class="stat-card" data-tone="${c.tone}">
                <div class="stat-icon">${UI.icon(c.icon)}</div>
                <div class="stat-label">${c.label}</div>
                <div class="stat-value" ${c.text ? '' : `data-count="${c.value}"`}>${c.text ? UI.escapeHtml(String(c.value)) : '0'}</div>
                ${c.foot ? `<div class="stat-foot">${UI.escapeHtml(c.foot)}</div>` : ''}
            </div>`).join('');

        $('studentStats').querySelectorAll('[data-count]').forEach((el, i) => {
            setTimeout(() => UI.countUp(el, Number(el.dataset.count)), i * 80);
        });

        // Tren
        const trend = (data.trend || []).map((t) => ({ label: t.label, value: Math.round(t.average) }));
        UI.lineChart($('trendChart'), trend, { height: 210, maxValue: 100 });

        // Bars per mapel
        const subjects = data.subjects || [];
        if (!subjects.length) {
            $('subjectBars').innerHTML = UI.emptyState({
                iconName: 'book', title: 'Belum ada nilai',
                text: 'Nilai akan muncul setelah guru menginput penilaian.',
            });
        } else {
            $('subjectBars').innerHTML = subjects.map((sub) => {
                const avg = sub.average === null ? 0 : Math.round(sub.average);
                return `
                    <div style="margin-bottom:14px">
                        <div class="flex items-center justify-between" style="margin-bottom:6px;gap:8px">
                            <span style="font-size:12.5px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                                ${UI.escapeHtml(sub.name)}
                            </span>
                            <span class="badge no-dot badge-${gradeBadge(sub.grade)}">${sub.grade}</span>
                        </div>
                        <div class="progress ${gradeTone(avg)}"><span style="width:0" data-w="${avg}%"></span></div>
                        <div class="flex justify-between" style="margin-top:4px;font-size:10.5px;color:var(--muted)">
                            <span>Tugas ${sub.assignment_avg === null ? '-' : Math.round(sub.assignment_avg)}</span>
                            <span>Ujian ${sub.exam_avg === null ? '-' : Math.round(sub.exam_avg)}</span>
                            <span class="fw-700" style="color:var(--text)">${avg}</span>
                        </div>
                    </div>`;
            }).join('');

            setTimeout(() => {
                $('subjectBars').querySelectorAll('.progress > span').forEach((el) => {
                    el.style.width = el.dataset.w;
                });
            }, 80);
        }

        // Riwayat nilai
        const scores = data.recent_scores || [];
        $('scoreCount').textContent = `${scores.length} penilaian`;
        if (!scores.length) {
            $('scoreTable').innerHTML = UI.emptyState({
                iconName: 'clipboard', title: 'Belum ada riwayat nilai',
                text: 'Nilai tugas dan ujian yang diinput guru akan tampil di sini.',
            });
            return;
        }

        $('scoreTable').innerHTML = `
            <div class="table-wrap" style="box-shadow:none">
                <table class="data">
                    <thead>
                        <tr><th>Penilaian</th><th>Mata pelajaran</th><th>Jenis</th><th>Tanggal</th><th class="text-right">Nilai</th></tr>
                    </thead>
                    <tbody>
                        ${scores.map((sc) => `
                            <tr>
                                <td><div class="cell-title">${UI.escapeHtml(sc.title)}</div></td>
                                <td>${UI.escapeHtml(sc.subject_name)}</td>
                                <td><span class="tag">${UI.escapeHtml(sc.type_label)}</span></td>
                                <td class="nowrap">${UI.formatDate(sc.score_date)}</td>
                                <td class="text-right">
                                    <b class="tabular">${Number(sc.score)}</b>
                                    <span class="text-muted fs-12">/${Number(sc.max_score)}</span>
                                    <span class="badge no-dot badge-${sc.percent >= 85 ? 'approved' : sc.percent >= 70 ? 'accent' : 'pending'}"
                                          style="margin-left:6px">${Math.round(sc.percent)}</span>
                                </td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
    }

    /* =========================== GURU / ADMIN =========================== */
    function renderManageStats() {
        const students = overview.students || [];
        const avg = overview.class_average;
        const grades = { A: 0, B: 0, C: 0, D: 0, E: 0 };
        students.forEach((s) => { if (s.grade && grades[s.grade] !== undefined) grades[s.grade] += 1; });

        const withScores = students.filter((s) => (s.score_count || 0) > 0).length;

        $('manageStats').innerHTML = [
            { label: 'Rata-rata Kelas', value: avg === null ? 0 : Math.round(avg), icon: 'trending', tone: '' },
            { label: 'Jumlah Siswa', value: students.length, icon: 'users', tone: 'violet' },
            { label: 'Sudah Dinilai', value: withScores, icon: 'checkCircle', tone: 'green' },
            { label: 'Mata Pelajaran', value: (overview.subjects || []).length, icon: 'book', tone: 'amber' },
        ].map((c) => `
            <div class="stat-card" data-tone="${c.tone}">
                <div class="stat-icon">${UI.icon(c.icon)}</div>
                <div class="stat-label">${c.label}</div>
                <div class="stat-value" data-count="${c.value}">0</div>
            </div>`).join('');

        $('manageStats').querySelectorAll('[data-count]').forEach((el, i) => {
            setTimeout(() => UI.countUp(el, Number(el.dataset.count)), i * 80);
        });

        // Donut distribusi predikat
        UI.donutChart($('gradeDonut'), [
            { label: 'Predikat A', value: grades.A, color: '#22c55e' },
            { label: 'Predikat B', value: grades.B, color: '#2563eb' },
            { label: 'Predikat C', value: grades.C, color: '#f5a623' },
            { label: 'Predikat D', value: grades.D, color: '#f97316' },
            { label: 'Predikat E', value: grades.E, color: '#ef4444' },
        ], { centerLabel: 'Siswa', size: 124 });
    }

    async function renderSubjectChart() {
        const holder = $('subjectChart');
        holder.innerHTML = UI.skeletonRows(3);
        try {
            const res = await API.academic.scores({ class_id: classId });
            const scores = res.data.scores || [];
            const map = new Map();
            scores.forEach((s) => {
                const entry = map.get(s.subject_name) || { sum: 0, count: 0 };
                entry.sum += Number(s.percent);
                entry.count += 1;
                map.set(s.subject_name, entry);
            });

            const data = Array.from(map.entries())
                .map(([label, v]) => ({ label: label.split(' ')[0], value: Math.round(v.sum / v.count) }))
                .slice(0, 7);

            if (!data.length) {
                holder.innerHTML = UI.emptyState({
                    iconName: 'chart', title: 'Belum ada nilai',
                    text: 'Input nilai siswa untuk melihat grafik rata-rata per mata pelajaran.',
                });
                return;
            }

            UI.barChart(holder, data, { height: 190, maxValue: 100, grid: true });
        } catch (err) {
            holder.innerHTML = UI.emptyState({ iconName: 'alert', title: 'Gagal memuat', text: err.message });
        }
    }

    function renderStudentsTable() {
        const students = overview.students || [];
        $('studentCount').textContent = `${students.length} siswa`;

        if (!students.length) {
            $('studentsTable').innerHTML = UI.emptyState({
                iconName: 'users', title: 'Belum ada siswa di kelas ini',
                text: 'Tambahkan siswa melalui menu Pengguna.',
            });
            return;
        }

        $('studentsTable').innerHTML = `
            <div class="table-wrap" style="box-shadow:none">
                <table class="data">
                    <thead>
                        <tr>
                            <th>Siswa</th>
                            <th>NIS</th>
                            <th>Penilaian</th>
                            <th>Rata-rata</th>
                            <th>Predikat</th>
                            <th style="text-align:right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${students.map((s) => `
                            <tr data-student="${s.id}">
                                <td>
                                    <div class="cell-main">
                                        ${UI.avatar(s.name, { size: 'sm' })}
                                        <div>
                                            <div class="cell-title">${UI.escapeHtml(s.name)}</div>
                                            <div class="cell-sub">${s.score_count ? 'Data nilai tersedia' : 'Belum dinilai'}</div>
                                        </div>
                                    </div>
                                </td>
                                <td class="nowrap">${UI.escapeHtml(s.identifier || '-')}</td>
                                <td>${s.score_count} penilaian</td>
                                <td><b class="tabular">${s.average === null ? '—' : Math.round(s.average)}</b></td>
                                <td>${s.grade !== '-' ? `<span class="badge no-dot badge-${gradeBadge(s.grade)}">${s.grade}</span>` : '<span class="text-muted">—</span>'}</td>
                                <td>
                                    <div class="row-actions">
                                        <button class="btn btn-soft btn-sm" data-act="detail" type="button">Detail</button>
                                        <button class="btn btn-primary btn-sm" data-act="score" type="button">Input Nilai</button>
                                    </div>
                                </td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
    }

    async function loadManage(showSkeleton = true) {
        if (showSkeleton) {
            $('studentsTable').innerHTML = UI.skeletonRows(4);
            $('manageStats').innerHTML = '';
        }

        try {
            const res = await API.academic.overview({ class_id: classId || undefined });
            overview = res.data;
            classId = overview.class_id || classId;

            // Kelas selector
            const classSelect = $('classSelect');
            const classes = overview.classes || [];
            classSelect.innerHTML = classes.map((c) =>
                `<option value="${c.id}" ${Number(c.id) === Number(classId) ? 'selected' : ''}>${UI.escapeHtml(c.name)}</option>`).join('');

            // Mapel selector
            const subjectSelect = $('subjectSelect');
            const subjects = overview.subjects || [];
            const current = subjectSelect.value;
            subjectSelect.innerHTML = '<option value="">Semua mata pelajaran</option>' +
                subjects.map((s) => `<option value="${s.id}">${UI.escapeHtml(s.name)}</option>`).join('');
            if (current) subjectSelect.value = current;

            const cls = classes.find((c) => Number(c.id) === Number(classId));
            $('classInfo').textContent = cls
                ? `${cls.name} • ${overview.students.length} siswa • rata-rata ${overview.class_average === null ? '-' : overview.class_average}`
                : '';

            renderManageStats();
            renderStudentsTable();
            await renderSubjectChart();
        } catch (err) {
            $('studentsTable').innerHTML = UI.emptyState({
                iconName: 'alert', title: 'Gagal memuat data akademik', text: err.message,
            });
            UI.notify.error(err.message);
        }
    }

    /* ------------------------- Detail siswa ------------------------- */
    async function openStudent(studentId) {
        const { backdrop, close } = UI.modal({
            title: 'Detail Progres Siswa',
            subtitle: 'Memuat data…',
            size: 'lg',
            body: `<div id="sdBody">${UI.skeletonRows(4)}</div>`,
            footer: `<button class="btn btn-ghost" type="button" data-close>Tutup</button>`,
            onMount: (b, c) => b.querySelector('[data-close]').addEventListener('click', () => c()),
        });

        try {
            const res = await API.academic.student(studentId);
            const summary = res.data.summary;
            const s = summary.student || {};

            backdrop.querySelector('.modal-sub').textContent =
                `${s.class_name || '-'} • NIS ${s.identifier || '-'}`;
            backdrop.querySelector('.modal-title').textContent = s.name || 'Detail Siswa';

            const body = backdrop.querySelector('#sdBody');
            body.innerHTML = `
                <div class="flex items-center gap-12" style="margin-bottom:16px">
                    ${UI.avatar(s.name, { size: 'lg' })}
                    <div style="flex:1">
                        <div style="font-size:13px;font-weight:700">${UI.escapeHtml(s.name)}</div>
                        <div class="fs-12 text-muted">${UI.escapeHtml(s.email || '')}</div>
                    </div>
                    <div style="text-align:right">
                        <div class="stat-label">Rata-rata</div>
                        <div style="font-size:22px;font-weight:800">${summary.overall === null ? '—' : Math.round(summary.overall)}</div>
                    </div>
                    <span class="badge no-dot badge-${gradeBadge(summary.grade)}">
                        ${summary.grade}
                    </span>
                </div>

                <div id="sdChart" style="margin-bottom:14px"></div>

                <div class="detail-list" style="margin-bottom:14px">
                    ${(summary.subjects || []).map((sub) => `
                        <div class="detail-row">
                            <span class="k" style="min-width:0;flex:1">${UI.escapeHtml(sub.name)}</span>
                            <span class="v">
                                <span class="badge no-dot badge-${gradeBadge(sub.grade)}">${sub.grade}</span>
                                <b class="tabular" style="margin-left:8px">${sub.average === null ? '—' : Math.round(sub.average)}</b>
                            </span>
                        </div>`).join('') || '<div class="detail-row"><span class="k">Belum ada nilai</span></div>'}
                </div>

                <div class="label" style="margin-bottom:8px">Riwayat penilaian</div>
                <div style="max-height:240px;overflow-y:auto">
                    ${(summary.recent_scores || []).map((sc) => `
                        <div class="list-item" style="margin-bottom:7px;padding:10px 12px">
                            <div class="avatar avatar-sm" data-tone="${sc.percent >= 85 ? 'green' : sc.percent >= 70 ? '' : 'amber'}">
                                ${UI.escapeHtml(sc.type_label === 'Ujian' ? 'U' : 'T')}
                            </div>
                            <div class="list-main">
                                <div class="list-title" style="font-size:12.5px">${UI.escapeHtml(sc.title)}</div>
                                <div class="list-meta">
                                    <span>${UI.escapeHtml(sc.subject_name)}</span>
                                    <span>${UI.formatDate(sc.score_date)}</span>
                                </div>
                            </div>
                            <div class="list-aside">
                                <b class="tabular">${Number(sc.score)}</b>
                                <button class="btn btn-danger-soft btn-sm btn-icon-only" type="button"
                                        data-del="${sc.id}" aria-label="Hapus nilai">${UI.icon('trash')}</button>
                            </div>
                        </div>`).join('') || '<p class="fs-12 text-muted">Belum ada penilaian.</p>'}
                </div>`;

            const trend = (summary.trend || []).map((t) => ({ label: t.label, value: Math.round(t.average) }));
            if (trend.length) {
                UI.lineChart(body.querySelector('#sdChart'), trend, { height: 160, maxValue: 100 });
            }

            body.querySelectorAll('[data-del]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const ok = await UI.confirmDialog({
                        title: 'Hapus nilai?',
                        message: 'Nilai ini akan dihapus permanen dari rekap siswa.',
                        confirmText: 'Ya, hapus', danger: true, iconName: 'trash',
                    });
                    if (!ok) return;
                    try {
                        await API.academic.deleteScore(Number(btn.dataset.del));
                        UI.notify.success('Nilai berhasil dihapus.');
                        close();
                        await loadManage(false);
                    } catch (err) {
                        UI.notify.error(err.message);
                    }
                });
            });
        } catch (err) {
            backdrop.querySelector('#sdBody').innerHTML = UI.emptyState({
                iconName: 'alert', title: 'Gagal memuat detail', text: err.message,
            });
        }
    }

    /* ------------------------- Form nilai ------------------------- */
    function openScoreForm(presetStudentId = null, presetSubjectId = null) {
        const subjects = overview?.subjects || [];
        const students = overview?.students || [];

        if (!subjects.length) {
            UI.notify.warning('Belum ada mata pelajaran yang dapat dinilai.');
            return;
        }

        UI.modal({
            title: 'Input Nilai Siswa',
            subtitle: 'Nilai tugas atau ujian akan masuk ke rekap akademik',
            body: `
                <form id="scoreForm" novalidate>
                    <div class="form-row">
                        <div class="field">
                            <label class="label" for="sf-subject">Mata pelajaran <span class="req">*</span></label>
                            <select class="select" id="sf-subject" name="subject_id">
                                ${subjects.map((s) => `<option value="${s.id}" ${Number(s.id) === Number(presetSubjectId) ? 'selected' : ''}>${UI.escapeHtml(s.name)}</option>`).join('')}
                            </select>
                            <div class="field-error"></div>
                        </div>
                        <div class="field">
                            <label class="label" for="sf-student">Siswa <span class="req">*</span></label>
                            <select class="select" id="sf-student" name="student_id">
                                <option value="">Pilih siswa…</option>
                                ${students.map((s) => `<option value="${s.id}" ${Number(s.id) === Number(presetStudentId) ? 'selected' : ''}>${UI.escapeHtml(s.name)}</option>`).join('')}
                            </select>
                            <div class="field-error"></div>
                        </div>
                    </div>
                    <div class="form-row form-row-3">
                        <div class="field">
                            <label class="label" for="sf-type">Jenis <span class="req">*</span></label>
                            <select class="select" id="sf-type" name="type">
                                <option value="assignment">Tugas</option>
                                <option value="exam">Ujian</option>
                            </select>
                        </div>
                        <div class="field">
                            <label class="label" for="sf-score">Nilai <span class="req">*</span></label>
                            <input class="input" id="sf-score" name="score" type="number" min="0" max="100" step="0.5" placeholder="85">
                            <div class="field-error"></div>
                        </div>
                        <div class="field">
                            <label class="label" for="sf-max">Nilai maksimal</label>
                            <input class="input" id="sf-max" name="max_score" type="number" min="1" value="100">
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="field">
                            <label class="label" for="sf-title">Judul penilaian <span class="req">*</span></label>
                            <input class="input" id="sf-title" name="title" placeholder="Contoh: Tugas Matriks">
                            <div class="field-error"></div>
                        </div>
                        <div class="field">
                            <label class="label" for="sf-date">Tanggal penilaian</label>
                            <input class="input" id="sf-date" name="score_date" type="date" value="${new Date().toISOString().slice(0, 10)}">
                        </div>
                    </div>
                    <div class="field" style="margin-bottom:0">
                        <label class="label" for="sf-weight">Bobot nilai</label>
                        <input class="input" id="sf-weight" name="weight" type="number" min="0.5" step="0.5" value="1">
                        <div class="hint">Ujian umumnya berbobot lebih besar (contoh: 2) dibanding tugas (1).</div>
                    </div>
                </form>`,
            footer: `
                <button class="btn btn-ghost" type="button" data-close>Batal</button>
                <button class="btn btn-primary" type="button" id="saveScore">Simpan Nilai</button>`,
            onMount: (backdrop, close) => {
                const form = backdrop.querySelector('#scoreForm');
                backdrop.querySelector('[data-close]').addEventListener('click', () => close());
                const btn = backdrop.querySelector('#saveScore');

                btn.addEventListener('click', async () => {
                    UI.clearErrors(form);
                    const data = UI.formData(form);
                    let hasError = false;

                    if (!data.student_id) { UI.fieldError(form, 'student_id', 'Pilih siswa.'); hasError = true; }
                    if (!data.title || data.title.trim().length < 3) { UI.fieldError(form, 'title', 'Judul minimal 3 karakter.'); hasError = true; }
                    if (data.score === '' || Number(data.score) < 0 || Number(data.score) > Number(data.max_score || 100)) {
                        UI.fieldError(form, 'score', 'Nilai harus antara 0 dan nilai maksimal.');
                        hasError = true;
                    }
                    if (hasError) return;

                    UI.setLoading(btn, true);
                    try {
                        const res = await API.academic.saveScore({
                            subject_id: Number(data.subject_id),
                            student_id: Number(data.student_id),
                            type: data.type,
                            title: data.title,
                            score: Number(data.score),
                            max_score: Number(data.max_score || 100),
                            weight: Number(data.weight || 1),
                            score_date: data.score_date,
                        });
                        UI.notify.success(res.message);
                        close();
                        await loadManage(false);
                    } catch (err) {
                        UI.setLoading(btn, false);
                        Object.entries(err.errors || {}).forEach(([f, m]) => UI.fieldError(form, f, m));
                        UI.notify.error(err.message);
                    }
                });
            },
        });
    }

    /* ------------------------- Boot ------------------------- */
    async function boot() {
        user = await Layout.init({
            page: 'academic',
            title: 'Progres Akademik',
            roles: ['admin', 'teacher', 'student'],
        });
        if (!user) return;

        if (user.role === 'student') {
            await renderStudent();
            return;
        }

        $('manageView').classList.remove('hidden');
        $('pageTitle').textContent = 'Progres Akademik';
        $('pageSub').textContent = user.role === 'admin'
            ? 'Rekap nilai seluruh kelas dan mata pelajaran.'
            : 'Kelola nilai siswa pada mata pelajaran yang Anda ampu.';
        $('headActions').innerHTML = `
            <button class="btn btn-primary" id="addScoreBtn" type="button">${UI.icon('plus')} Input Nilai</button>`;
        $('addScoreBtn').addEventListener('click', () => openScoreForm());

        $('classSelect').addEventListener('change', (e) => {
            classId = Number(e.target.value);
            loadManage();
        });
        $('subjectSelect').addEventListener('change', () => renderSubjectChart());

        $('studentsTable').addEventListener('click', (e) => {
            const row = e.target.closest('tr[data-student]');
            if (!row) return;
            const id = Number(row.dataset.student);
            const act = e.target.closest('[data-act]')?.dataset.act;
            if (act === 'score') return openScoreForm(id);
            return openStudent(id);
        });

        await loadManage();
        window.addEventListener('rooma:refresh', () => loadManage(false));
    }

    document.addEventListener('DOMContentLoaded', boot);
})();
