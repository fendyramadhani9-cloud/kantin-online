const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');

/**
 * Route: /api/setting
 */

router.get('/', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({
    success: true,
    data: [
      { Key: 'NamaAplikasi', Value: 'Kantin Digital SMK Negeri 1 Banyumas' },
      { Key: 'JamOperasional', Value: '07:00 - 15:00' },
      { Key: 'VersiAplikasi', Value: '1.0.0' }
    ]
  });
});

router.put('/:key', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({
    success: true,
    message: `Pengaturan '${req.params.key}' berhasil diperbarui`
  });
});

module.exports = router;
