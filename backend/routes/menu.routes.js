const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');

/**
 * Route: /api/menus
 */

// Categories
router.get('/kategori/all', (req, res) => {
  res.json({
    success: true,
    data: [
      { ID: 'KTG-000001', NamaKategori: 'Makanan' },
      { ID: 'KTG-000002', NamaKategori: 'Minuman' },
      { ID: 'KTG-000003', NamaKategori: 'Snack' },
      { ID: 'KTG-000004', NamaKategori: 'Lainnya' }
    ]
  });
});

// Menus by Kantin
router.get('/kantin/:kantinId', (req, res) => {
  res.json({
    success: true,
    data: {
      items: [
        { ID: 'MNU-000001', KantinID: req.params.kantinId, KategoriID: 'KTG-000001', NamaMenu: 'Nasi Goreng Spesial', Harga: 15000, Stok: 25, FotoURL: '', Deskripsi: 'Nasi goreng lezat khas kantin', Status: 'Tersedia' },
        { ID: 'MNU-000002', KantinID: req.params.kantinId, KategoriID: 'KTG-000001', NamaMenu: 'Ayam Geprek Sambal Bawang', Harga: 13000, Stok: 20, FotoURL: '', Deskripsi: 'Ayam goreng krispi pedas nikmat', Status: 'Tersedia' },
        { ID: 'MNU-000003', KantinID: req.params.kantinId, KategoriID: 'KTG-000002', NamaMenu: 'Es Teh Manis Jumbo', Harga: 3000, Stok: 50, FotoURL: '', Deskripsi: 'Es teh segar manis alami', Status: 'Tersedia' }
      ],
      totalItems: 3,
      totalPages: 1,
      page: 1,
      pageSize: 8
    }
  });
});

// Single Menu Detail
router.get('/:id', (req, res) => {
  res.json({
    success: true,
    data: {
      ID: req.params.id,
      NamaMenu: 'Menu Detail',
      Harga: 15000,
      Stok: 20,
      FotoURL: '',
      Deskripsi: 'Deskripsi menu'
    }
  });
});

// Favorites
router.post('/favorit/toggle', verifyToken, requireRole(['siswa']), (req, res) => {
  res.json({ success: true, message: 'Status favorit berhasil diubah', data: { favorited: true } });
});

router.get('/favorit/list', verifyToken, requireRole(['siswa']), (req, res) => {
  res.json({ success: true, data: [] });
});

// Admin: All menus
router.get('/all', verifyToken, requireRole(['admin']), (req, res) => {
  res.json({ success: true, data: { items: [], totalItems: 0, totalPages: 1, page: 1, pageSize: 10 } });
});

module.exports = router;
