-- ============================================================
--  ROOMA — Room Availability Management
--  SMK Telkom Purwokerto
--  Schema Database (MySQL / MariaDB)
--
--  CARA IMPORT (phpMyAdmin):
--    1) Buka http://localhost/phpmyadmin
--    2) Tab "Import" -> pilih file ini -> tombol "Impor"/"Go"
--       (database "room_availability" dibuat otomatis oleh skrip ini)
--    3) Setelah selesai, import database/seed.sql untuk data contoh.
--
--  Lewat terminal:  mysql -u root < database/schema.sql
-- ============================================================

DROP DATABASE IF EXISTS room_availability;
CREATE DATABASE room_availability
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE room_availability;

-- ------------------------------------------------------------
-- 1. KELAS
-- ------------------------------------------------------------
CREATE TABLE classes (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name                VARCHAR(60)  NOT NULL,
    level               VARCHAR(10)  NOT NULL DEFAULT 'X',
    homeroom_teacher_id INT UNSIGNED NULL,
    room_id             INT UNSIGNED NULL,
    created_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_class_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 2. PENGGUNA (admin / guru / siswa)
-- ------------------------------------------------------------
CREATE TABLE users (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(150) NOT NULL,
    password      VARCHAR(255) NOT NULL,           -- password_hash()
    role          ENUM('admin','teacher','student') NOT NULL DEFAULT 'student',
    identifier    VARCHAR(40)  NULL,                -- NIP / NIS
    phone         VARCHAR(25)  NULL,
    avatar        VARCHAR(255) NULL,
    class_id      INT UNSIGNED NULL,
    subject_focus VARCHAR(80)  NULL,                -- mata pelajaran yang diampu (guru)
    is_active     TINYINT(1)   NOT NULL DEFAULT 1,
    last_login    DATETIME     NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_role (role),
    KEY idx_users_class (class_id),
    CONSTRAINT fk_users_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE classes
    ADD CONSTRAINT fk_class_teacher FOREIGN KEY (homeroom_teacher_id)
        REFERENCES users(id) ON DELETE SET NULL;

-- ------------------------------------------------------------
-- 3. RUANGAN
-- ------------------------------------------------------------
CREATE TABLE rooms (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    code        VARCHAR(30)  NOT NULL,
    building    VARCHAR(80)  NOT NULL DEFAULT 'Gedung Utama',
    floor       VARCHAR(30)  NOT NULL DEFAULT 'Lantai 1',
    capacity    SMALLINT UNSIGNED NOT NULL DEFAULT 30,
    type        ENUM('classroom','lab','hall','office') NOT NULL DEFAULT 'classroom',
    photo       VARCHAR(255) NULL,
    description TEXT NULL,
    status      ENUM('available','maintenance','inactive') NOT NULL DEFAULT 'available',
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_rooms_code (code),
    KEY idx_rooms_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE classes
    ADD CONSTRAINT fk_class_room FOREIGN KEY (room_id)
        REFERENCES rooms(id) ON DELETE SET NULL;

CREATE TABLE room_facilities (
    id      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    room_id INT UNSIGNED NOT NULL,
    name    VARCHAR(80)  NOT NULL,
    KEY idx_fac_room (room_id),
    CONSTRAINT fk_fac_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 4. PEMINJAMAN (BOOKING)
-- ------------------------------------------------------------
CREATE TABLE bookings (
    id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    room_id          INT UNSIGNED NOT NULL,
    user_id          INT UNSIGNED NOT NULL,
    booking_date     DATE NOT NULL,
    start_time       TIME NOT NULL,
    end_time         TIME NOT NULL,
    purpose          VARCHAR(255) NOT NULL,
    notes            TEXT NULL,
    participants     SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    status           ENUM('pending','approved','rejected','cancelled') NOT NULL DEFAULT 'pending',
    rejection_reason VARCHAR(255) NULL,
    reviewed_by      INT UNSIGNED NULL,
    reviewed_at      DATETIME NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_booking_room_date (room_id, booking_date, status),
    KEY idx_booking_user (user_id),
    KEY idx_booking_status (status),
    CONSTRAINT fk_booking_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
    CONSTRAINT fk_booking_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_booking_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_booking_time CHECK (end_time > start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 4b. NOTIFIKASI
-- ------------------------------------------------------------
CREATE TABLE notifications (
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

-- ------------------------------------------------------------
-- 4c. RIWAYAT STATUS BOOKING
-- ------------------------------------------------------------
CREATE TABLE booking_logs (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    booking_id INT UNSIGNED NOT NULL,
    actor_id   INT UNSIGNED NULL,
    actor_name VARCHAR(120) NOT NULL DEFAULT 'Sistem',
    action     VARCHAR(30)  NOT NULL,
    note       VARCHAR(255) NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_blog_booking (booking_id),
    KEY idx_blog_created (created_at),
    CONSTRAINT fk_blog_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_blog_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 5. AKADEMIK
-- ------------------------------------------------------------
CREATE TABLE subjects (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code       VARCHAR(20)  NOT NULL,
    name       VARCHAR(100) NOT NULL,
    teacher_id INT UNSIGNED NULL,
    class_id   INT UNSIGNED NULL,
    semester   ENUM('Ganjil','Genap') NOT NULL DEFAULT 'Ganjil',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_subject_code (code),
    KEY idx_subject_teacher (teacher_id),
    CONSTRAINT fk_subject_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_subject_class   FOREIGN KEY (class_id)   REFERENCES classes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE scores (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    subject_id INT UNSIGNED NOT NULL,
    student_id INT UNSIGNED NOT NULL,
    type       ENUM('assignment','exam') NOT NULL DEFAULT 'assignment',
    title      VARCHAR(120) NOT NULL,
    score      DECIMAL(5,2) NOT NULL,
    max_score  DECIMAL(5,2) NOT NULL DEFAULT 100,
    weight     DECIMAL(4,2) NOT NULL DEFAULT 1,
    score_date DATE NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_score_student (student_id),
    KEY idx_score_subject (subject_id),
    CONSTRAINT fk_score_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_score_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 6. LOG AKTIVITAS SISTEM
-- ------------------------------------------------------------
CREATE TABLE activity_logs (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     INT UNSIGNED NULL,
    user_name   VARCHAR(120) NOT NULL DEFAULT 'Sistem',
    action      VARCHAR(40)  NOT NULL,
    description VARCHAR(255) NOT NULL,
    ip_address  VARCHAR(45)  NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_log_created (created_at),
    KEY idx_log_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 7. VIEW bantu: rata-rata nilai per siswa per mapel
-- ------------------------------------------------------------
CREATE OR REPLACE VIEW v_student_subject_average AS
SELECT s.student_id,
       s.subject_id,
       ROUND(SUM(s.score / s.max_score * 100 * s.weight) / NULLIF(SUM(s.weight), 0), 2) AS average
FROM scores s
GROUP BY s.student_id, s.subject_id;
