const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config();

const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// Trust first proxy (Nginx reverse proxy) agar rate-limiter membaca IP asli klien
app.set('trust proxy', 1);

// Security HTTP headers
app.use(helmet({
  contentSecurityPolicy: false
}));

// CORS terkonfigurasi berdasarkan CLIENT_URL
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Akses CORS ditolak oleh kebijakan server.'));
  },
  credentials: true
}));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Terlalu banyak permintaan, silakan coba lagi nanti.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' }
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Static frontend serving
const frontendDir = path.join(__dirname, '../frontend');
app.use(express.static(frontendDir));

// Legal & Privacy Pages (UU PDP / App compliance)
app.get(['/privacy', '/privacy-policy'], (req, res) => {
  res.sendFile(path.join(frontendDir, 'privacy.html'));
});
app.get(['/terms', '/terms-and-conditions'], (req, res) => {
  res.sendFile(path.join(frontendDir, 'terms.html'));
});
app.get(['/delete-account', '/data-deletion'], (req, res) => {
  res.sendFile(path.join(frontendDir, 'delete-account.html'));
});

// API Routes
app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter, apiRoutes);

// Fallback to index.html for SPA routes
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// Global Error Handler
app.use(errorHandler);

// Start server
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 Kantin Digital Backend is running on port ${PORT}`);
    console.log(`🌐 Web App URL: http://localhost:${PORT}`);
    console.log(`📡 API Health : http://localhost:${PORT}/api/health`);
    console.log(`=======================================================`);
  });
}

module.exports = app;
