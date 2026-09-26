const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');

/**
 * Route: /api/users
 */

// Siswa profile
router.get('/profile', verifyToken, (req, res) => {
  res.json({
    success: true,
    data: { id: req.user.id, Nama: req.user.nama || 'Siswa SMK', Email: 'siswa@smkn1bms.sch.id', Kelas: 'X RPL 1' }
  });
});

router.put('/profile', verifyToken, (req, res) => {
  res.json({ success: true, message: 'Profil berhasil diperbarui' });
});

router.post('/change-password', verifyToken, (req, res) => {
  res.json({ success: true, message: 'Password berhasil diubah' });
});

// Admin: Kelola Siswa
router.get('/siswa', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({
    success: true,
    data: { items: [], totalItems: 0, totalPages: 1, page: 1, pageSize: 10 }
  });
});

router.patch('/:id/status', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({ success: true, message: 'Status user berhasil diperbarui' });
});

router.delete('/:id', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({ success: true, message: 'User berhasil dihapus' });
});

module.exports = router;
