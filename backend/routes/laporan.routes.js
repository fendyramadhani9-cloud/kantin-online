const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');

/**
 * Route: /api/reports
 */

// Admin Dashboard Summary
router.get('/admin/dashboard', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({
    success: true,
    data: {
      totalSiswa: 20,
      totalKantin: 6,
      totalMenu: 18,
      totalPendapatan: 0,
      grafik: [
        { tanggal: '2026-09-20', total: 45000 },
        { tanggal: '2026-09-21', total: 68000 },
        { tanggal: '2026-09-22', total: 95000 },
        { tanggal: '2026-09-23', total: 120000 },
        { tanggal: '2026-09-24', total: 110000 },
        { tanggal: '2026-09-25', total: 145000 },
        { tanggal: '2026-09-26', total: 80000 }
      ]
    }
  });
});

// Admin Statistics
router.get('/admin/statistics', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({
    success: true,
    data: {
      totalSiswa: 20,
      totalKantin: 6,
      totalMenu: 18,
      totalPesanan: 10,
      totalPendapatan: 125000,
      grafik: []
    }
  });
});

module.exports = router;
