const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const {
  getDb,
  genId,
  httpError,
  getPagination,
  buildPaginatedResult,
  mapKantin,
  mapMenu,
  mapPesanan
} = require('../utils/db');

// Public / Siswa: List kantin aktif
router.get('/', async (req, res, next) => {
  try {
    const db = getDb();
    let query = db
      .from('kantin')
      .select('id, nama_kantin, username, deskripsi, foto_url, status, created_at')
      .eq('status', 'Aktif')
      .order('id', { ascending: true });

    if (req.query.search) {
      const s = String(req.query.search).trim();
      query = query.or(`nama_kantin.ilike.%${s}%,deskripsi.ilike.%${s}%`);
    }

    const { data, error } = await query;
    if (error) throw httpError(500, error.message);

    res.json({ success: true, data: (data || []).map(mapKantin) });
  } catch (error) {
    next(error);
  }
});

// Kantin Dashboard
router.get('/dashboard', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const kantinId = req.user.id;

    const [{ count: totalMenu, error: menuErr }, { data: orders, error: ordErr }] = await Promise.all([
      db.from('menu').select('id', { count: 'exact', head: true }).eq('kantin_id', kantinId),
      db
        .from('pesanan')
        .select('id, siswa_id, kantin_id, total_harga, metode_bayar, status_bayar, status_pesanan, created_at, updated_at, users(nama), detail_pesanan(id, menu_id, nama_menu, harga, qty, subtotal)')
        .eq('kantin_id', kantinId)
        .order('created_at', { ascending: false })
    ]);

    if (menuErr) throw httpError(500, menuErr.message);
    if (ordErr) throw httpError(500, ordErr.message);

    const list = orders || [];
    const pesananMenunggu = list.filter((o) => o.status_pesanan === 'Menunggu Konfirmasi').length;
    const pesananDiproses = list.filter((o) => o.status_pesanan === 'Diproses').length;
    const pesananSiap = list.filter((o) => o.status_pesanan === 'Siap Diambil').length;
    const totalPendapatan = list
      .filter((o) => o.status_bayar === 'Lunas')
      .reduce((acc, o) => acc + Number(o.total_harga), 0);

    res.json({
      success: true,
      data: {
        totalMenu: totalMenu || 0,
        pesananMenunggu,
        pesananDiproses,
        pesananSiap,
        totalPendapatan,
        pesananTerbaru: list.slice(0, 10).map((o) => mapPesanan(o, o.detail_pesanan || []))
      }
    });
  } catch (error) {
    next(error);
  }
});

// Kantin Profile
router.get('/profile', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('kantin')
      .select('id, nama_kantin, username, deskripsi, foto_url, status, created_at')
      .eq('id', req.user.id)
      .single();

    if (error) throw httpError(404, 'Profil kantin tidak ditemukan.');
    res.json({ success: true, data: mapKantin(data) });
  } catch (error) {
    next(error);
  }
});

router.put('/profile', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { namaKantin, deskripsi, foto } = req.body;
    const updates = {};
    if (namaKantin !== undefined) updates.nama_kantin = String(namaKantin).trim();
    if (deskripsi !== undefined) updates.deskripsi = String(deskripsi).trim();
    if (foto !== undefined) updates.foto_url = String(foto).trim();

    const { data, error } = await db
      .from('kantin')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, nama_kantin, username, deskripsi, foto_url, status, created_at')
      .single();

    if (error) throw httpError(500, error.message);
    res.json({ success: true, message: 'Profil kantin berhasil diperbarui', data: mapKantin(data) });
  } catch (error) {
    next(error);
  }
});

// Kantin Menu Management
router.get('/menus', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { page, pageSize, from, to } = getPagination(req.query, 8);
    let query = db
      .from('menu')
      .select('*', { count: 'exact' })
      .eq('kantin_id', req.user.id)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (req.query.search) {
      query = query.ilike('nama_menu', `%${String(req.query.search).trim()}%`);
    }

    const { data, count, error } = await query;
    if (error) throw httpError(500, error.message);

    res.json({
      success: true,
      data: buildPaginatedResult((data || []).map(mapMenu), count, page, pageSize)
    });
  } catch (error) {
    next(error);
  }
});

router.post('/menus', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { namaMenu, kategoriId, harga, stok, deskripsi, fotoBase64 } = req.body;
    if (!namaMenu || harga === undefined || stok === undefined) {
      throw httpError(400, 'Nama menu, harga, dan stok wajib diisi.');
    }

    const numHarga = Number(harga);
    const numStok = parseInt(stok, 10);
    if (numHarga < 0 || numStok < 0) {
      throw httpError(400, 'Harga dan stok tidak boleh negatif.');
    }

    const newMenu = {
      id: genId('MNU'),
      kantin_id: req.user.id,
      kategori_id: kategoriId || null,
      nama_menu: String(namaMenu).trim(),
      harga: numHarga,
      stok: numStok,
      deskripsi: String(deskripsi || '').trim(),
      foto_url: fotoBase64 ? String(fotoBase64) : '',
      status: numStok > 0 ? 'Tersedia' : 'Habis'
    };

    const { data, error } = await db.from('menu').insert(newMenu).select('*').single();
    if (error) throw httpError(500, error.message);

    res.status(201).json({ success: true, message: 'Menu berhasil ditambahkan', data: mapMenu(data) });
  } catch (error) {
    next(error);
  }
});

router.put('/menus/:id', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { namaMenu, kategoriId, harga, stok, deskripsi, fotoBase64 } = req.body;
    const updates = {};
    if (namaMenu !== undefined) updates.nama_menu = String(namaMenu).trim();
    if (kategoriId !== undefined) updates.kategori_id = kategoriId || null;
    if (harga !== undefined) updates.harga = Math.max(0, Number(harga));
    if (stok !== undefined) {
      updates.stok = Math.max(0, parseInt(stok, 10));
      updates.status = updates.stok > 0 ? 'Tersedia' : 'Habis';
    }
    if (deskripsi !== undefined) updates.deskripsi = String(deskripsi).trim();
    if (fotoBase64) updates.foto_url = String(fotoBase64);

    const { data, error } = await db
      .from('menu')
      .update(updates)
      .eq('id', req.params.id)
      .eq('kantin_id', req.user.id)
      .select('*')
      .single();

    if (error) throw httpError(404, 'Menu tidak ditemukan atau bukan milik kantin ini.');
    res.json({ success: true, message: 'Menu berhasil diperbarui', data: mapMenu(data) });
  } catch (error) {
    next(error);
  }
});

router.patch('/menus/:id/status', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const status = req.body.status === 'Habis' ? 'Habis' : 'Tersedia';
    const { data, error } = await db
      .from('menu')
      .update({ status })
      .eq('id', req.params.id)
      .eq('kantin_id', req.user.id)
      .select('*')
      .single();

    if (error) throw httpError(404, 'Menu tidak ditemukan.');
    res.json({ success: true, message: 'Status menu berhasil diperbarui', data: mapMenu(data) });
  } catch (error) {
    next(error);
  }
});

router.delete('/menus/:id', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { error } = await db
      .from('menu')
      .delete()
      .eq('id', req.params.id)
      .eq('kantin_id', req.user.id);

    if (error) throw httpError(500, error.message);
    res.json({ success: true, message: 'Menu berhasil dihapus' });
  } catch (error) {
    next(error);
  }
});

// Kantin Orders
router.get('/orders', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { page, pageSize, from, to } = getPagination(req.query, 20);
    let query = db
      .from('pesanan')
      .select('id, siswa_id, kantin_id, total_harga, metode_bayar, status_bayar, status_pesanan, created_at, updated_at, users(nama), detail_pesanan(id, menu_id, nama_menu, harga, qty, subtotal)', { count: 'exact' })
      .eq('kantin_id', req.user.id)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (req.query.status) {
      query = query.eq('status_pesanan', String(req.query.status).trim());
    }

    const { data, count, error } = await query;
    if (error) throw httpError(500, error.message);

    const items = (data || []).map((row) => mapPesanan(row, row.detail_pesanan || []));
    res.json({ success: true, data: buildPaginatedResult(items, count, page, pageSize) });
  } catch (error) {
    next(error);
  }
});

router.post('/orders/:id/confirm-payment', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const pesananId = req.params.id;

    const { data: order, error: findErr } = await db
      .from('pesanan')
      .select('id, kantin_id, siswa_id')
      .eq('id', pesananId)
      .eq('kantin_id', req.user.id)
      .single();

    if (findErr || !order) throw httpError(404, 'Pesanan tidak ditemukan.');

    const now = new Date().toISOString();
    await Promise.all([
      db.from('pesanan').update({ status_bayar: 'Lunas', updated_at: now }).eq('id', pesananId),
      db.from('pembayaran').update({ status_bayar: 'Lunas', confirmed_by: req.user.id, confirmed_at: now }).eq('pesanan_id', pesananId),
      db.from('qris').update({ status: 'Lunas' }).eq('pesanan_id', pesananId),
      db.from('notifikasi').insert({
        id: genId('NTF'),
        user_id: order.siswa_id,
        user_role: 'siswa',
        pesan: `Pembayaran pesanan ${pesananId} telah dikonfirmasi lunas oleh kantin.`,
        tipe: 'success'
      })
    ]);

    res.json({ success: true, message: 'Pembayaran berhasil dikonfirmasi' });
  } catch (error) {
    next(error);
  }
});

router.patch('/orders/:id/status', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    const pesananId = req.params.id;
    const { status } = req.body;
    const allowed = ['Menunggu Konfirmasi', 'Diproses', 'Siap Diambil', 'Selesai', 'Dibatalkan'];
    if (!allowed.includes(status)) throw httpError(400, 'Status pesanan tidak valid.');

    const { data: order, error } = await db
      .from('pesanan')
      .update({ status_pesanan: status, updated_at: new Date().toISOString() })
      .eq('id', pesananId)
      .eq('kantin_id', req.user.id)
      .select('id, siswa_id, kantin_id')
      .single();

    if (error || !order) throw httpError(404, 'Pesanan tidak ditemukan.');

    await Promise.all([
      db.from('riwayat').insert({
        id: genId('RWY'),
        pesanan_id: pesananId,
        siswa_id: order.siswa_id,
        kantin_id: order.kantin_id,
        status
      }),
      db.from('notifikasi').insert({
        id: genId('NTF'),
        user_id: order.siswa_id,
        user_role: 'siswa',
        pesan: `Status pesanan ${pesananId} diperbarui menjadi: ${status}.`,
        tipe: status === 'Dibatalkan' ? 'warning' : 'info'
      })
    ]);

    res.json({ success: true, message: 'Status pesanan berhasil diperbarui' });
  } catch (error) {
    next(error);
  }
});

// Kantin Sales Reports
router.get('/reports', verifyToken, requireRole(['kantin']), async (req, res, next) => {
  try {
    const db = getDb();
    let query = db
      .from('pesanan')
      .select('id, siswa_id, kantin_id, total_harga, metode_bayar, status_bayar, status_pesanan, created_at, users(nama), detail_pesanan(id, menu_id, nama_menu, harga, qty, subtotal)')
      .eq('kantin_id', req.user.id)
      .eq('status_bayar', 'Lunas')
      .order('created_at', { ascending: false });

    if (req.query.startDate) query = query.gte('created_at', `${req.query.startDate}T00:00:00.000Z`);
    if (req.query.endDate) query = query.lte('created_at', `${req.query.endDate}T23:59:59.999Z`);

    const { data, error } = await query;
    if (error) throw httpError(500, error.message);

    const list = data || [];
    const totalPendapatan = list.reduce((sum, r) => sum + Number(r.total_harga), 0);
    const byDate = {};
    for (const row of list) {
      const tgl = String(row.created_at).slice(0, 10);
      byDate[tgl] = (byDate[tgl] || 0) + Number(row.total_harga);
    }

    res.json({
      success: true,
      data: {
        totalPendapatan,
        totalTransaksi: list.length,
        grafik: Object.entries(byDate)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([tanggal, total]) => ({ tanggal, total })),
        transaksi: list.map((r) => mapPesanan(r, r.detail_pesanan || []))
      }
    });
  } catch (error) {
    next(error);
  }
});

// Admin: Manage Kantin
router.get('/all', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('kantin')
      .select('id, nama_kantin, username, deskripsi, foto_url, status, created_at')
      .order('id', { ascending: true });

    if (error) throw httpError(500, error.message);
    res.json({ success: true, data: (data || []).map(mapKantin) });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/create', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { namaKantin, username, password, deskripsi } = req.body;
    if (!namaKantin || !username || !password) {
      throw httpError(400, 'Nama kantin, username, dan password wajib diisi.');
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const { data, error } = await db
      .from('kantin')
      .insert({
        id: genId('KTN'),
        nama_kantin: String(namaKantin).trim(),
        username: String(username).trim(),
        password: hashedPassword,
        deskripsi: String(deskripsi || '').trim(),
        status: 'Aktif'
      })
      .select('id, nama_kantin, username, deskripsi, foto_url, status, created_at')
      .single();

    if (error) throw httpError(400, error.message);
    res.status(201).json({ success: true, message: 'Kantin berhasil ditambahkan', data: mapKantin(data) });
  } catch (error) {
    next(error);
  }
});

router.put('/admin/:id', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { namaKantin, deskripsi, status } = req.body;
    const updates = {};
    if (namaKantin !== undefined) updates.nama_kantin = String(namaKantin).trim();
    if (deskripsi !== undefined) updates.deskripsi = String(deskripsi).trim();
    if (status !== undefined) updates.status = status;

    const { data, error } = await db
      .from('kantin')
      .update(updates)
      .eq('id', req.params.id)
      .select('id, nama_kantin, username, deskripsi, foto_url, status, created_at')
      .single();

    if (error) throw httpError(404, 'Kantin tidak ditemukan.');
    res.json({ success: true, message: 'Kantin berhasil diperbarui', data: mapKantin(data) });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/:id/reset-password', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      throw httpError(400, 'Password baru minimal 6 karakter.');
    }

    const hashedPassword = await bcrypt.hash(String(newPassword), 10);
    const { error } = await db
      .from('kantin')
      .update({ password: hashedPassword })
      .eq('id', req.params.id);

    if (error) throw httpError(500, error.message);
    res.json({ success: true, message: 'Password kantin berhasil direset' });
  } catch (error) {
    next(error);
  }
});

router.delete('/admin/:id', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { error } = await db.from('kantin').delete().eq('id', req.params.id);
    if (error) throw httpError(500, error.message);
    res.json({ success: true, message: 'Kantin berhasil dihapus' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
