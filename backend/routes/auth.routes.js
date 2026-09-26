const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');

/**
 * Route: /api/auth
 * Handlers stub for Fendi (Backend Developer)
 */

router.post('/siswa-masuk', async (req, res, next) => {
  try {
    const { nama, email, password, kelas } = req.body;
    // Foundation stub
    res.json({
      success: true,
      message: 'Foundation auth stub ready',
      data: {
        token: 'stub-token-session-jwt',
        profile: { id: 'USR-000001', nama: nama || 'Siswa SMK', email, kelas, role: 'siswa' }
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login-siswa', async (req, res, next) => {
  try {
    const { email } = req.body;
    res.json({
      success: true,
      message: 'Foundation auth stub ready',
      data: {
        token: 'stub-token-session-jwt',
        profile: { id: 'USR-000001', nama: 'Budi Santoso', email, kelas: 'X RPL 1', role: 'siswa' }
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login-kantin', async (req, res, next) => {
  try {
    const { username } = req.body;
    res.json({
      success: true,
      message: 'Foundation auth stub ready',
      data: {
        token: 'stub-token-session-jwt',
        profile: { id: 'KTN-000001', nama: 'Kantin Nusantara', username, role: 'kantin' }
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login-admin', async (req, res, next) => {
  try {
    const { username } = req.body;
    res.json({
      success: true,
      message: 'Foundation auth stub ready',
      data: {
        token: 'stub-token-session-jwt',
        profile: { id: 'ADM-000001', nama: 'Administrator', username, role: 'admin' }
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', verifyToken, (req, res) => {
  res.json({ success: true, message: 'Logout berhasil' });
});

router.get('/check-session', verifyToken, (req, res) => {
  res.json({ success: true, data: req.user, message: 'Sesi valid' });
});

module.exports = router;
