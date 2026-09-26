const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');

/**
 * Route: /api/kantin
 */

// Public / Siswa: List kantin
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: [
      { ID: 'KTN-000001', NamaKantin: 'Kantin Nusantara', Deskripsi: 'Kantin favorit siswa dengan menu lengkap', FotoURL: '', Status: 'Aktif' },
      { ID: 'KTN-000002', NamaKantin: 'Kantin Sehat Bahagia', Deskripsi: 'Makanan higienis dan bergizi', FotoURL: '', Status: 'Aktif' },
      { ID: 'KTN-000003', NamaKantin: 'Kantin Barokah', Deskripsi: 'Aneka soto dan bakso kuah', FotoURL: '', Status: 'Aktif' },
      { ID: 'KTN-000004', NamaKantin: 'Kantin Minang Jaya', Deskripsi: 'Cita rasa khas rendang dan gulai', FotoURL: '', Status: 'Aktif' },
      { ID: 'KTN-000005', NamaKantin: 'Kantin Snack Corner', Deskripsi: 'Pilihan camilan hangat dan lezat', FotoURL: '', Status: 'Aktif' },
      { ID: 'KTN-000006', NamaKantin: 'Kantin Es & Minuman', Deskripsi: 'Pelepas dahaga aneka jus dan es segar', FotoURL: '', Status: 'Aktif' }
    ]
  });
});

// Kantin Dashboard & Profil
router.get('/dashboard', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({
    success: true,
    data: {
      totalMenu: 9,
      pesananMenunggu: 0,
      pesananDiproses: 0,
      pesananSiap: 0,
      totalPendapatan: 0,
      pesananTerbaru: []
    }
  });
});

router.get('/profile', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({
    success: true,
    data: { ID: req.user.id, NamaKantin: 'Kantin Nusantara', Deskripsi: 'Deskripsi kantin' }
  });
});

router.put('/profile', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({ success: true, message: 'Profil kantin berhasil diperbarui' });
});

// Kantin Menu Management
router.get('/menus', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({ success: true, data: { items: [], totalItems: 0, totalPages: 1, page: 1, pageSize: 8 } });
});

router.post('/menus', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({ success: true, message: 'Menu berhasil ditambahkan' });
});

router.put('/menus/:id', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({ success: true, message: 'Menu berhasil diperbarui' });
});

router.patch('/menus/:id/status', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({ success: true, message: 'Status menu berhasil diperbarui' });
});

router.delete('/menus/:id', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({ success: true, message: 'Menu berhasil dihapus' });
});

// Kantin Orders
router.get('/orders', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({ success: true, data: { items: [], totalItems: 0, totalPages: 1, page: 1, pageSize: 20 } });
});

router.post('/orders/:id/confirm-payment', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({ success: true, message: 'Pembayaran berhasil dikonfirmasi' });
});

router.patch('/orders/:id/status', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({ success: true, message: 'Status pesanan berhasil diperbarui' });
});

router.get('/reports', verifyToken, requireRole(['kantin']), (req, res) => {
  res.json({
    success: true,
    data: { totalPendapatan: 0, totalTransaksi: 0, grafik: [], transaksi: [] }
  });
});

// Admin: Manage Kantin
router.get('/all', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({ success: true, data: [] });
});

router.post('/admin/create', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({ success: true, message: 'Kantin berhasil ditambahkan' });
});

router.put('/admin/:id', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({ success: true, message: 'Kantin berhasil diperbarui' });
});

router.post('/admin/:id/reset-password', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({ success: true, message: 'Password kantin berhasil direset' });
});

router.delete('/admin/:id', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({ success: true, message: 'Kantin berhasil dihapus' });
});

module.exports = router;
