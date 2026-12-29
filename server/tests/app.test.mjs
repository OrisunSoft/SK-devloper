import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const app = require('../index.js');

let server;
let baseUrl;
let superAdminToken = '';
let supervisorToken = '';

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function reqJson(urlPath, method = 'GET', body = null, token = '') {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, headers: res.headers, json };
}

test('Security & Unit: Health endpoint returns ok with security headers', async () => {
  const { status, headers, json } = await reqJson('/api/health');
  assert.equal(status, 200);
  assert.equal(json.ok, true);
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal(headers.get('x-powered-by'), null);
});

test('Security: Protected endpoints reject unauthenticated requests with 401', async () => {
  assert.equal((await reqJson('/api/bootstrap')).status, 401);
  assert.equal((await reqJson('/api/employees')).status, 401);
  assert.equal((await reqJson('/api/users/passwords')).status, 401);
  assert.equal((await reqJson('/api/upload-image', 'POST', { dataUrl: 'x' })).status, 401);
});

test('Integration & Input Validation: Auth login issues signed JWT-style token and rejects bad credentials', async () => {
  const bad = await reqJson('/api/auth/login', 'POST', { email: 'dishankmali28@gmail.com', password: 'WrongPassword' });
  assert.equal(bad.status, 401);

  const ok = await reqJson('/api/auth/login', 'POST', { email: 'dishankmali28@gmail.com', password: 'Dishank@123' });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.user.role, 'superadmin');
  assert.ok(ok.json.token && ok.json.token.includes('.'));
  superAdminToken = ok.json.token;

  const sup = await reqJson('/api/auth/login', 'POST', { email: 'demosuper@gmail.com', password: 'demo@123' });
  assert.equal(sup.status, 200);
  supervisorToken = sup.json.token;
});

test('Security: Non-Super Admin receives 403 on Manage Passwords & User Creation', async () => {
  const res1 = await reqJson('/api/users/passwords', 'GET', null, supervisorToken);
  assert.equal(res1.status, 403);

  const res2 = await reqJson('/api/users', 'POST', { email: 'hack@test.com', role: 'superadmin' }, supervisorToken);
  assert.equal(res2.status, 403);
});

test('Integration & Input Validation: Forgot Password rejects invalid email and non-Super Admin roles', async () => {
  const invalidEmail = await reqJson('/api/auth/forgot-password', 'POST', { email: 'not-an-email' });
  assert.equal(invalidEmail.status, 400);

  const nonSuper = await reqJson('/api/auth/forgot-password', 'POST', { email: 'Dipalipote@gmail.com' });
  assert.equal(nonSuper.status, 403);
  assert.match(nonSuper.json.error, /Super Admin accounts only/i);
});

test('Integration: Full Super Admin Forgot Password -> Verify Token -> Reset Password -> Login -> Restore', async () => {
  const forgot = await reqJson('/api/auth/forgot-password', 'POST', { email: 'dishankmali28@gmail.com' });
  assert.equal(forgot.status, 200);
  assert.equal(forgot.json.ok, true);
  assert.equal(forgot.json.previewUrl, undefined);

  const dbPath = path.join(process.cwd(), 'server', 'data', 'db.json');
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  const tokenEntry = db.passwordResetTokens.find((t) => t.email === 'dishankmali28@gmail.com' && !t.used);
  assert.ok(tokenEntry);

  const verify = await reqJson(`/api/auth/verify-reset-token?token=${tokenEntry.token}`);
  assert.equal(verify.status, 200);
  assert.equal(verify.json.valid, true);

  const shortPw = await reqJson('/api/auth/reset-password', 'POST', { token: tokenEntry.token, newPassword: '123' });
  assert.equal(shortPw.status, 400);

  const reset = await reqJson('/api/auth/reset-password', 'POST', { token: tokenEntry.token, newPassword: 'NewDishank@456' });
  assert.equal(reset.status, 200);

  const reuse = await reqJson('/api/auth/reset-password', 'POST', { token: tokenEntry.token, newPassword: 'NewDishank@789' });
  assert.equal(reuse.status, 400);

  const loginNew = await reqJson('/api/auth/login', 'POST', { email: 'dishankmali28@gmail.com', password: 'NewDishank@456' });
  assert.equal(loginNew.status, 200);
  superAdminToken = loginNew.json.token;

  const restore = await reqJson(`/api/users/${loginNew.json.user.id}/password`, 'PUT', { password: 'Dishank@123' }, superAdminToken);
  assert.equal(restore.status, 200);
});

test('Security & Integration: SSRF check on media-proxy, Upload validation, and Employees API', async () => {
  const ssrf = await reqJson('/api/media-proxy?url=http://169.254.169.254/latest/meta-data/');
  assert.equal(ssrf.status, 400);

  const badImg = await reqJson('/api/upload-image', 'POST', { dataUrl: 'invalid-data' }, superAdminToken);
  assert.equal(badImg.status, 400);

  const empRes = await reqJson('/api/employees', 'GET', null, superAdminToken);
  assert.equal(empRes.status, 200);
  assert.equal(empRes.json.length, 487);
});
