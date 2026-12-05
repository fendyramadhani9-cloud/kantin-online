const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const { getDb, genId, httpError, getPagination, buildPaginatedResult } = require('../utils/db');

// Get QRIS data for order
router.get('/qris/:pesananId', verifyToken, async (req, res, next) => {
  try {
    const db = getDb();
    const { pesananId } = req.params;

    const { data: qris, error } = await db
      .from('qris')
      .select('*')
      .eq('pesanan_id', pesananId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw httpError(500, error.message);
    if (!qris) throw httpError(404, 'Data QRIS untuk pesanan ini tidak ditemukan.');

    res.json({
      success: true,
      data: {
        ID: qris.id,
        PesananID: qris.pesanan_id,
        QRString: qris.qr_string,
        Jumlah: Number(qris.jumlah),
        ExpiredAt: qris.expired_at,
        Status: qris.status
      }
    });
  } catch (error) {
    next(error);
  }
});

// Student claim already paid
router.post('/qris/confirm-paid', verifyToken, requireRole(['siswa']), async (req, res, next) => {
  try {
    const db = getDb();
    const { pesananId } = req.body;
    if (!pesananId) throw httpError(400, 'pesananId wajib diisi.');

    const { data: order, error } = await db
      .from('pesanan')
      .select('id, kantin_id, siswa_id')
      .eq('id', pesananId)
      .eq('siswa_id', req.user.id)
      .single();

    if (error || !order) throw httpError(404, 'Pesanan tidak ditemukan.');

    await db.from('notifikasi').insert({
      id: genId('NTF'),
      user_id: order.kantin_id,
      user_role: 'kantin',
      pesan: `Siswa mengklaim sudah membayar QRIS untuk pesanan ${pesananId}. Silakan cek & konfirmasi.`,
      tipe: 'warning'
    });

    res.json({
      success: true,
      message: 'Konfirmasi pembayaran terkirim ke kantin'
    });
  } catch (error) {
    next(error);
  }
});

// Admin: all payments
router.get('/all', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { page, pageSize, from, to } = getPagination(req.query, 15);

    const { data, count, error } = await db
      .from('pembayaran')
      .select('*, pesanan(siswa_id, kantin_id, status_pesanan)', { count: 'exact' })
      .order('id', { ascending: false })
      .range(from, to);

    if (error) throw httpError(500, error.message);

    const items = (data || []).map((row) => ({
      ID: row.id,
      PesananID: row.pesanan_id,
      MetodeBayar: row.metode_bayar,
      Jumlah: Number(row.jumlah),
      StatusBayar: row.status_bayar,
      ConfirmedBy: row.confirmed_by || '',
      ConfirmedAt: row.confirmed_at,
      GatewayTransactionID: row.gateway_transaction_id || ''
    }));

    res.json({ success: true, data: buildPaginatedResult(items, count, page, pageSize) });
  } catch (error) {
    next(error);
  }
});

// Midtrans / Payment Gateway webhook callback
router.post('/webhook', async (req, res, next) => {
  try {
    const db = getDb();
    const { order_id, transaction_status, transaction_id } = req.body;
    if (!order_id) throw httpError(400, 'order_id wajib ada pada payload webhook.');

    const isPaid = ['settlement', 'capture'].includes(transaction_status);
    const isFailed = ['deny', 'cancel', 'expire'].includes(transaction_status);
    if (!isPaid && !isFailed) {
      return res.json({ success: true, message: 'Webhook diterima (status pending)' });
    }

    const statusBayar = isPaid ? 'Lunas' : 'Gagal';
    const now = new Date().toISOString();

    await Promise.all([
      db.from('pesanan').update({ status_bayar: statusBayar, updated_at: now }).eq('id', order_id),
      db
        .from('pembayaran')
        .update({
          status_bayar: statusBayar,
          confirmed_by: 'gateway',
          confirmed_at: now,
          gateway_transaction_id: transaction_id || '',
          gateway_response: req.body
        })
        .eq('pesanan_id', order_id)
    ]);

    res.json({ success: true, message: `Webhook diproses (${statusBayar})` });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
