const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const { getDb, httpError, mapSetting } = require('../utils/db');

router.get('/', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { data, error } = await db
      .from('setting')
      .select('key, value')
      .order('key', { ascending: true });

    if (error) throw httpError(500, error.message);
    res.json({ success: true, data: (data || []).map(mapSetting) });
  } catch (error) {
    next(error);
  }
});

router.put('/:key', verifyToken, requireRole(['admin']), async (req, res, next) => {
  try {
    const db = getDb();
    const { value } = req.body;
    if (value === undefined) throw httpError(400, 'value wajib diisi.');

    const { error } = await db
      .from('setting')
      .upsert({ key: req.params.key, value: String(value) });

    if (error) throw httpError(500, error.message);
    res.json({
      success: true,
      message: `Pengaturan '${req.params.key}' berhasil diperbarui`
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
