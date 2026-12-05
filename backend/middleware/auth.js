const jwt = require('jsonwebtoken');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET wajib diset di environment variable pada mode production.');
    }
    return 'dev_only_kantin_jwt_secret';
  }
  return secret;
}

/**
 * Middleware verifikasi token JWT
 */
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      message: 'Akses ditolak: Token autentikasi tidak ditemukan.'
    });
  }

  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Sesi tidak valid atau telah berakhir, silakan login kembali.'
    });
  }
}

/**
 * Middleware pembatasan role
 * @param {Array<string>} allowedRoles contoh: ['siswa', 'kantin', 'admin']
 */
function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({
        success: false,
        message: 'Informasi role tidak terverifikasi.'
      });
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki hak akses untuk resource ini.'
      });
    }

    next();
  };
}

module.exports = {
  verifyToken,
  requireRole,
  getJwtSecret
};
