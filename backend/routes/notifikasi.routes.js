const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { getDb, httpError, mapNotifikasi } = require('../utils/db');

router.get('/', verifyToken, async (req, res, next) => {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('notifikasi')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) throw httpError(500, error.message);
    res.json({ success: true, data: (data || []).map(mapNotifikasi) });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/read', verifyToken, async (req, res, next) => {
  try {
    const db = getDb();
    const { error } = await db
      .from('notifikasi')
      .update({ is_read: true })
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);

    if (error) throw httpError(500, error.message);
    res.json({ success: true, message: 'Notifikasi ditandai telah dibaca' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
