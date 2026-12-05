const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const {
  getDb,
  genId,
  httpError,
  getPagination,
  buildPaginatedResult,
  mapPesanan
} = require('../utils/db');

// Checkout order secara atomik lewat RPC PostgreSQL
router.post('/checkout', verifyToken, requireRole(['siswa']), async (req, res, next) => {
  try {
    const db = getDb();
    const { kantinId, cartItems, metodeBayar } = req.body;
    if (!kantinId || !Array.isArray(cartItems) || cartItems.length === 0) {
      throw httpError(400, 'Kantin dan item keranjang wajib diisi.');
    }

    const metode = metodeBayar === 'QRIS' ? 'QRIS' : 'Tunai';
    const pesananId = genId('PSN');
    const normalizedItems = cartItems.map((item) => ({
      menuId: item.menuId || item.id || item.ID,
      qty: Number(item.qty || item.Qty || 1)
    }));

    const { data, error } = await db.rpc('checkout_pesanan_atomic', {
      p_pesanan_id: pesananId,
      p_siswa_id: req.user.id,
      p_kantin_id: kantinId,
      p_metode_bayar: metode,
      p_items: normalizedItems
    });

    if (error) throw httpError(400, error.message);

    await db.from('notifikasi').insert({
      id: genId('NTF'),
      user_id: kantinId,
      user_role: 'kantin',
      pesan: `Pesanan baru ${pesananId} masuk (${metode}).`,
      tipe: 'info'
    });

    res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat',
      data
    });
  } catch (error) {
    next(error);
  }
});

// Student order history
router.get('/history', verifyToken, requireRole(['siswa']), async (req, res, next) => {
  try {
    const db = getDb();
    const { page, pageSize, from, to } = getPagination(req.query, 10);

    const { data, count, error } = await db
      .from('pesanan')
      .select('id, siswa_id, kantin_id, total_harga, metode_bayar, status_bayar, status_pesanan, created_at, updated_at, kantin(nama_kantin), detail_pesanan(id, menu_id, nama_menu, harga, qty, subtotal)', { count: 'exact' })
      .eq('siswa_id', req.user.id)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw httpError(500, error.message);

    const items = (data || []).map((row) => mapPesanan(row, row.detail_pesanan || []));
    res.json({ success: true, data: buildPaginatedResult(items, count, page, pageSize) });
  } catch (error) {
    next(error);
  }
});

// Order detail
router.get('/:id', verifyToken, async (req, res, next) => {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('pesanan')
      .select('id, siswa_id, kantin_id, total_harga, metode_bayar, status_bayar, status_pesanan, created_at, updated_at, users(nama), kantin(nama_kantin), detail_pesanan(id, menu_id, nama_menu, harga, qty, subtotal)')
      .eq('id', req.params.id)
      .single();

    if (error || !data) throw httpError(404, 'Pesanan tidak ditemukan.');

    if (req.user.role === 'siswa' && data.siswa_id !== req.user.id) {
      throw httpError(403, 'Anda tidak berhak melihat pesanan ini.');
    }
    if (req.user.role === 'kantin' && data.kantin_id !== req.user.id) {
      throw httpError(403, 'Pesanan ini bukan milik kantin Anda.');
    }

    const mapped = mapPesanan(data, data.detail_pesanan || []);
    res.json({
      success: true,
      data: {
        pesanan: mapped,
        items: mapped.items,
        namaSiswa: mapped.NamaSiswa,
        namaKantin: mapped.NamaKantin
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
