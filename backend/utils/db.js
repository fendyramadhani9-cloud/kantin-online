const { supabase, isConfigured } = require('../config/supabase');

/**
 * Buat error HTTP terstruktur untuk ditangani errorHandler
 */
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/**
 * Pastikan klien Supabase sudah terkonfigurasi
 */
function getDb() {
  if (!isConfigured() || !supabase) {
    throw httpError(503, 'Database Supabase belum dikonfigurasi pada backend/.env');
  }
  return supabase;
}

/**
 * Generator ID unik dengan prefix (contoh: PSN-842910AB)
 */
function genId(prefix) {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

/**
 * Helper paginasi standar
 */
function getPagination(query, defaultSize = 10) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize, 10) || defaultSize));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, from, to };
}

function buildPaginatedResult(items, totalItems, page, pageSize) {
  return {
    items,
    totalItems: totalItems || 0,
    totalPages: Math.max(1, Math.ceil((totalItems || 0) / pageSize)),
    page,
    pageSize
  };
}

/**
 * Mappers dari kolom snake_case PostgreSQL ke format PascalCase/camelCase frontend
 */
const mapKategori = (row) => ({
  ID: row.id,
  NamaKategori: row.nama_kategori
});

const mapKantin = (row) => ({
  ID: row.id,
  NamaKantin: row.nama_kantin,
  Username: row.username,
  Deskripsi: row.deskripsi || '',
  FotoURL: row.foto_url || '',
  Status: row.status,
  CreatedAt: row.created_at
});

const mapMenu = (row) => ({
  ID: row.id,
  KantinID: row.kantin_id,
  KategoriID: row.kategori_id,
  NamaMenu: row.nama_menu,
  Harga: Number(row.harga),
  Stok: Number(row.stok),
  FotoURL: row.foto_url || '',
  Deskripsi: row.deskripsi || '',
  Status: row.status,
  CreatedAt: row.created_at
});

const mapUser = (row) => ({
  ID: row.id,
  Nama: row.nama,
  Email: row.email,
  Kelas: row.kelas || '',
  Role: row.role,
  Status: row.status,
  CreatedAt: row.created_at
});

const mapPesanan = (row, items = []) => ({
  ID: row.id,
  SiswaID: row.siswa_id,
  KantinID: row.kantin_id,
  NamaKantin: row.kantin?.nama_kantin || row.nama_kantin || '',
  NamaSiswa: row.users?.nama || row.nama_siswa || '',
  TotalHarga: Number(row.total_harga),
  MetodeBayar: row.metode_bayar,
  StatusBayar: row.status_bayar,
  StatusPesanan: row.status_pesanan,
  CreatedAt: row.created_at,
  UpdatedAt: row.updated_at,
  items: items.map((item) => ({
    ID: item.id,
    MenuID: item.menu_id,
    NamaMenu: item.nama_menu,
    Harga: Number(item.harga),
    Qty: Number(item.qty),
    Subtotal: Number(item.subtotal)
  }))
});

const mapNotifikasi = (row) => ({
  ID: row.id,
  Pesan: row.pesan,
  Tipe: row.tipe,
  IsRead: Boolean(row.is_read),
  CreatedAt: row.created_at
});

const mapSetting = (row) => ({
  Key: row.key,
  Value: row.value
});

module.exports = {
  httpError,
  getDb,
  genId,
  getPagination,
  buildPaginatedResult,
  mapKategori,
  mapKantin,
  mapMenu,
  mapUser,
  mapPesanan,
  mapNotifikasi,
  mapSetting
};
