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

-- 18. ATOMIC CHECKOUT RPC (Mencegah race condition / stok minus)
CREATE OR REPLACE FUNCTION checkout_pesanan_atomic(
    p_pesanan_id VARCHAR(32),
    p_siswa_id VARCHAR(32),
    p_kantin_id VARCHAR(32),
    p_metode_bayar metode_pembayaran,
    p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_item JSONB;
    v_menu RECORD;
    v_qty INT;
    v_subtotal NUMERIC(12,2);
    v_total NUMERIC(12,2) := 0;
    v_detail_id VARCHAR(32);
    v_pay_id VARCHAR(32);
    v_qris_id VARCHAR(32);
    v_idx INT := 0;
BEGIN
    IF jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Keranjang belanja kosong';
    END IF;

    -- Hitung total & kunci baris menu secara atomik
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_qty := COALESCE((v_item->>'qty')::INT, 0);
        IF v_qty <= 0 THEN
            RAISE EXCEPTION 'Jumlah item harus lebih dari 0';
        END IF;

        SELECT id, kantin_id, nama_menu, harga, stok, status
        INTO v_menu
        FROM menu
        WHERE id = (v_item->>'menuId')
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Menu % tidak ditemukan', (v_item->>'menuId');
        END IF;

        IF v_menu.kantin_id <> p_kantin_id THEN
            RAISE EXCEPTION 'Menu % bukan milik kantin yang dipilih', v_menu.nama_menu;
        END IF;

        IF v_menu.status <> 'Tersedia' OR v_menu.stok < v_qty THEN
            RAISE EXCEPTION 'Stok menu % tidak mencukupi (tersisa %)', v_menu.nama_menu, v_menu.stok;
        END IF;

        v_subtotal := v_menu.harga * v_qty;
        v_total := v_total + v_subtotal;
    END LOOP;

    -- Buat header pesanan
    INSERT INTO pesanan (id, siswa_id, kantin_id, total_harga, metode_bayar, status_bayar, status_pesanan)
    VALUES (p_pesanan_id, p_siswa_id, p_kantin_id, v_total, p_metode_bayar, 'Menunggu Pembayaran', 'Menunggu Konfirmasi');

    -- Insert detail & kurangi stok
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_idx := v_idx + 1;
        v_qty := (v_item->>'qty')::INT;

        SELECT id, nama_menu, harga, stok
        INTO v_menu
        FROM menu
        WHERE id = (v_item->>'menuId');

        v_detail_id := p_pesanan_id || '-D' || v_idx;
        v_subtotal := v_menu.harga * v_qty;

        INSERT INTO detail_pesanan (id, pesanan_id, menu_id, nama_menu, harga, qty, subtotal)
        VALUES (v_detail_id, p_pesanan_id, v_menu.id, v_menu.nama_menu, v_menu.harga, v_qty, v_subtotal);

        UPDATE menu
        SET stok = stok - v_qty,
            status = CASE WHEN stok - v_qty <= 0 THEN 'Habis'::status_menu ELSE status END
        WHERE id = v_menu.id;
    END LOOP;

    -- Record pembayaran awal
    v_pay_id := 'PAY-' || substring(p_pesanan_id from 5);
    INSERT INTO pembayaran (id, pesanan_id, metode_bayar, jumlah, status_bayar)
    VALUES (v_pay_id, p_pesanan_id, p_metode_bayar, v_total, 'Menunggu Pembayaran');

    -- Jika QRIS, buat record QRIS
    IF p_metode_bayar = 'QRIS' THEN
        v_qris_id := 'QRS-' || substring(p_pesanan_id from 5);
        INSERT INTO qris (id, pesanan_id, qr_string, jumlah, status, expired_at)
        VALUES (
            v_qris_id,
            p_pesanan_id,
            'KSO|' || p_pesanan_id || '|' || v_total::TEXT || '|' || EXTRACT(EPOCH FROM NOW())::BIGINT::TEXT,
            v_total,
            'Aktif',
            NOW() + INTERVAL '15 minutes'
        );
    END IF;

    RETURN jsonb_build_object(
        'pesananId', p_pesanan_id,
        'totalHarga', v_total,
        'metodeBayar', p_metode_bayar
    );
END;
$$;

-- 19. ROW LEVEL SECURITY (RLS)
-- Backend Express memakai SERVICE_ROLE_KEY; RLS melindungi akses langsung via ANON_KEY.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantin ENABLE ROW LEVEL SECURITY;
ALTER TABLE kategori ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu ENABLE ROW LEVEL SECURITY;
ALTER TABLE pesanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE detail_pesanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE pembayaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE qris ENABLE ROW LEVEL SECURITY;
ALTER TABLE riwayat ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorit ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifikasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE setting ENABLE ROW LEVEL SECURITY;
ALTER TABLE log_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE dashboard_cache ENABLE ROW LEVEL SECURITY;

-- Kebijakan baca publik hanya untuk katalog non-sensitif
DROP POLICY IF EXISTS public_read_kategori ON kategori;
CREATE POLICY public_read_kategori ON kategori FOR SELECT USING (true);

DROP POLICY IF EXISTS public_read_kantin_aktif ON kantin;
CREATE POLICY public_read_kantin_aktif ON kantin FOR SELECT USING (status = 'Aktif');

DROP POLICY IF EXISTS public_read_menu ON menu;
CREATE POLICY public_read_menu ON menu FOR SELECT USING (true);
