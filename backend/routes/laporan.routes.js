const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const { getDb, httpError } = require('../utils/db');

async function buildAdminSummary(db) {
  const [
    { count: totalSiswa, error: e1 },
    { count: totalKantin, error: e2 },
    { count: totalMenu, error: e3 },
    { data: paidOrders, error: e4 },
    { count: totalPesanan, error: e5 }
  ] = await Promise.all([
    db.from('users').select('id', { count: 'exact', head: true }).eq('role', 'siswa'),
    db.from('kantin').select('id', { count: 'exact', head: true }),
    db.from('menu').select('id', { count: 'exact', head: true }),
    db.from('pesanan').select('total_harga, created_at').eq('status_bayar', 'Lunas'),
    db.from('pesanan').select('id', { count: 'exact', head: true })
  ]);

  if (e1 || e2 || e3 || e4 || e5) {
    throw httpError(500, (e1 || e2 || e3 || e4 || e5).message);
  }

  const orders = paidOrders || [];
  const totalPendapatan = orders.reduce((sum, row) => sum + Number(row.total_harga), 0);

  const byDate = {};
  for (const o of orders) {
    const tgl = String(o.created_at).slice(0, 10);
    byDate[tgl] = (byDate[tgl] || 0) + Number(o.total_harga);
  }

  const grafik = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([tanggal, total]) => ({ tanggal, total }));

  return {
    totalSiswa: totalSiswa || 0,
    totalKantin: totalKantin || 0,
    totalMenu: totalMenu || 0,
    totalPesanan: totalPesanan || 0,
    totalPendapatan,
    grafik
  };
}

// Admin Dashboard Summary
router.get('/admin/dashboard', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const summary = await buildAdminSummary(db);
    res.json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
});

// Admin Statistics
router.get('/admin/statistics', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const summary = await buildAdminSummary(db);
    res.json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
});

// Export CSV (kompatibel Excel)
router.get('/admin/export-excel', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('pesanan')
      .select('id, siswa_id, kantin_id, total_harga, metode_bayar, status_bayar, status_pesanan, created_at')
      .order('created_at', { ascending: false });

    if (error) throw httpError(500, error.message);

    const header = 'ID,SiswaID,KantinID,TotalHarga,MetodeBayar,StatusBayar,StatusPesanan,CreatedAt';
    const rows = (data || []).map((r) =>
      [r.id, r.siswa_id, r.kantin_id, r.total_harga, r.metode_bayar, r.status_bayar, r.status_pesanan, r.created_at].join(',')
    );

    res.json({
      success: true,
      message: 'Export data transaksi siap',
      data: { filename: `laporan-kantin-${Date.now()}.csv`, csv: [header, ...rows].join('\n') }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/export-pdf', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const summary = await buildAdminSummary(db);
    res.json({
      success: true,
      message: 'Ringkasan laporan siap dicetak',
      data: summary
    });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/backup', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const summary = await buildAdminSummary(db);
    const backupId = `BKP-${Date.now()}`;

    await db.from('dashboard_cache').upsert({
      key: backupId,
      value: summary,
      updated_at: new Date().toISOString()
    });

    res.json({ success: true, message: 'Snapshot backup berhasil disimpan', data: { backupId } });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/restore', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { backupId } = req.body;
    if (!backupId) throw httpError(400, 'backupId wajib diisi.');

    const { data, error } = await db
      .from('dashboard_cache')
      .select('*')
      .eq('key', backupId)
      .maybeSingle();

    if (error) throw httpError(500, error.message);
    if (!data) throw httpError(404, 'Snapshot backup tidak ditemukan.');

    res.json({ success: true, message: `Snapshot ${backupId} ditemukan`, data: data.value });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
