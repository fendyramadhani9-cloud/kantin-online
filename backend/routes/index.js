const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const kantinRoutes = require('./kantin.routes');
const menuRoutes = require('./menu.routes');
const pesananRoutes = require('./pesanan.routes');
const pembayaranRoutes = require('./pembayaran.routes');
const laporanRoutes = require('./laporan.routes');
const notifikasiRoutes = require('./notifikasi.routes');
const settingRoutes = require('./setting.routes');

// Mount routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/kantin', kantinRoutes);
router.use('/menus', menuRoutes);
router.use('/orders', pesananRoutes);
router.use('/payments', pembayaranRoutes);
router.use('/reports', laporanRoutes);
router.use('/notifikasi', notifikasiRoutes);
router.use('/setting', settingRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'Kantin Digital SMK Negeri 1 Banyumas',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
