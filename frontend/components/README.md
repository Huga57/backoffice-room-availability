# Komponen UI

Komponen antarmuka ROOMA dibuat sebagai **fungsi JavaScript** yang menghasilkan markup,
bukan file HTML terpisah. Dengan begitu tidak ada duplikasi markup antar halaman dan
setiap komponen otomatis konsisten dengan design system di `assets/css/style.css`.

| Komponen | Lokasi | Dipakai untuk |
|---|---|---|
| Sidebar, topbar, bottom nav | `../assets/js/layout.js` | Shell semua halaman (di-render per role) |
| Ikon SVG | `../assets/js/ui.js` → `UI.icon()` | Seluruh ikon antarmuka |
| Toast notifikasi | `UI.toast()` / `UI.notify.*` | Umpan balik sukses/gagal |
| Modal & dialog konfirmasi | `UI.modal()` / `UI.confirmDialog()` | Form CRUD, detail, konfirmasi hapus |
| Grafik | `UI.barChart()`, `UI.lineChart()`, `UI.donutChart()` | Dashboard & progres akademik |
| Skeleton & empty state | `UI.skeletonCards()`, `UI.skeletonRows()`, `UI.emptyState()` | Loading & data kosong |
| Avatar & badge | `UI.avatar()`, `UI.statusBadge()` | Daftar booking, pengguna, ruangan |
| Formatter | `UI.formatDate()`, `UI.num()`, `UI.timeAgo()` | Format tanggal/angka Indonesia |

Cara menambah komponen baru:

1. Tambahkan fungsi di `../assets/js/ui.js` dan kembalikan string HTML
   (selalu bungkus nilai dinamis dengan `UI.escapeHtml()`).
2. Tambahkan gaya di `../assets/css/style.css` memakai variabel CSS yang sudah ada.
3. Pakai di halaman: `holder.innerHTML = UI.namaKomponen(...)`.
