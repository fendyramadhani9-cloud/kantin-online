const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();
const { verifyToken, getJwtSecret } = require('../middleware/auth');
const { getDb, genId, httpError } = require('../utils/db');

function createAuthToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '6h'
  });
}

// Siswa Daftar / Masuk Cepat
router.post('/siswa-masuk', async (req, res, next) => {
  try {
    const db = getDb();
    const { nama, email, password, kelas } = req.body;
    if (!email || !password) {
      throw httpError(400, 'Email dan password wajib diisi.');
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const { data: existing, error: findErr } = await db
      .from('users')
      .select('id, nama, email, password, kelas, role, status')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (findErr) throw httpError(500, findErr.message);

    let user = existing;
    if (user) {
      if (user.status !== 'Aktif') throw httpError(403, 'Akun siswa dinonaktifkan.');
      const match = await bcrypt.compare(String(password), user.password);
      if (!match) throw httpError(401, 'Email sudah terdaftar, namun password salah.');
    } else {
      if (!nama) throw httpError(400, 'Nama wajib diisi untuk pendaftaran siswa baru.');
      const hashedPassword = await bcrypt.hash(String(password), 10);
      const newUser = {
        id: genId('USR'),
        nama: String(nama).trim(),
        email: cleanEmail,
        password: hashedPassword,
        kelas: String(kelas || '').trim(),
        kode: '',
        role: 'siswa',
        status: 'Aktif'
      };
      const { data: inserted, error: insErr } = await db
        .from('users')
        .insert(newUser)
        .select('id, nama, email, kelas, role, status')
        .single();
      if (insErr) throw httpError(500, insErr.message);
      user = inserted;
    }

    const profile = {
      id: user.id,
      nama: user.nama,
      email: user.email,
      kelas: user.kelas || '',
      role: user.role
    };
    const token = createAuthToken(profile);

    res.json({
      success: true,
      message: 'Berhasil masuk sebagai siswa',
      data: { token, profile }
    });
  } catch (error) {
    next(error);
  }
});

// Login Siswa
router.post('/login-siswa', async (req, res, next) => {
  try {
    const db = getDb();
    const { email, password } = req.body;
    if (!email || !password) throw httpError(400, 'Email dan password wajib diisi.');

    const { data: user, error } = await db
      .from('users')
      .select('id, nama, email, password, kelas, role, status')
      .eq('email', String(email).trim().toLowerCase())
      .eq('role', 'siswa')
      .maybeSingle();

    if (error) throw httpError(500, error.message);
    if (!user) throw httpError(401, 'Email siswa tidak ditemukan.');
    if (user.status !== 'Aktif') throw httpError(403, 'Akun siswa dinonaktifkan.');

    const valid = await bcrypt.compare(String(password), user.password);
    if (!valid) throw httpError(401, 'Password salah.');

    const profile = {
      id: user.id,
      nama: user.nama,
      email: user.email,
      kelas: user.kelas || '',
      role: user.role
    };
    const token = createAuthToken(profile);

    res.json({ success: true, message: 'Login siswa berhasil', data: { token, profile } });
  } catch (error) {
    next(error);
  }
});

// Login Kantin
router.post('/login-kantin', async (req, res, next) => {
  try {
    const db = getDb();
    const { username, password } = req.body;
    if (!username || !password) throw httpError(400, 'Username dan password wajib diisi.');

    const { data: kantin, error } = await db
      .from('kantin')
      .select('id, nama_kantin, username, password, status')
      .eq('username', String(username).trim())
      .maybeSingle();

    if (error) throw httpError(500, error.message);
    if (!kantin) throw httpError(401, 'Username kantin tidak ditemukan.');
    if (kantin.status !== 'Aktif') throw httpError(403, 'Akun kantin sedang dinonaktifkan.');

    const valid = await bcrypt.compare(String(password), kantin.password);
    if (!valid) throw httpError(401, 'Password salah.');

    const profile = {
      id: kantin.id,
      nama: kantin.nama_kantin,
      username: kantin.username,
      role: 'kantin'
    };
    const token = createAuthToken(profile);

    res.json({ success: true, message: 'Login kantin berhasil', data: { token, profile } });
  } catch (error) {
    next(error);
  }
});

// Login Admin (mendukung username pendek seperti "admin1" atau email lengkap)
router.post('/login-admin', async (req, res, next) => {
  try {
    const db = getDb();
    const { username, password } = req.body;
    if (!username || !password) throw httpError(400, 'Username dan password wajib diisi.');

    const rawInput = String(username).trim().toLowerCase();
    const emailCandidate = rawInput.includes('@') ? rawInput : `${rawInput}@smkn1bms.sch.id`;

    const { data: admin, error } = await db
      .from('users')
      .select('id, nama, email, password, role, status')
      .eq('email', emailCandidate)
      .eq('role', 'admin')
      .maybeSingle();

    if (error) throw httpError(500, error.message);
    if (!admin) throw httpError(401, 'Akun admin tidak ditemukan.');
    if (admin.status !== 'Aktif') throw httpError(403, 'Akun admin dinonaktifkan.');

    const valid = await bcrypt.compare(String(password), admin.password);
    if (!valid) throw httpError(401, 'Password salah.');

    const profile = {
      id: admin.id,
      nama: admin.nama,
      username: rawInput,
      email: admin.email,
      role: 'admin'
    };
    const token = createAuthToken(profile);

    res.json({ success: true, message: 'Login admin berhasil', data: { token, profile } });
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
