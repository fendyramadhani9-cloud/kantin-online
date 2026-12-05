const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const {
  getDb,
  genId,
  httpError,
  getPagination,
  buildPaginatedResult,
  mapKategori,
  mapMenu
} = require('../utils/db');

// Categories
router.get('/kategori/all', async (req, res, next) => {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('kategori')
      .select('id, nama_kategori')
      .order('id', { ascending: true });

    if (error) throw httpError(500, error.message);
    res.json({ success: true, data: (data || []).map(mapKategori) });
  } catch (error) {
    next(error);
  }
});

// Favorites
router.post('/favorit/toggle', verifyToken, requireRole(['siswa']), async (req, res, next) => {
  try {
    const db = getDb();
    const { menuId } = req.body;
    if (!menuId) throw httpError(400, 'menuId wajib diisi.');

    const { data: existing, error: findErr } = await db
      .from('favorit')
      .select('id')
      .eq('siswa_id', req.user.id)
      .eq('menu_id', menuId)
      .maybeSingle();

    if (findErr) throw httpError(500, findErr.message);

    if (existing) {
      const { error: delErr } = await db.from('favorit').delete().eq('id', existing.id);
      if (delErr) throw httpError(500, delErr.message);
      return res.json({ success: true, message: 'Dihapus dari favorit', data: { favorited: false } });
    }

    const { error: insErr } = await db.from('favorit').insert({
      id: genId('FAV'),
      siswa_id: req.user.id,
      menu_id: menuId
    });
    if (insErr) throw httpError(500, insErr.message);

    res.json({ success: true, message: 'Ditambahkan ke favorit', data: { favorited: true } });
  } catch (error) {
    next(error);
  }
});

router.get('/favorit/list', verifyToken, requireRole(['siswa']), async (req, res, next) => {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('favorit')
      .select('menu_id, menu(*)')
      .eq('siswa_id', req.user.id);

    if (error) throw httpError(500, error.message);
    const menus = (data || [])
      .filter((row) => row.menu)
      .map((row) => mapMenu(row.menu));

    res.json({ success: true, data: menus });
  } catch (error) {
    next(error);
  }
});

// Admin: All menus (harus didefinisikan sebelum /:id)
router.get('/all', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { page, pageSize, from, to } = getPagination(req.query, 10);
    let query = db
      .from('menu')
      .select('*, kantin(nama_kantin)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (req.query.search) {
      query = query.ilike('nama_menu', `%${String(req.query.search).trim()}%`);
    }

    const { data, count, error } = await query;
    if (error) throw httpError(500, error.message);

    const items = (data || []).map((row) => ({
      ...mapMenu(row),
      NamaKantin: row.kantin?.nama_kantin || ''
    }));
    res.json({ success: true, data: buildPaginatedResult(items, count, page, pageSize) });
  } catch (error) {
    next(error);
  }
});

// Menus by Kantin
router.get('/kantin/:kantinId', async (req, res, next) => {
  try {
    const db = getDb();
    const { page, pageSize, from, to } = getPagination(req.query, 8);
    let query = db
      .from('menu')
      .select('*', { count: 'exact' })
      .eq('kantin_id', req.params.kantinId);

    if (req.query.search) {
      query = query.ilike('nama_menu', `%${String(req.query.search).trim()}%`);
    }
    if (req.query.kategoriId) {
      query = query.eq('kategori_id', String(req.query.kategoriId).trim());
    }

    const sortBy = req.query.sortBy;
    if (sortBy === 'harga_asc') query = query.order('harga', { ascending: true });
    else if (sortBy === 'harga_desc') query = query.order('harga', { ascending: false });
    else query = query.order('nama_menu', { ascending: true });

    const { data, count, error } = await query.range(from, to);
    if (error) throw httpError(500, error.message);

    res.json({
      success: true,
      data: buildPaginatedResult((data || []).map(mapMenu), count, page, pageSize)
    });
  } catch (error) {
    next(error);
  }
});

// Single Menu Detail
router.get('/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('menu')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error || !data) throw httpError(404, 'Menu tidak ditemukan.');
    res.json({ success: true, data: mapMenu(data) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
