const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const { getDb, httpError, getPagination, buildPaginatedResult, mapUser } = require('../utils/db');

// User profile
router.get('/profile', verifyToken, async (req, res, next) => {
  try {
    const db = getDb();
    if (req.user.role === 'kantin') {
      const { data, error } = await db
        .from('kantin')
        .select('id, nama_kantin, username, deskripsi, status')
        .eq('id', req.user.id)
        .single();
      if (error) throw httpError(404, 'Profil tidak ditemukan.');
      return res.json({
        success: true,
        data: { id: data.id, Nama: data.nama_kantin, Username: data.username, Role: 'kantin', Status: data.status }
      });
    }

    const { data, error } = await db
      .from('users')
      .select('id, nama, email, kelas, role, status, created_at')
      .eq('id', req.user.id)
      .single();

    if (error) throw httpError(404, 'Profil user tidak ditemukan.');
    res.json({ success: true, data: mapUser(data) });
  } catch (error) {
    next(error);
  }
});

router.put('/profile', verifyToken, async (req, res, next) => {
  try {
    const db = getDb();
    const { nama, kelas } = req.body;
    const updates = {};
    if (nama !== undefined) updates.nama = String(nama).trim();
    if (kelas !== undefined) updates.kelas = String(kelas).trim();

    const { data, error } = await db
      .from('users')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, nama, email, kelas, role, status, created_at')
      .single();

    if (error) throw httpError(500, error.message);
    res.json({ success: true, message: 'Profil berhasil diperbarui', data: mapUser(data) });
  } catch (error) {
    next(error);
  }
});

router.post('/change-password', verifyToken, async (req, res, next) => {
  try {
    const db = getDb();
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword || String(newPassword).length < 6) {
      throw httpError(400, 'Password lama dan password baru (minimal 6 karakter) wajib diisi.');
    }

    const table = req.user.role === 'kantin' ? 'kantin' : 'users';
    const { data: account, error } = await db
      .from(table)
      .select('id, password')
      .eq('id', req.user.id)
      .single();

    if (error || !account) throw httpError(404, 'Akun tidak ditemukan.');

    const match = await bcrypt.compare(String(oldPassword), account.password);
    if (!match) throw httpError(401, 'Password lama tidak sesuai.');

    const hashedPassword = await bcrypt.hash(String(newPassword), 10);
    const { error: updErr } = await db
      .from(table)
      .update({ password: hashedPassword })
      .eq('id', req.user.id);

    if (updErr) throw httpError(500, updErr.message);
    res.json({ success: true, message: 'Password berhasil diubah' });
  } catch (error) {
    next(error);
  }
});

// Self-service Hapus Akun & Data Siswa (UU PDP / App compliance)
router.delete('/me', verifyToken, async (req, res, next) => {
  try {
    const db = getDb();
    const { password } = req.body || {};
    if (!password) throw httpError(400, 'Password wajib diisi untuk konfirmasi penghapusan akun.');
    if (req.user.role !== 'siswa') {
      throw httpError(403, 'Penghapusan mandiri hanya tersedia untuk akun siswa. Hubungi admin sekolah.');
    }

    const { data: user, error: findErr } = await db
      .from('users')
      .select('id, password')
      .eq('id', req.user.id)
      .single();

    if (findErr || !user) throw httpError(404, 'Akun tidak ditemukan.');

    const match = await bcrypt.compare(String(password), user.password);
    if (!match) throw httpError(401, 'Password konfirmasi salah.');

    await Promise.all([
      db.from('favorit').delete().eq('siswa_id', user.id),
      db.from('notifikasi').delete().eq('user_id', user.id)
    ]);

    const { count: orderCount } = await db
      .from('pesanan')
      .select('id', { count: 'exact', head: true })
      .eq('siswa_id', user.id);

    if ((orderCount || 0) > 0) {
      // Anonimisasi data pribadi jika ada riwayat transaksi keuangan sekolah
      const { error: anonErr } = await db
        .from('users')
        .update({
          nama: 'Akun Dihapus',
          email: `deleted_${user.id}@deleted.local`,
          kelas: '',
          kode: '',
          status: 'Nonaktif'
        })
        .eq('id', user.id);
      if (anonErr) throw httpError(500, anonErr.message);
    } else {
      const { error: delErr } = await db.from('users').delete().eq('id', user.id);
      if (delErr) throw httpError(500, delErr.message);
    }

    res.json({ success: true, message: 'Akun dan data pribadi Anda berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
});

// Admin: Kelola Siswa
router.get('/siswa', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { page, pageSize, from, to } = getPagination(req.query, 10);
    let query = db
      .from('users')
      .select('id, nama, email, kelas, role, status, created_at', { count: 'exact' })
      .eq('role', 'siswa')
      .order('created_at', { ascending: false })
      .range(from, to);

    if (req.query.search) {
      const s = String(req.query.search).trim();
      query = query.or(`nama.ilike.%${s}%,email.ilike.%${s}%,kelas.ilike.%${s}%`);
    }

    const { data, count, error } = await query;
    if (error) throw httpError(500, error.message);

    res.json({
      success: true,
      data: buildPaginatedResult((data || []).map(mapUser), count, page, pageSize)
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const status = req.body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
    const { error } = await db
      .from('users')
      .update({ status })
      .eq('id', req.params.id);

    if (error) throw httpError(500, error.message);
    res.json({ success: true, message: 'Status user berhasil diperbarui' });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { error } = await db.from('users').delete().eq('id', req.params.id);
    if (error) throw httpError(500, error.message);
    res.json({ success: true, message: 'User berhasil dihapus' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
