/* ==========================================================================
   ROOMA — Logika halaman login & pendaftaran
   ========================================================================== */

(function () {
    const page = document.body.dataset.page;

    /* ----------------------------- LOGIN ----------------------------- */
    if (page === 'login') {
        const form = document.getElementById('loginForm');
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const submitBtn = document.getElementById('submitBtn');
        const titleEl = document.getElementById('authTitle');
        const subEl = document.getElementById('authSub');
        const roleTabs = Array.from(document.querySelectorAll('.role-tab'));
        const params = new URLSearchParams(location.search);

        const ROLE_COPY = {
            admin: {
                title: 'Selamat datang, Admin!',
                sub: 'Masuk untuk mengelola ruangan, pengguna, dan persetujuan booking.',
            },
            teacher: {
                title: 'Selamat datang, Wali Kelas!',
                sub: 'Ajukan peminjaman ruangan dan kelola nilai siswa Anda.',
            },
            student: {
                title: 'Selamat datang, Siswa!',
                sub: 'Pantau ketersediaan ruangan dan progres akademik Anda.',
            },
        };

        function setRole(role) {
            roleTabs.forEach((t) => t.classList.toggle('active', t.dataset.role === role));
            const copy = ROLE_COPY[role] || ROLE_COPY.student;
            if (titleEl) titleEl.textContent = copy.title;
            if (subEl) subEl.textContent = copy.sub;
            history.replaceState(null, '', `login.html?role=${role}`);
        }

        roleTabs.forEach((tab) => tab.addEventListener('click', () => setRole(tab.dataset.role)));
        setRole(params.get('role') || 'admin');

        // Ingat email terakhir
        const savedEmail = localStorage.getItem('rooma_email');
        if (savedEmail) {
            emailInput.value = savedEmail;
            document.getElementById('remember').checked = true;
            passwordInput.focus();
        } else {
            emailInput.focus();
        }

        // Tampilkan / sembunyikan kata sandi
        document.getElementById('togglePassword')?.addEventListener('click', (e) => {
            const btn = e.currentTarget;
            const show = passwordInput.type === 'password';
            passwordInput.type = show ? 'text' : 'password';
            btn.innerHTML = show
                ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:17px;height:17px"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"></path><path d="M10.73 5.08A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a13.2 13.2 0 0 1-1.67 2.68"></path><path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.39-1.61"></path><path d="m2 2 20 20"></path></svg>`
                : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:17px;height:17px"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
            btn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
        });

        // Isi cepat akun demo
        document.querySelectorAll('.demo-row').forEach((row) => {
            row.addEventListener('click', () => {
                emailInput.value = row.dataset.email;
                passwordInput.value = row.dataset.pass;
                const role = row.dataset.role
                    || (row.dataset.email.startsWith('admin')
                        ? 'admin'
                        : row.dataset.email.includes('budi') ? 'teacher' : 'student');
                setRole(role);
                UI.notify.info('Akun demo terisi. Tekan "Masuk" untuk melanjutkan.', 'Akun demo');
                submitBtn.focus();
            });
        });

        document.getElementById('forgotBtn')?.addEventListener('click', () => {
            UI.modal({
                title: 'Lupa kata sandi?',
                size: 'sm',
                body: `<p style="font-size:13px;line-height:1.65;color:var(--text-soft)">
                    Reset kata sandi dilakukan oleh administrator sekolah demi keamanan data.
                    Silakan hubungi admin melalui kantor Tata Usaha atau email
                    <b>admin@admin.smktelkom-pwt.sch.id</b> dengan menyertakan NIS/NIP Anda.</p>`,
                footer: `<button class="btn btn-primary" type="button" data-close>Tutup</button>`,
                onMount: (backdrop, close) => {
                    backdrop.querySelector('[data-close]')?.addEventListener('click', () => close());
                },
            });
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            UI.clearErrors(form);

            const email = emailInput.value.trim();
            const password = passwordInput.value;

            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                UI.fieldError(form, 'email', 'Masukkan email yang valid.');
                emailInput.focus();
                return;
            }
            if (password.length < 1) {
                UI.fieldError(form, 'password', 'Kata sandi wajib diisi.');
                passwordInput.focus();
                return;
            }

            UI.setLoading(submitBtn, true);
            try {
                const res = await API.auth.login(email, password);
                const user = res.data.user;

                if (document.getElementById('remember').checked) {
                    localStorage.setItem('rooma_email', email);
                } else {
                    localStorage.removeItem('rooma_email');
                }

                UI.notify.success(res.message || 'Login berhasil.');
                const next = params.get('next');
                const safeNext = next && /^[a-z-]+\.html$/i.test(next) ? next : null;

                setTimeout(() => {
                    location.replace(safeNext || 'dashboard.html');
                }, 550);
            } catch (err) {
                UI.setLoading(submitBtn, false);
                Object.entries(err.errors || {}).forEach(([field, message]) => {
                    UI.fieldError(form, field, message);
                });
                UI.notify.error(err.message || 'Login gagal.');
            }
        });
    }

    /* ----------------------------- REGISTER ----------------------------- */
    if (page === 'register') {
        const form = document.getElementById('registerForm');
        const submitBtn = document.getElementById('registerBtn');
        const classSelect = document.getElementById('class_id');

        API.auth.me().then((res) => {
            if (res?.data?.user) location.replace('dashboard.html');
        }).catch(() => {});

        // Muat daftar kelas (endpoint publik)
        fetch(`${API.BASE}/auth.php?action=classes`, { credentials: 'same-origin' })
            .then((r) => r.json())
            .then((json) => {
                const classes = json?.data?.classes || [];
                classSelect.innerHTML = '<option value="">Pilih kelas</option>' +
                    classes.map((c) => `<option value="${c.id}">${UI.escapeHtml(c.name)}</option>`).join('');
            })
            .catch(() => {
                classSelect.innerHTML = '<option value="">Kelas belum tersedia</option>';
            });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            UI.clearErrors(form);

            const data = UI.formData(form);
            let hasError = false;

            if (!data.name || data.name.trim().length < 3) {
                UI.fieldError(form, 'name', 'Nama lengkap minimal 3 karakter.');
                hasError = true;
            }
            if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
                UI.fieldError(form, 'email', 'Masukkan email yang valid.');
                hasError = true;
            }
            if (!data.password || data.password.length < 8) {
                UI.fieldError(form, 'password', 'Kata sandi minimal 8 karakter.');
                hasError = true;
            }
            if (data.password !== data.confirm_password) {
                UI.fieldError(form, 'confirm_password', 'Konfirmasi kata sandi tidak sama.');
                hasError = true;
            }
            if (hasError) return;

            UI.setLoading(submitBtn, true);
            try {
                const res = await API.auth.register({
                    name: data.name,
                    email: data.email,
                    password: data.password,
                    confirm_password: data.confirm_password,
                    identifier: data.identifier || '',
                    class_id: data.class_id || 0,
                });
                UI.notify.success(res.message || 'Akun berhasil dibuat.');
                setTimeout(() => location.replace('login.html?role=student'), 900);
            } catch (err) {
                UI.setLoading(submitBtn, false);
                Object.entries(err.errors || {}).forEach(([field, message]) => {
                    UI.fieldError(form, field, message);
                });
                UI.notify.error(err.message || 'Pendaftaran gagal.');
            }
        });
    }

    UI.attachRipple();
})();
