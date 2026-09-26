const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');

/**
 * Route: /api/notifikasi
 */

router.get('/', verifyToken, (req, res) => {
  res.json({
    success: true,
    data: [
      {
        ID: 'NTF-000001',
        Pesan: 'Selamat datang di Kantin Digital SMK Negeri 1 Banyumas!',
        Tipe: 'info',
        IsRead: false,
        CreatedAt: new Date().toISOString()
      }
    ]
  });
});

router.patch('/:id/read', verifyToken, (req, res) => {
  res.json({
    success: true,
    message: 'Notifikasi ditandai telah dibaca'
  });
});

module.exports = router;
