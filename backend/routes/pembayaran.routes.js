const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');

/**
 * Route: /api/payments
 */

// Get QRIS data for order
router.get('/qris/:pesananId', verifyToken, (req, res) => {
  const { pesananId } = req.params;
  res.json({
    success: true,
    data: {
      ID: 'QRS-' + String(Date.now()).slice(-6),
      PesananID: pesananId,
      QRString: `KSO|${pesananId}|28000|${Date.now()}`,
      Jumlah: 28000,
      ExpiredAt: new Date(Date.now() + 15 * 60000).toISOString(),
      Status: 'Aktif'
    }
  });
});

// Student claim already paid
router.post('/qris/confirm-paid', verifyToken, requireRole(['siswa']), (req, res) => {
  res.json({
    success: true,
    message: 'Konfirmasi pembayaran terkirim ke kantin'
  });
});

// Admin: all payments
router.get('/all', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({
    success: true,
    data: {
      items: [],
      totalItems: 0,
      totalPages: 1,
      page: 1,
      pageSize: 15
    }
  });
});

// Midtrans webhook callback stub
router.post('/webhook', (req, res) => {
  console.log('[PAYMENT WEBHOOK RECEIVED]', req.body);
  res.json({ success: true, message: 'Webhook received' });
});

module.exports = router;
