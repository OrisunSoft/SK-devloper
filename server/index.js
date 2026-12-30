const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { loadDB, saveDB } = require('./db');
const { initMySQL, isMySQLConnected } = require('./mysql');

// Lightweight .env loader (no external dependency required)
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const envLines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of envLines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const k = trimmed.slice(0, eqIdx).trim();
      const v = trimmed.slice(eqIdx + 1).trim();
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}

const app = express();
const PORT = process.env.PORT || 5000;
const AUTH_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Security headers + prototype-pollution sanitizer
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
  if (req.body && typeof req.body === 'object') {
    for (const badKey of ['__proto__', 'constructor', 'prototype']) {
      if (Object.prototype.hasOwnProperty.call(req.body, badKey)) {
        delete req.body[badKey];
      }
    }
  }
  next();
});

// Signed HMAC-SHA256 session tokens (24h expiry)
function signSessionToken(user) {
  const payload = Buffer.from(
    JSON.stringify({ id: user.id, role: user.role, email: user.email, exp: Date.now() + 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const decoded = verifySessionToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentication required. Please sign in again.' });
  }
  const db = loadDB();
  const user = (db.users || []).find((u) => u.id === decoded.id);
  if (!user || user.status !== 'Active') {
    return res.status(401).json({ error: 'Session invalid or account deactivated.' });
  }
  req.authUser = user;
  next();
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions.' });
    }
    next();
  };
}

// Simple in-memory rate limiter for auth endpoints (skipped in NODE_ENV=test)
const rateBuckets = new Map();
function authRateLimit(maxHits = 25, windowMs = 15 * 60 * 1000) {
  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test') return next();
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > bucket.resetAt) {
      bucket.count = 0;
      bucket.resetAt = now + windowMs;
    }
    bucket.count += 1;
    rateBuckets.set(key, bucket);
    if (bucket.count > maxHits) {
      return res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
    }
    next();
  };
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const UPLOADS_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

const ALLOWED_UPLOAD_FOLDERS = new Set(['faces', 'kyc', 'general', 'cleaning', 'incidents', 'chat', 'leaves']);

// Save base64 file (image or PDF/doc) to server/uploads/<folder>/<fileName>
app.post('/api/upload-file', requireAuth, (req, res) => {
  try {
    const { dataUrl, folder = 'chat', fileName } = req.body || {};
    if (!dataUrl || typeof dataUrl !== 'string') {
      return res.status(400).json({ error: 'dataUrl is required' });
    }
    const match = dataUrl.match(/^data:([a-zA-Z0-9.+/-]+);base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({ error: 'Invalid file dataUrl' });
    }
    const mimeType = match[1].toLowerCase();
    const extMap = {
      'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
      'application/pdf': 'pdf', 'text/plain': 'txt', 'text/csv': 'csv',
      'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
      'application/vnd.ms-excel': 'xls', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    };
    const ext = extMap[mimeType];
    if (!ext) {
      return res.status(400).json({ error: 'Unsupported file type' });
    }
    const requestedFolder = String(folder).replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'chat';
    const safeFolder = ALLOWED_UPLOAD_FOLDERS.has(requestedFolder) ? requestedFolder : 'chat';
    const targetDir = path.resolve(UPLOADS_DIR, safeFolder);
    fs.mkdirSync(targetDir, { recursive: true });
    const rawBase = (fileName ? String(fileName).replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]/gi, '_') : `file_${Date.now()}`);
    const finalName = `${rawBase}_${Date.now()}.${ext}`;
    const resolvedFile = path.resolve(targetDir, finalName);
    if (!resolvedFile.startsWith(targetDir + path.sep)) {
      return res.status(400).json({ error: 'Invalid file path' });
    }
    fs.writeFileSync(resolvedFile, Buffer.from(match[2], 'base64'));
    res.json({ url: `/uploads/${safeFolder}/${finalName}`, fileName: finalName, mimeType });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save base64 image to server/uploads/<folder>/<fileName> and return relative /uploads/... URL
app.post('/api/upload-image', requireAuth, (req, res) => {
  try {
    const { dataUrl, folder = 'general', fileName } = req.body || {};
    if (!dataUrl || typeof dataUrl !== 'string') {
      return res.status(400).json({ error: 'dataUrl is required' });
    }
    const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({ error: 'Invalid image dataUrl (allowed: jpg, png, webp)' });
    }
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const requestedFolder = String(folder).replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'general';
    const safeFolder = ALLOWED_UPLOAD_FOLDERS.has(requestedFolder) ? requestedFolder : 'general';
    const targetDir = path.resolve(UPLOADS_DIR, safeFolder);
    fs.mkdirSync(targetDir, { recursive: true });
    const baseName = (fileName ? String(fileName).replace(/[^a-z0-9_-]/gi, '_') : `img_${Date.now()}`);
    const finalName = baseName.endsWith(`.${ext}`) ? baseName : `${baseName}.${ext}`;
    const resolvedFile = path.resolve(targetDir, finalName);
    if (!resolvedFile.startsWith(targetDir + path.sep)) {
      return res.status(400).json({ error: 'Invalid file path' });
    }
    fs.writeFileSync(resolvedFile, Buffer.from(match[2], 'base64'));
    res.json({ url: `/uploads/${safeFolder}/${finalName}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Proxy external Cloudinary images with strict SSRF host check
app.get('/api/media-proxy', async (req, res) => {
  try {
    const raw = String(req.query.url || '');
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      return res.status(400).json({ error: 'Invalid URL' });
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') {
      return res.status(400).json({ error: 'Only https://res.cloudinary.com URLs are supported' });
    }
    const upstream = await fetch(parsed.toString());
    if (!upstream.ok) return res.status(upstream.status).end();
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Access-Control-Allow-Origin', '*');
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.send(buf);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Initialize MySQL connection pool if configured (falls back cleanly to JSON store)
initMySQL();

function addAudit(db, action, by, entity, description, detail = '') {
  db.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    when: new Date().toISOString(),
    action,
    by,
    entity,
    description,
    detail,
  });
  if (db.auditLogs.length > 200) db.auditLogs = db.auditLogs.slice(0, 200);
}

// Health & DB Status
app.get('/api/health', (_req, res) => res.json({ ok: true, mysql: isMySQLConnected() }));

// Next Employee ID
app.get('/api/employees/next-id', requireAuth, (_req, res) => {
  const db = loadDB();
  const nums = (db.employees || [])
    .map((e) => parseInt(String(e.employeeId || '').replace(/\D/g, ''), 10))
    .filter((n) => !Number.isNaN(n));
  const nextNum = nums.length ? Math.max(...nums, 3430) + 1 : 3431;
  res.json({ nextId: String(nextNum) });
});

// EPF Forms
app.get('/api/epf-forms', requireAuth, (req, res) => {
  const db = loadDB();
  const forms = db.epfForms || [];
  if (req.query.employeeId) {
    return res.json(forms.find((f) => f.employeeId === req.query.employeeId) || null);
  }
  res.json(forms);
});

app.post('/api/epf-forms', requireAuth, (req, res) => {
  const db = loadDB();
  if (!db.epfForms) db.epfForms = [];
  const { employeeId, ...rest } = req.body || {};
  const idx = db.epfForms.findIndex((f) => f.employeeId === employeeId);
  const record = {
    id: idx >= 0 ? db.epfForms[idx].id : `epf-${Date.now()}`,
    employeeId,
    ...rest,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) db.epfForms[idx] = record;
  else db.epfForms.unshift(record);

  // Also mirror summary onto employee record
  const empIdx = (db.employees || []).findIndex((e) => e.id === employeeId);
  if (empIdx >= 0) db.employees[empIdx].epfForm11 = record;

  saveDB(db);
  res.status(201).json(record);
});

// Auth
app.post('/api/auth/login', authRateLimit(30, 15 * 60 * 1000), (req, res) => {
  const { email, password, role } = req.body || {};
  const db = loadDB();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase() && u.password === password
  );
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (user.status !== 'Active') {
    return res.status(403).json({ error: 'Account is deactivated. Contact Super Admin.' });
  }
  if (role && role !== 'all' && user.role !== role.toLowerCase().replace(/\s+/g, '')) {
    return res.status(403).json({ error: `Account does not have ${role} access` });
  }
  const { password: _pw, ...safeUser } = user;
  res.json({ user: safeUser, token: signSessionToken(user) });
});

async function sendResetEmail({ to, name, resetUrl }) {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT || 587);

  let transporter;
  let isTestAccount = false;

  if (smtpUser && smtpPass && !smtpUser.includes('your_')) {
    transporter = nodemailer.createTransport(
      smtpHost
        ? { host: smtpHost, port: smtpPort, secure: smtpPort === 465, auth: { user: smtpUser, pass: smtpPass } }
        : { service: 'gmail', auth: { user: smtpUser, pass: smtpPass } }
    );
  } else if (process.env.NODE_ENV === 'test') {
    const testAccount = await nodemailer.createTestAccount();
    isTestAccount = true;
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  } else {
    const err = new Error('SMTP email is not configured. Set SMTP_USER and SMTP_PASS (Gmail App Password) in .env to deliver reset emails.');
    err.statusCode = 503;
    throw err;
  }

  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || smtpUser || 'SK Facility Management <no-reply@skfacilitymanagement.com>',
    to,
    subject: 'SK Facility Management — Super Admin Password Reset Link',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#1e3a8a;margin-top:0;">Password Reset Request</h2>
        <p>Hello <strong>${escapeHtml(name || 'Super Admin')}</strong>,</p>
        <p>We received a request to reset your Super Admin password for <strong>SK Facility Management</strong>.</p>
        <p style="margin:24px 0;">
          <a href="${escapeHtml(resetUrl)}" style="background:#2563eb;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">
            Reset Password
          </a>
        </p>
        <p style="font-size:12px;color:#64748b;">Or copy this link into your browser:<br/>${escapeHtml(resetUrl)}</p>
        <p style="font-size:12px;color:#64748b;">This link expires in 30 minutes. If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  const previewUrl = isTestAccount ? nodemailer.getTestMessageUrl(info) : null;
  if (previewUrl) console.log('[Reset Email Preview]:', previewUrl);
  return { messageId: info.messageId, previewUrl, mode: isTestAccount ? 'ethereal-test' : 'smtp' };
}

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    }
    const db = loadDB();
    const user = (db.users || []).find((u) => String(u.email || '').toLowerCase() === email);
    if (!user || user.role !== 'superadmin') {
      return res.status(403).json({
        ok: false,
        error: 'Password reset via email is available for Super Admin accounts only. Please contact your Super Admin to reset your password.',
      });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ ok: false, error: 'This Super Admin account is inactive.' });
    }

    if (!Array.isArray(db.passwordResetTokens)) db.passwordResetTokens = [];
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 30 * 60 * 1000;
    db.passwordResetTokens = db.passwordResetTokens.filter((t) => t.email !== email && t.expiresAt > Date.now());
    db.passwordResetTokens.unshift({ token, userId: user.id, email, expiresAt, used: false });
    addAudit(db, 'FORGOT_PASSWORD', user.name, 'Auth', 'Requested Super Admin password reset', email);
    saveDB(db);

    const origin = req.headers.origin || `${req.protocol}://${req.get('host')}`;
    const resetUrl = `${origin}/reset-password?token=${token}`;
    await sendResetEmail({ to: user.email, name: user.name, resetUrl });

    res.json({
      ok: true,
      message: `Password reset link has been sent to ${user.email}. Please check your inbox (and spam folder).`,
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({ ok: false, error: err.message || 'Failed to send reset email.' });
  }
});

app.get('/api/auth/verify-reset-token', (req, res) => {
  const token = String(req.query.token || '').trim();
  if (!token) return res.status(400).json({ valid: false, error: 'Missing reset token.' });
  const db = loadDB();
  const entry = (db.passwordResetTokens || []).find((t) => t.token === token && !t.used && t.expiresAt > Date.now());
  if (!entry) return res.status(400).json({ valid: false, error: 'Invalid or expired reset link.' });
  const user = (db.users || []).find((u) => u.id === entry.userId);
  res.json({ valid: true, email: entry.email, name: user?.name || 'Super Admin' });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { token, newPassword } = req.body || {};
  if (!token) return res.status(400).json({ ok: false, error: 'Reset token is required.' });
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
  }
  const db = loadDB();
  const tokens = db.passwordResetTokens || [];
  const tIdx = tokens.findIndex((t) => t.token === token && !t.used && t.expiresAt > Date.now());
  if (tIdx === -1) {
    return res.status(400).json({ ok: false, error: 'Invalid or expired password reset link.' });
  }
  const uIdx = (db.users || []).findIndex((u) => u.id === tokens[tIdx].userId);
  if (uIdx === -1) {
    return res.status(404).json({ ok: false, error: 'User account not found.' });
  }
  db.users[uIdx].password = String(newPassword);
  db.passwordResetTokens[tIdx].used = true;
  addAudit(db, 'RESET_PASSWORD', db.users[uIdx].name, 'Auth', 'Completed Super Admin password reset', db.users[uIdx].email);
  saveDB(db);
  res.json({ ok: true, message: 'Password reset successful! You can now sign in with your new password.' });
});

// Super Admin: Manage Passwords for Admins, Managers, Supervisors
app.get('/api/users/passwords', requireAuth, requireRoles('superadmin'), (req, res) => {
  const db = loadDB();
  const list = (db.users || []).map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    phone: u.phone || '',
    department: u.department || '',
    assignedSites: u.assignedSites || [],
    status: u.status,
    password: u.password || '',
  }));
  res.json(list);
});

app.put('/api/users/:id/password', requireAuth, requireRoles('superadmin'), (req, res) => {
  const { password, phone, updatedBy } = req.body || {};
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  const db = loadDB();
  const idx = (db.users || []).findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  db.users[idx].password = String(password);
  if (phone !== undefined) db.users[idx].phone = String(phone).trim();
  addAudit(db, 'PASSWORD_UPDATE', updatedBy || 'Super Admin', 'User', `Updated password for ${db.users[idx].name}`, db.users[idx].email);
  saveDB(db);
  const u = db.users[idx];
  res.json({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    phone: u.phone || '',
    password: u.password,
    status: u.status,
  });
});

// Bootstrap / full state for dashboard convenience (authenticated)
app.get('/api/bootstrap', requireAuth, (_req, res) => {
  const db = loadDB();
  const safeUsers = (db.users || []).map(({ password: _p, ...rest }) => rest);
  const { passwordResetTokens: _prt, ...safeDb } = db;
  const now = Date.now();
  const activeRecycle = (db.recycleBin || []).filter((r) => !r.expiresAt || r.expiresAt > now);
  res.json({
    wageTemplates: [],
    payrollRecords: [],
    sentSalarySlips: [],
    externalClients: [],
    notifications: [],
    chatMessages: [],
    ...safeDb,
    recycleBin: activeRecycle,
    users: safeUsers,
  });
});

// Profile update (own profile or superadmin)
app.put('/api/profile/:id', requireAuth, (req, res) => {
  if (req.authUser.id !== req.params.id && req.authUser.role !== 'superadmin') {
    return res.status(403).json({ error: 'Forbidden: cannot update another user profile.' });
  }
  const db = loadDB();
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  const { name, phone, department, assignedSites, photo } = req.body || {};
  db.users[idx] = {
    ...db.users[idx],
    ...(name !== undefined ? { name } : {}),
    ...(phone !== undefined ? { phone } : {}),
    ...(department !== undefined ? { department } : {}),
    ...(assignedSites !== undefined ? { assignedSites } : {}),
    ...(photo !== undefined ? { photo } : {}),
  };
  saveDB(db);
  const { password: _p, ...safeUser } = db.users[idx];
  res.json(safeUser);
});

// Generic CRUD factory (authenticated)
function registerCrud(route, key, idPrefix, entityName) {
  app.get(`/api/${route}`, requireAuth, (_req, res) => {
    const db = loadDB();
    if (key === 'users') {
      return res.json((db[key] || []).map(({ password: _p, ...rest }) => rest));
    }
    res.json(db[key] || []);
  });

  app.post(`/api/${route}`, requireAuth, (req, res) => {
    if (key === 'users') {
      if (!['superadmin', 'admin'].includes(req.authUser.role)) {
        return res.status(403).json({ error: 'Forbidden: only Admin/Super Admin can create users.' });
      }
      if (req.body?.role === 'superadmin' && req.authUser.role !== 'superadmin') {
        return res.status(403).json({ error: 'Forbidden: only Super Admin can create Super Admin accounts.' });
      }
    }
    const db = loadDB();
    if (!Array.isArray(db[key])) db[key] = [];

    // Duplicate Employee Prevention + Notification
    if (key === 'employees') {
      const empId = String(req.body?.employeeId || '').trim();
      const aadhar = String(req.body?.aadharNumber || '').replace(/\s+/g, '');
      const phone = String(req.body?.phone || '').replace(/\D/g, '');
      const nameLower = String(req.body?.name || '').trim().toLowerCase();
      const siteLower = String(req.body?.siteName || '').trim().toLowerCase();
      const dup = (db.employees || []).find((e) =>
        (empId && String(e.employeeId || '').trim() === empId) ||
        (aadhar.length >= 6 && String(e.aadharNumber || '').replace(/\s+/g, '') === aadhar) ||
        (phone.length >= 10 && String(e.phone || '').replace(/\D/g, '') === phone) ||
        (nameLower && siteLower && String(e.name || '').trim().toLowerCase() === nameLower && String(e.siteName || '').trim().toLowerCase() === siteLower)
      );
      if (dup) {
        return res.status(409).json({
          error: `Duplicate employee detected: ${dup.name} (ID: ${dup.employeeId}) already exists at ${dup.siteName}.`,
        });
      }
    }

    const item = {
      id: `${idPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...req.body,
    };
    db[key].unshift(item);

    if (key === 'employees') {
      if (!Array.isArray(db.notifications)) db.notifications = [];
      db.notifications.unshift({
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        type: 'employee_added',
        title: 'New Employee Added',
        message: `${item.name} (ID: ${item.employeeId || 'N/A'}) added at ${item.siteName} by ${req.authUser?.name || 'Staff'}`,
        siteName: item.siteName,
        targetRoles: ['superadmin', 'admin', 'manager'],
        createdAt: new Date().toISOString(),
        readBy: [],
      });
      if (db.notifications.length > 100) db.notifications = db.notifications.slice(0, 100);
    }

    addAudit(db, 'CREATE', req.authUser?.name || req.body?.createdBy || 'System', entityName, `Created ${entityName}`, item.name || item.title || item.invoiceNo || item.id);
    saveDB(db);
    if (key === 'users') {
      const { password: _p, ...safeUser } = item;
      return res.status(201).json(safeUser);
    }
    res.status(201).json(item);
  });

  app.put(`/api/${route}/:id`, requireAuth, (req, res) => {
    if (key === 'users') {
      if (!['superadmin', 'admin'].includes(req.authUser.role)) {
        return res.status(403).json({ error: 'Forbidden: only Admin/Super Admin can update users.' });
      }
      if (req.body?.role === 'superadmin' && req.authUser.role !== 'superadmin') {
        return res.status(403).json({ error: 'Forbidden: cannot escalate role to Super Admin.' });
      }
    }
    const db = loadDB();
    const idx = (db[key] || []).findIndex((x) => x.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: `${entityName} not found` });
    db[key][idx] = { ...db[key][idx], ...req.body };
    addAudit(db, 'UPDATE', req.authUser?.name || req.body?.updatedBy || 'System', entityName, `Updated ${entityName}`, db[key][idx].name || db[key][idx].title || db[key][idx].id);
    saveDB(db);
    if (key === 'users') {
      const { password: _p, ...safeUser } = db[key][idx];
      return res.json(safeUser);
    }
    res.json(db[key][idx]);
  });

  app.delete(`/api/${route}/:id`, requireAuth, (req, res) => {
    if (key === 'users' && !['superadmin', 'admin'].includes(req.authUser.role)) {
      return res.status(403).json({ error: 'Forbidden: only Admin/Super Admin can delete users.' });
    }
    const db = loadDB();
    const idx = (db[key] || []).findIndex((x) => x.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: `${entityName} not found` });
    const [removed] = db[key].splice(idx, 1);
    if (!Array.isArray(db.recycleBin)) db.recycleBin = [];
    db.recycleBin.unshift({
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      entityType: entityName,
      key,
      route,
      label: removed.name || removed.title || removed.invoiceNo || removed.company || removed.id,
      data: removed,
      deletedBy: req.authUser?.name || 'System',
      deletedAt: new Date().toISOString(),
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    addAudit(db, 'DELETE', req.authUser?.name || 'System', entityName, `Moved ${entityName} to Recycle Bin (7-day recovery)`, removed.name || removed.title || removed.id);
    saveDB(db);
    res.json({ ok: true, id: req.params.id, recycled: true });
  });
}

registerCrud('sites', 'sites', 'site', 'Site');
registerCrud('employees', 'employees', 'emp', 'Employee');
registerCrud('tasks', 'tasks', 'task', 'Task');
registerCrud('trainings', 'trainings', 'trn', 'Training/Briefing');
registerCrud('work-queries', 'workQueries', 'wq', 'Work Query');
registerCrud('inventory', 'inventory', 'inv', 'Inventory Item');
registerCrud('machines', 'machines', 'mach', 'Machine');
registerCrud('machine-updates', 'machineUpdates', 'mupd', 'Machine Update');
registerCrud('invoices', 'invoices', 'inv', 'Invoice');
registerCrud('expenses', 'expenses', 'exp', 'Expense');
registerCrud('site-visits', 'siteVisits', 'sv', 'Site Visit');
registerCrud('crm/clients', 'crmClients', 'client', 'Client');
registerCrud('crm/leads', 'crmLeads', 'lead', 'Lead');
registerCrud('crm/comms', 'crmComms', 'comm', 'Communication');
registerCrud('leaves', 'leaves', 'lv', 'Leave');
registerCrud('salary-structures', 'salaryStructures', 'sal', 'Salary Structure');
registerCrud('deductions', 'deductions', 'ded', 'Deduction/Advance');
registerCrud('grooming', 'groomingRecords', 'grm', 'Grooming');
registerCrud('incidents', 'incidents', 'inc', 'Incident');
registerCrud('cleaning-photos', 'cleaningPhotos', 'cp', 'Cleaning Photo');
registerCrud('wage-templates', 'wageTemplates', 'wt', 'Wage Template');
registerCrud('payroll-records', 'payrollRecords', 'pay', 'Payroll Record');
registerCrud('external-clients', 'externalClients', 'extc', 'External Client');

// Recycle Bin (7-day recovery)
app.get('/api/recycle-bin', requireAuth, requireRoles('superadmin', 'admin'), (_req, res) => {
  const db = loadDB();
  const now = Date.now();
  const active = (db.recycleBin || []).filter((r) => !r.expiresAt || r.expiresAt > now);
  if (active.length !== (db.recycleBin || []).length) {
    db.recycleBin = active;
    saveDB(db);
  }
  res.json(active);
});

app.post('/api/recycle-bin/:id/restore', requireAuth, requireRoles('superadmin', 'admin'), (req, res) => {
  const db = loadDB();
  const idx = (db.recycleBin || []).findIndex((r) => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Recycle bin item not found' });
  const entry = db.recycleBin[idx];
  if (entry.expiresAt && entry.expiresAt <= Date.now()) {
    db.recycleBin.splice(idx, 1);
    saveDB(db);
    return res.status(410).json({ error: 'Recovery window (7 days) has expired.' });
  }
  if (!Array.isArray(db[entry.key])) db[entry.key] = [];
  db[entry.key].unshift(entry.data);
  db.recycleBin.splice(idx, 1);
  addAudit(db, 'RESTORE', req.authUser?.name || 'Admin', entry.entityType, `Restored ${entry.entityType} from Recycle Bin`, entry.label);
  saveDB(db);
  res.json({ ok: true, restored: entry.data });
});

app.delete('/api/recycle-bin/:id', requireAuth, requireRoles('superadmin', 'admin'), (req, res) => {
  const db = loadDB();
  const idx = (db.recycleBin || []).findIndex((r) => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Item not found' });
  db.recycleBin.splice(idx, 1);
  saveDB(db);
  res.json({ ok: true });
});

// Notifications
app.get('/api/notifications', requireAuth, (req, res) => {
  const db = loadDB();
  const list = (db.notifications || []).filter((n) => !n.targetRoles || n.targetRoles.includes(req.authUser.role));
  res.json(list);
});

app.post('/api/notifications/mark-read', requireAuth, (req, res) => {
  const db = loadDB();
  for (const n of db.notifications || []) {
    if (!Array.isArray(n.readBy)) n.readBy = [];
    if (!n.readBy.includes(req.authUser.id)) n.readBy.push(req.authUser.id);
  }
  saveDB(db);
  res.json({ ok: true });
});

// Payroll: Send Salary Slips to Employees / Supervisors / Managers / Admins
app.post('/api/payroll/send-slips', requireAuth, requireRoles('superadmin', 'admin'), (req, res) => {
  const { month, slips = [] } = req.body || {};
  const db = loadDB();
  if (!Array.isArray(db.sentSalarySlips)) db.sentSalarySlips = [];
  const sentAt = new Date().toISOString();
  let count = 0;
  for (const s of slips) {
    const id = `slip-${month}-${s.employeeId}`;
    const rec = { ...s, id, month, sentAt, sentBy: req.authUser?.name || 'Admin' };
    const idx = db.sentSalarySlips.findIndex((x) => x.id === id);
    if (idx >= 0) db.sentSalarySlips[idx] = rec;
    else db.sentSalarySlips.unshift(rec);
    count++;
  }
  addAudit(db, 'PAYROLL_SEND', req.authUser?.name || 'Admin', 'Payroll', `Sent ${count} salary slips for ${month}`, month);
  saveDB(db);
  res.json({ ok: true, count });
});

// Invoices: Part-Payment, Advance, Settlement & Excel Import
app.post('/api/invoices/:id/payments', requireAuth, (req, res) => {
  const { amount, paymentType = 'Part Payment', paymentMode = 'Bank Transfer', reference = '', date, time, notes = '' } = req.body || {};
  const amt = Number(amount || 0);
  if (!(amt > 0)) return res.status(400).json({ error: 'Payment amount must be greater than 0' });
  const db = loadDB();
  const idx = (db.invoices || []).findIndex((i) => i.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Invoice not found' });
  const inv = db.invoices[idx];
  const payments = Array.isArray(inv.payments) ? inv.payments : [];
  const totalAmount = Number(inv.totalAmount || inv.netTaxableValue || 0);
  const existingPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const remainingDue = Math.max(0, totalAmount - existingPaid);
  if (amt > remainingDue) {
    return res.status(400).json({
      error: `Payment amount (₹${amt.toLocaleString('en-IN')}) cannot exceed remaining invoice balance due (₹${remainingDue.toLocaleString('en-IN')}).`,
    });
  }
  const payment = {
    id: `pay-${Date.now()}`,
    amount: amt,
    paymentType,
    paymentMode,
    reference,
    date: date || new Date().toISOString().split('T')[0],
    time: time || new Date().toTimeString().slice(0, 5),
    notes,
    recordedBy: req.authUser?.name || 'Admin',
  };
  payments.unshift(payment);
  const paidAmount = existingPaid + amt;
  const balanceDue = Math.max(0, totalAmount - paidAmount);
  const status = balanceDue <= 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : inv.status || 'Pending';
  db.invoices[idx] = { ...inv, payments, paidAmount, balanceDue, status, paidDate: status === 'Paid' ? payment.date : inv.paidDate };
  addAudit(db, 'PAYMENT', req.authUser?.name || 'Admin', 'Invoice', `${paymentType} of ₹${amt} on ${inv.invoiceNo}`, inv.clientName || inv.siteName);
  saveDB(db);
  res.json(db.invoices[idx]);
});

app.post('/api/invoices/import', requireAuth, (req, res) => {
  const { rows = [] } = req.body || {};
  if (!Array.isArray(rows) || !rows.length) return res.status(400).json({ error: 'No rows provided to import' });
  const db = loadDB();
  if (!Array.isArray(db.invoices)) db.invoices = [];
  const imported = [];
  for (const r of rows) {
    const total = Number(r.totalAmount || r.amount || r.Amount || 0);
    const paid = Number(r.paidAmount || r.paid || 0);
    const inv = {
      id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      invoiceNo: String(r.invoiceNo || r['Invoice No'] || `SK-IMP-${Math.floor(1000 + Math.random() * 9000)}`),
      invoiceType: r.invoiceType || 'Tax',
      siteName: String(r.siteName || r.Site || 'External'),
      clientName: String(r.clientName || r['Party Name'] || r.Client || 'External Client'),
      isExternal: Boolean(r.isExternal || !r.siteName || r.siteName === 'External'),
      servicePeriod: String(r.servicePeriod || r.Period || ''),
      netTaxableValue: Number(r.netTaxableValue || total),
      totalAmount: total,
      paidAmount: paid,
      balanceDue: Math.max(0, total - paid),
      status: paid >= total && total > 0 ? 'Paid' : paid > 0 ? 'Partial' : (r.status || 'Pending'),
      dueDate: String(r.dueDate || r['Due Date'] || new Date().toISOString().split('T')[0]),
      payments: paid > 0 ? [{ id: `pay-imp-${Date.now()}`, amount: paid, paymentType: 'Advance', paymentMode: 'Imported', date: new Date().toISOString().split('T')[0] }] : [],
    };
    db.invoices.unshift(inv);
    imported.push(inv);
  }
  addAudit(db, 'IMPORT', req.authUser?.name || 'Admin', 'Invoice', `Imported ${imported.length} invoices from Excel/CSV`, '');
  saveDB(db);
  res.status(201).json({ ok: true, count: imported.length, invoices: imported });
});

// Team Chat System (Super Admin, Admin, Manager, Supervisor)
app.get('/api/chat/messages', requireAuth, (req, res) => {
  const db = loadDB();
  const channel = String(req.query.channel || '');
  const list = (db.chatMessages || []).filter((m) => !channel || m.channel === channel);
  res.json(list);
});

app.post('/api/chat/messages', requireAuth, (req, res) => {
  const { channel = 'group:all', text = '', mentions = [], attachment = null } = req.body || {};
  if (!String(text).trim() && !attachment) {
    return res.status(400).json({ error: 'Message text or attachment is required' });
  }
  const db = loadDB();
  if (!Array.isArray(db.chatMessages)) db.chatMessages = [];
  const msg = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    channel,
    senderId: req.authUser.id,
    senderName: req.authUser.name,
    senderRole: req.authUser.role,
    text: String(text || ''),
    mentions: Array.isArray(mentions) ? mentions : [],
    attachment,
    createdAt: new Date().toISOString(),
  };
  db.chatMessages.push(msg);
  if (db.chatMessages.length > 500) db.chatMessages = db.chatMessages.slice(-500);
  saveDB(db);
  res.status(201).json(msg);
});

// Users CRUD (strips passwords on GET, requires Admin/Super Admin)
app.get('/api/users', requireAuth, (_req, res) => {
  const db = loadDB();
  res.json(db.users.map(({ password: _p, ...rest }) => rest));
});

app.post('/api/users', requireAuth, requireRoles('superadmin', 'admin'), (req, res) => {
  if (req.body?.role === 'superadmin' && req.authUser.role !== 'superadmin') {
    return res.status(403).json({ error: 'Forbidden: only Super Admin can create Super Admin accounts.' });
  }
  const db = loadDB();
  const exists = db.users.some((u) => u.email.toLowerCase() === String(req.body.email || '').toLowerCase());
  if (exists) return res.status(409).json({ error: 'Email already exists' });
  const newUser = {
    id: `usr-${Date.now()}`,
    status: 'Active',
    assignedSites: [],
    joinDate: new Date().toISOString().split('T')[0],
    ...req.body,
    password: req.body.password || 'demo@123',
  };
  db.users.unshift(newUser);
  addAudit(db, 'CREATE', req.authUser?.name || 'Super Admin', 'User', `Created ${newUser.role}`, newUser.email);
  saveDB(db);
  const { password: _p, ...safeUser } = newUser;
  res.status(201).json(safeUser);
});

app.put('/api/users/:id', requireAuth, requireRoles('superadmin', 'admin'), (req, res) => {
  if (req.body?.role === 'superadmin' && req.authUser.role !== 'superadmin') {
    return res.status(403).json({ error: 'Forbidden: cannot escalate role to Super Admin.' });
  }
  const db = loadDB();
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  db.users[idx] = { ...db.users[idx], ...req.body };
  saveDB(db);
  const { password: _p, ...safeUser } = db.users[idx];
  res.json(safeUser);
});

app.delete('/api/users/:id', requireAuth, requireRoles('superadmin', 'admin'), (req, res) => {
  const db = loadDB();
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  db.users.splice(idx, 1);
  saveDB(db);
  res.json({ ok: true });
});

// Attendance upsert
app.get('/api/attendance', requireAuth, (req, res) => {
  const db = loadDB();
  const { date, siteName } = req.query;
  let list = db.attendance;
  if (date) list = list.filter((a) => a.date === date);
  if (siteName && siteName !== 'All Sites') list = list.filter((a) => a.siteName === siteName);
  res.json(list);
});

app.post('/api/attendance/mark', requireAuth, (req, res) => {
  const db = loadDB();
  const { date, employeeId, status, checkIn, checkOut, hours, shift, photoCaptured, capturedPhoto, faceConfidence, faceVerified } = req.body;
  const emp = db.employees.find((e) => e.id === employeeId);
  if (!emp) return res.status(404).json({ error: 'Employee not found' });

  const idx = db.attendance.findIndex((a) => a.date === date && a.employeeId === employeeId);
  const record = {
    id: idx >= 0 ? db.attendance[idx].id : `att-${date}-${employeeId}`,
    date,
    employeeId,
    empCode: emp.employeeId,
    employeeName: emp.name,
    siteName: emp.siteName,
    department: emp.department,
    shift: shift || emp.shift || 'General Shift',
    status: status || 'Present',
    checkIn: checkIn !== undefined ? checkIn : (idx >= 0 ? db.attendance[idx].checkIn : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
    checkOut: checkOut !== undefined ? checkOut : (idx >= 0 ? db.attendance[idx].checkOut : ''),
    hours: hours !== undefined ? hours : (status === 'Present' ? '8.0' : '0'),
    location: `${emp.siteName} Gate`,
    photoCaptured: photoCaptured ?? (idx >= 0 ? db.attendance[idx].photoCaptured : false),
    capturedPhoto: capturedPhoto ?? (idx >= 0 ? db.attendance[idx].capturedPhoto : ''),
    faceConfidence: faceConfidence ?? (idx >= 0 ? db.attendance[idx].faceConfidence : ''),
    faceVerified: faceVerified ?? (idx >= 0 ? db.attendance[idx].faceVerified : false),
  };

  if (idx >= 0) db.attendance[idx] = record;
  else db.attendance.unshift(record);
  saveDB(db);
  res.json(record);
});

// Self check-in / break bar for Admin, Manager, Supervisor
app.post('/api/checkin/:userId', (req, res) => {
  const db = loadDB();
  const { action } = req.body; // 'checkin' | 'breakin' | 'breakout' | 'checkout'
  const key = `${req.params.userId}_${new Date().toISOString().split('T')[0]}`;
  const current = db.checkInLogs[key] || {
    status: 'Not Started',
    checkInTime: null,
    breakInTime: null,
    breakOutTime: null,
    checkOutTime: null,
    hours: '0.0h',
  };
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (action === 'checkin') {
    current.status = 'Checked In';
    current.checkInTime = nowStr;
    current.hours = '0.1h';
  } else if (action === 'breakin') {
    current.status = 'On Break';
    current.breakInTime = nowStr;
  } else if (action === 'breakout') {
    current.status = 'Checked In';
    current.breakOutTime = nowStr;
  } else if (action === 'checkout') {
    current.status = 'Completed';
    current.checkOutTime = nowStr;
    current.hours = '8.0h';
  }
  db.checkInLogs[key] = current;
  saveDB(db);
  res.json(current);
});

// Bulk delete employees (moves to Recycle Bin)
app.post('/api/employees/bulk-delete', requireAuth, (req, res) => {
  const { ids } = req.body || {};
  const db = loadDB();
  const idSet = new Set(ids || []);
  if (!Array.isArray(db.recycleBin)) db.recycleBin = [];
  const toDelete = (db.employees || []).filter((e) => idSet.has(e.id));
  for (const emp of toDelete) {
    db.recycleBin.unshift({
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      entityType: 'Employee',
      key: 'employees',
      route: 'employees',
      label: emp.name || emp.employeeId,
      data: emp,
      deletedBy: req.authUser?.name || 'System',
      deletedAt: new Date().toISOString(),
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
  }
  db.employees = (db.employees || []).filter((e) => !idSet.has(e.id));
  saveDB(db);
  res.json({ ok: true, deleted: toDelete.length });
});

// Shift deployment save
app.post('/api/shift-deployments', (req, res) => {
  const { key, data } = req.body || {};
  const db = loadDB();
  db.shiftDeployments[key] = data;
  saveDB(db);
  res.json({ ok: true });
});

// Serve built frontend if dist exists
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`SK Facility Management API running on http://localhost:${PORT}`);
  });
}

module.exports = app;
