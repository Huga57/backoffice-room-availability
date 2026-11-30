-- ============================================================
--  ROOMA — Migrasi v2
--  Menambah: catatan booking (notes), tabel notifications,
--  dan tabel booking_logs.
--
--  AMAN dijalankan pada database yang sudah berisi data.
--  Cara: phpMyAdmin -> pilih database room_availability -> tab SQL
--        -> tempel isi file ini -> Go.
--  Atau terminal: mysql -u root room_availability < database/migration_v2.sql
-- ============================================================

USE room_availability;

-- 1. Catatan tambahan pada booking --------------------------------
ALTER TABLE bookings
    ADD COLUMN notes TEXT NULL AFTER purpose;

-- 2. Notifikasi ---------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id    INT UNSIGNED NOT NULL,
    type       VARCHAR(30)  NOT NULL DEFAULT 'info',
    title      VARCHAR(120) NOT NULL,
    message    VARCHAR(255) NOT NULL,
    booking_id INT UNSIGNED NULL,
    is_read    TINYINT(1)   NOT NULL DEFAULT 0,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_notif_user (user_id, is_read),
    KEY idx_notif_created (created_at),
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_notif_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Riwayat perubahan status booking -----------------------------
CREATE TABLE IF NOT EXISTS booking_logs (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    booking_id INT UNSIGNED NOT NULL,
    actor_id   INT UNSIGNED NULL,
    actor_name VARCHAR(120) NOT NULL DEFAULT 'Sistem',
    action     VARCHAR(30)  NOT NULL,          -- created / approved / rejected / cancelled
    note       VARCHAR(255) NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_blog_booking (booking_id),
    KEY idx_blog_created (created_at),
    CONSTRAINT fk_blog_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_blog_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
