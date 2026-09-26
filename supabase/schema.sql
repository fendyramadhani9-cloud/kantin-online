-- =====================================================================
-- KANTIN DIGITAL SMK NEGERI 1 BANYUMAS
-- Database Schema: Supabase PostgreSQL
-- Architect: Bayu (Security + Database Engineer)
-- =====================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS & CONSTANTS
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('siswa', 'kantin', 'admin');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE status_aktif AS ENUM ('Aktif', 'Nonaktif');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE status_menu AS ENUM ('Tersedia', 'Habis');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE metode_pembayaran AS ENUM ('QRIS', 'Tunai');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE status_bayar AS ENUM ('Menunggu Pembayaran', 'Lunas', 'Gagal');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE status_pesanan AS ENUM ('Menunggu Konfirmasi', 'Diproses', 'Siap Diambil', 'Selesai', 'Dibatalkan');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE tipe_notifikasi AS ENUM ('info', 'success', 'warning', 'error');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 3. TABEL: USERS (Siswa & Admin)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(32) PRIMARY KEY,
    nama VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    kelas VARCHAR(50) DEFAULT '',
    kode VARCHAR(50) DEFAULT '',
    role user_role NOT NULL DEFAULT 'siswa',
    status status_aktif NOT NULL DEFAULT 'Aktif',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. TABEL: KANTIN (Mitra Penjual)
CREATE TABLE IF NOT EXISTS kantin (
    id VARCHAR(32) PRIMARY KEY,
    nama_kantin VARCHAR(150) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    deskripsi TEXT DEFAULT '',
    foto_url TEXT DEFAULT '',
    status status_aktif NOT NULL DEFAULT 'Aktif',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. TABEL: KATEGORI
CREATE TABLE IF NOT EXISTS kategori (
    id VARCHAR(32) PRIMARY KEY,
    nama_kategori VARCHAR(100) NOT NULL
);

-- 6. TABEL: MENU
CREATE TABLE IF NOT EXISTS menu (
    id VARCHAR(32) PRIMARY KEY,
    kantin_id VARCHAR(32) NOT NULL REFERENCES kantin(id) ON DELETE CASCADE,
    kategori_id VARCHAR(32) REFERENCES kategori(id) ON DELETE SET NULL,
    nama_menu VARCHAR(150) NOT NULL,
    harga NUMERIC(12,2) NOT NULL CHECK (harga >= 0),
    stok INT NOT NULL DEFAULT 0 CHECK (stok >= 0),
    foto_url TEXT DEFAULT '',
    deskripsi TEXT DEFAULT '',
    status status_menu NOT NULL DEFAULT 'Tersedia',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. TABEL: PESANAN
CREATE TABLE IF NOT EXISTS pesanan (
    id VARCHAR(32) PRIMARY KEY,
    siswa_id VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    kantin_id VARCHAR(32) NOT NULL REFERENCES kantin(id) ON DELETE RESTRICT,
    total_harga NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_harga >= 0),
    metode_bayar metode_pembayaran NOT NULL DEFAULT 'Tunai',
    status_bayar status_bayar NOT NULL DEFAULT 'Menunggu Pembayaran',
    status_pesanan status_pesanan NOT NULL DEFAULT 'Menunggu Konfirmasi',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. TABEL: DETAIL_PESANAN
CREATE TABLE IF NOT EXISTS detail_pesanan (
    id VARCHAR(32) PRIMARY KEY,
    pesanan_id VARCHAR(32) NOT NULL REFERENCES pesanan(id) ON DELETE CASCADE,
    menu_id VARCHAR(32) REFERENCES menu(id) ON DELETE SET NULL,
    nama_menu VARCHAR(150) NOT NULL,
    harga NUMERIC(12,2) NOT NULL CHECK (harga >= 0),
    qty INT NOT NULL CHECK (qty > 0),
    subtotal NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0)
);

-- 9. TABEL: PEMBAYARAN
CREATE TABLE IF NOT EXISTS pembayaran (
    id VARCHAR(32) PRIMARY KEY,
    pesanan_id VARCHAR(32) NOT NULL REFERENCES pesanan(id) ON DELETE CASCADE,
    metode_bayar metode_pembayaran NOT NULL,
    jumlah NUMERIC(12,2) NOT NULL CHECK (jumlah >= 0),
    status_bayar status_bayar NOT NULL DEFAULT 'Menunggu Pembayaran',
    confirmed_by VARCHAR(32) DEFAULT '',
    confirmed_at TIMESTAMPTZ,
    gateway_transaction_id VARCHAR(100) DEFAULT '',
    gateway_response JSONB DEFAULT '{}'::jsonb
);

-- 10. TABEL: QRIS
CREATE TABLE IF NOT EXISTS qris (
    id VARCHAR(32) PRIMARY KEY,
    pesanan_id VARCHAR(32) NOT NULL REFERENCES pesanan(id) ON DELETE CASCADE,
    qr_string TEXT NOT NULL,
    jumlah NUMERIC(12,2) NOT NULL CHECK (jumlah >= 0),
    status VARCHAR(50) NOT NULL DEFAULT 'Aktif',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expired_at TIMESTAMPTZ NOT NULL
);

-- 11. TABEL: RIWAYAT
CREATE TABLE IF NOT EXISTS riwayat (
    id VARCHAR(32) PRIMARY KEY,
    pesanan_id VARCHAR(32) NOT NULL REFERENCES pesanan(id) ON DELETE CASCADE,
    siswa_id VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kantin_id VARCHAR(32) NOT NULL REFERENCES kantin(id) ON DELETE CASCADE,
    status status_pesanan NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. TABEL: FAVORIT
CREATE TABLE IF NOT EXISTS favorit (
    id VARCHAR(32) PRIMARY KEY,
    siswa_id VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    menu_id VARCHAR(32) NOT NULL REFERENCES menu(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_favorit UNIQUE (siswa_id, menu_id)
);

-- 13. TABEL: NOTIFIKASI
CREATE TABLE IF NOT EXISTS notifikasi (
    id VARCHAR(32) PRIMARY KEY,
    user_id VARCHAR(32) NOT NULL,
    user_role user_role NOT NULL,
    pesan TEXT NOT NULL,
    tipe tipe_notifikasi NOT NULL DEFAULT 'info',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. TABEL: SETTING
CREATE TABLE IF NOT EXISTS setting (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL
);

-- 15. TABEL: LOG_ACTIVITY
CREATE TABLE IF NOT EXISTS log_activity (
    id VARCHAR(32) PRIMARY KEY,
    user_id VARCHAR(32) NOT NULL,
    role VARCHAR(50) NOT NULL,
    aksi TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. TABEL: DASHBOARD_CACHE
CREATE TABLE IF NOT EXISTS dashboard_cache (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. INDEXES UNTUK OPTIMASI PERFORMA
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_kantin_username ON kantin(username);
CREATE INDEX IF NOT EXISTS idx_menu_kantin ON menu(kantin_id);
CREATE INDEX IF NOT EXISTS idx_menu_kategori ON menu(kategori_id);
CREATE INDEX IF NOT EXISTS idx_pesanan_siswa ON pesanan(siswa_id);
CREATE INDEX IF NOT EXISTS idx_pesanan_kantin ON pesanan(kantin_id);
CREATE INDEX IF NOT EXISTS idx_pesanan_status ON pesanan(status_pesanan);
CREATE INDEX IF NOT EXISTS idx_detail_pesanan_pesanan ON detail_pesanan(pesanan_id);
CREATE INDEX IF NOT EXISTS idx_notifikasi_user ON notifikasi(user_id);
CREATE INDEX IF NOT EXISTS idx_riwayat_pesanan ON riwayat(pesanan_id);
