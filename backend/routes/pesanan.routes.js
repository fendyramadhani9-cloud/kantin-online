const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');

/**
 * Route: /api/orders
 */

// Checkout order
router.post('/checkout', verifyToken, requireRole(['siswa']), (req, res) => {
  const { kantinId, cartItems, metodeBayar } = req.body;
  const pesananId = 'PSN-' + String(Date.now()).slice(-6);

  res.json({
    success: true,
    message: 'Pesanan berhasil dibuat (Foundation Mode)',
    data: {
      pesananId,
      totalHarga: 28000,
      metodeBayar: metodeBayar || 'QRIS'
    }
  });
});

// Student history
router.get('/history', verifyToken, requireRole(['siswa']), (req, res) => {
  res.json({
    success: true,
    data: {
      items: [],
      totalItems: 0,
      totalPages: 1,
      page: 1,
      pageSize: 10
    }
  });
});

// Order detail
router.get('/:id', verifyToken, (req, res) => {
  res.json({
    success: true,
    data: {
      pesanan: {
        ID: req.params.id,
        TotalHarga: 28000,
        MetodeBayar: 'QRIS',
        StatusBayar: 'Menunggu Pembayaran',
        StatusPesanan: 'Menunggu Konfirmasi',
        CreatedAt: new Date().toISOString()
      },
      items: [],
      namaSiswa: 'Budi Santoso',
      namaKantin: 'Kantin Nusantara'
    }
  });
});

module.exports = router;
