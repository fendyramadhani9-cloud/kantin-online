const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_kantin_online';

const app = require('../server');
const { getJwtSecret } = require('../middleware/auth');

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/health returns 200 online status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'online');
});

test('GET /api/orders/history rejects unauthenticated request with 401', async () => {
  const res = await fetch(`${baseUrl}/api/orders/history`);
  assert.equal(res.status, 401);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('GET /api/reports/admin/dashboard rejects siswa role with 403', async () => {
  const token = jwt.sign({ id: 'USR-000001', nama: 'Budi', role: 'siswa' }, getJwtSecret());
  const res = await fetch(`${baseUrl}/api/reports/admin/dashboard`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(res.status, 403);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('GET /api/auth/check-session verifies valid JWT and returns user payload', async () => {
  const token = jwt.sign({ id: 'USR-000001', nama: 'Budi', role: 'siswa' }, getJwtSecret());
  const res = await fetch(`${baseUrl}/api/auth/check-session`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.id, 'USR-000001');
  assert.equal(body.data.role, 'siswa');
});
