/* ==========================================================================
   ROOMA — API client
   Semua komunikasi ke backend PHP lewat Fetch API.
   ========================================================================== */

const API = (() => {
    const path = window.location.pathname;
    const marker = path.indexOf('/frontend/');
    const root = marker >= 0 ? path.slice(0, marker) : '';
    const BASE = `${root}/backend/api`;

    let csrfToken = sessionStorage.getItem('rooma_csrf') || null;

    class ApiError extends Error {
        constructor(message, status, payload) {
            super(message);
            this.name = 'ApiError';
            this.status = status;
            this.payload = payload || {};
            this.errors = (payload && payload.errors) || {};
        }
    }

    function setToken(token) {
        if (token) {
            csrfToken = token;
            sessionStorage.setItem('rooma_csrf', token);
        }
    }

    async function ensureToken() {
        if (csrfToken) return csrfToken;
        const res = await fetch(`${BASE}/auth.php?action=csrf`, { credentials: 'same-origin' });
        const json = await res.json().catch(() => ({}));
        setToken(json?.data?.csrf_token);
        return csrfToken;
    }

    function buildUrl(endpoint, params) {
        const url = new URL(`${BASE}/${endpoint}`, window.location.origin);
        if (params) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    url.searchParams.set(key, value);
                }
            });
        }
        return url.toString();
    }

    async function handle(res) {
        let json = null;
        try {
            json = await res.json();
        } catch {
            throw new ApiError('Respons server tidak valid. Periksa koneksi ke backend PHP.', res.status);
        }

        if (json && json.data && json.data.csrf_token) {
            setToken(json.data.csrf_token);
        }

        if (!res.ok || json.success === false) {
            if (res.status === 401 && !json.message?.includes('login')) {
                // sesi habis
            }
            throw new ApiError(json.message || 'Terjadi kesalahan.', res.status, json);
        }
        return json;
    }

    async function get(endpoint, params) {
        const res = await fetch(buildUrl(endpoint, params), {
            method: 'GET',
            credentials: 'same-origin',
            headers: { Accept: 'application/json' },
        });
        return handle(res);
    }

    async function post(endpoint, body, params) {
        const token = await ensureToken();
        const res = await fetch(buildUrl(endpoint, params), {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-CSRF-Token': token,
            },
            body: JSON.stringify(body || {}),
        });
        return handle(res);
    }

    /** Upload dengan FormData (foto ruangan). */
    async function upload(endpoint, formData, params) {
        const token = await ensureToken();
        const res = await fetch(buildUrl(endpoint, params), {
            method: 'POST',
            credentials: 'same-origin',
            headers: { Accept: 'application/json', 'X-CSRF-Token': token },
            body: formData,
        });
        return handle(res);
    }

    return {
        BASE,
        ApiError,
        setToken,
        get,
        post,
        upload,
        auth: {
            me: () => get('auth.php?action=me'),
            login: (email, password) => post('auth.php?action=login', { email, password }),
            register: (payload) => post('auth.php?action=register', payload),
            logout: () => post('auth.php?action=logout', {}),
            updateProfile: (payload) => post('auth.php?action=profile', payload),
            changePassword: (payload) => post('auth.php?action=password', payload),
        },
        dashboard: () => get('dashboard.php?action=summary'),
        activities: (params) => get('dashboard.php?action=activities', params),
        rooms: {
            list: (params) => get('rooms.php?action=index', params),
            detail: (id) => get('rooms.php?action=show', { id }),
            availability: (roomId, date) => get('rooms.php?action=availability', { room_id: roomId, date }),
            create: (payload) => post('rooms.php?action=create', payload),
            update: (payload) => post('rooms.php?action=update', payload),
            remove: (id) => post('rooms.php?action=delete', { id }),
        },
        bookings: {
            list: (params) => get('bookings.php?action=index', params),
            detail: (id) => get('bookings.php?action=show', { id }),
            calendar: (params) => get('bookings.php?action=calendar', params),
            create: (payload) => post('bookings.php?action=create', payload),
            cancel: (id) => post('bookings.php?action=cancel', { id }),
            approve: (id) => post('bookings.php?action=approve', { id }),
            reject: (id, reason) => post('bookings.php?action=reject', { id, reason }),
        },
        users: {
            list: (params) => get('users.php?action=index', params),
            meta: () => get('users.php?action=meta'),
            create: (payload) => post('users.php?action=create', payload),
            update: (payload) => post('users.php?action=update', payload),
            toggle: (id) => post('users.php?action=toggle', { id }),
            remove: (id) => post('users.php?action=delete', { id }),
        },
        notifications: {
            list: (params) => get('notifications.php?action=index', params),
            unread: () => get('notifications.php?action=unread'),
            readAll: () => post('notifications.php?action=read-all', {}),
            readOne: (id) => post('notifications.php?action=read', { id }),
        },
        academic: {
            overview: (params) => get('academic.php?action=overview', params),
            student: (id) => get('academic.php?action=student', { student_id: id }),
            scores: (params) => get('academic.php?action=scores', params),
            subjects: () => get('academic.php?action=subjects'),
            saveScore: (payload) => post('academic.php?action=save-score', payload),
            deleteScore: (id) => post('academic.php?action=delete-score', { id }),
        },
    };
})();
