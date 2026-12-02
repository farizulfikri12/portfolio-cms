const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { pool } = require('./db');
const config = require('./config');
const { requireAuth } = require('./middleware/auth');
const schemas = require('./validators/schemas');
const contactMessages = require('./repositories/contactMessages');
const profileRepo = require('./repositories/profile');
const skillsRepo = require('./repositories/skills');
const experienceRepo = require('./repositories/experience');
const { createStorage, safeKey } = require('./storage');

const PLACEHOLDER_SECRETS = new Set([
  'change-me-in-prod',
  'changeme',
  'secret',
  'jwt-secret',
  'your-secret-here',
]);

function assertJwtSecret(secret) {
  const value = String(secret || '').trim();
  if (value.length < 32 || PLACEHOLDER_SECRETS.has(value.toLowerCase())) {
    throw new Error('JWT_SECRET must be at least 32 characters and must not be a placeholder');
  }
}

assertJwtSecret(config.jwtSecret);

const app = express();

function trustDockerProxy(ip) {
  const trusted = String(process.env.TRUSTED_PROXY || '').split(',').map((item) => item.trim()).filter(Boolean);
  const value = String(ip || '').replace(/^::ffff:/i, '');
  return trusted.includes(value);
}

app.set('trust proxy', trustDockerProxy);
app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());
fs.mkdirSync(config.uploadDir, { recursive: true });
const storage = createStorage(config);
if (storage.enabled) {
  app.get('/uploads/:name', asyncHandler(async (req, res, next) => {
    if (!safeKey(req.params.name)) return fail(res, 400, 'VALIDATION', 'Invalid file');
    let obj;
    try {
      obj = await storage.open(req.params.name);
    } catch (error) {
      console.error('R2 read failed', error && error.name);
      return fail(res, 502, 'STORAGE', 'Could not read the file');
    }
    if (!obj) return next();
    res.set('Content-Type', obj.contentType);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cache-Control', 'public, max-age=86400');
    obj.stream.on('error', next);
    obj.stream.pipe(res);
  }));
}
app.use('/uploads', express.static(path.resolve(config.uploadDir)));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
});
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

function ok(res, data, status = 200) { res.status(status).json({ data }); }
function fail(res, status, code, message) { res.status(status).json({ error: { code, message } }); }
function asyncHandler(fn) {
  return (req, res, next) => { Promise.resolve(fn(req, res, next)).catch(next); };
}
function parseBody(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) return { error: result.error.flatten() };
  return { data: result.data };
}
function cookieOptions(req) {
  const proto = String(req.get('x-forwarded-proto') || '').split(',')[0].trim();
  const secure = proto ? proto === 'https' : req.secure === true;
  return { httpOnly: true, sameSite: 'lax', secure, path: '/' };
}
function blankToNull(value) {
  if (value === undefined || value === null || value === '') return null;
  return value;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function invalidId(res, id) {
  if (!UUID.test(id)) {
    fail(res, 400, 'VALIDATION', 'Invalid id');
    return true;
  }
  return false;
}
async function removeFile(filePath) {
  if (!filePath) return;
  await fs.promises.unlink(filePath).catch(() => {});
}
async function imageType(filePath) {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buf, 0, 12, 0);
    if (bytesRead >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (bytesRead >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
    if (bytesRead >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
    return null;
  } finally {
    await handle.close();
  }
}

app.post('/api/auth/login', loginLimiter, asyncHandler(async (req, res) => {
  const parsed = parseBody(schemas.loginSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  const { email, password } = parsed.data;
  const found = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
  const user = found.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return fail(res, 401, 'AUTH', 'Invalid credentials');
  }
  const token = jwt.sign({ id: user.id, email: user.email }, config.jwtSecret, { expiresIn: '8h' });
  res.cookie('token', token, cookieOptions(req));
  ok(res, { user: { id: user.id, email: user.email } });
}));
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token', cookieOptions(req));
  res.status(204).send();
});
app.get('/api/auth/me', requireAuth, (req, res) => ok(res, { user: req.user }));

app.get('/api/profile', asyncHandler(async (req, res) => {
  ok(res, await profileRepo.get());
}));
app.put('/api/profile', requireAuth, asyncHandler(async (req, res) => {
  const parsed = parseBody(schemas.profileSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  ok(res, await profileRepo.upsert(parsed.data));
}));

app.get('/api/projects', asyncHandler(async (req, res) => {
  const result = await pool.query("SELECT * FROM projects WHERE status='published' ORDER BY sort_order ASC, created_at DESC");
  ok(res, result.rows);
}));
app.get('/api/projects/:slug', asyncHandler(async (req, res) => {
  const result = await pool.query("SELECT * FROM projects WHERE slug=$1 AND status='published'", [req.params.slug]);
  if (!result.rows[0]) return fail(res, 404, 'NOT_FOUND', 'Project not found');
  ok(res, result.rows[0]);
}));
app.get('/api/admin/projects', requireAuth, asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT * FROM projects ORDER BY sort_order ASC, created_at DESC');
  ok(res, result.rows);
}));
app.post('/api/admin/projects', requireAuth, asyncHandler(async (req, res) => {
  const parsed = parseBody(schemas.projectSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  const body = parsed.data;
  try {
    const result = await pool.query(
      `INSERT INTO projects(title,slug,summary,description,tech_stack,demo_url,repo_url,status,sort_order) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [body.title, body.slug, body.summary, body.description, body.tech_stack, blankToNull(body.demo_url), blankToNull(body.repo_url), body.status, body.sort_order]
    );
    ok(res, result.rows[0], 201);
  } catch (error) {
    if (error.code === '23505') return fail(res, 409, 'CONFLICT', 'Slug already exists');
    throw error;
  }
}));
app.put('/api/admin/projects/:id', requireAuth, asyncHandler(async (req, res) => {
  if (invalidId(res, req.params.id)) return;
  const parsed = parseBody(schemas.projectSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  const body = parsed.data;
  try {
    const result = await pool.query(
      `UPDATE projects SET title=$1,slug=$2,summary=$3,description=$4,tech_stack=$5,demo_url=$6,repo_url=$7,status=$8,sort_order=$9,updated_at=now() WHERE id=$10 RETURNING *`,
      [body.title, body.slug, body.summary, body.description, body.tech_stack, blankToNull(body.demo_url), blankToNull(body.repo_url), body.status, body.sort_order, req.params.id]
    );
    if (!result.rows[0]) return fail(res, 404, 'NOT_FOUND', 'Not found');
    ok(res, result.rows[0]);
  } catch (error) {
    if (error.code === '23505') return fail(res, 409, 'CONFLICT', 'Slug already exists');
    throw error;
  }
}));
app.delete('/api/admin/projects/:id', requireAuth, asyncHandler(async (req, res) => {
  if (invalidId(res, req.params.id)) return;
  const existing = await pool.query('DELETE FROM projects WHERE id=$1 RETURNING image_url', [req.params.id]);
  if (existing.rows[0] && existing.rows[0].image_url) await storage.removeUrl(existing.rows[0].image_url);
  res.status(204).send();
}));

const upload = multer({
  dest: config.uploadDir,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return cb(new Error('Invalid file type'));
    cb(null, true);
  },
});
app.post('/api/admin/projects/:id/image', requireAuth, upload.single('image'), asyncHandler(async (req, res) => {
  if (invalidId(res, req.params.id)) {
    await removeFile(req.file && req.file.path);
    return;
  }
  if (!req.file) return fail(res, 400, 'VALIDATION', 'No file');
  const contentType = await imageType(req.file.path);
  if (!contentType) {
    await removeFile(req.file.path);
    return fail(res, 400, 'VALIDATION', 'Invalid file type');
  }
  const existing = await pool.query('SELECT image_url FROM projects WHERE id=$1', [req.params.id]);
  if (!existing.rows[0]) {
    await removeFile(req.file.path);
    return fail(res, 404, 'NOT_FOUND', 'Not found');
  }
  let url;
  try {
    url = await storage.putFile(req.file.filename, req.file.path, contentType);
    const result = await pool.query('UPDATE projects SET image_url=$1,updated_at=now() WHERE id=$2 RETURNING *', [url, req.params.id]);
    if (!result.rows[0]) {
      await storage.removeUrl(url);
      return fail(res, 404, 'NOT_FOUND', 'Not found');
    }
    if (existing.rows[0].image_url && existing.rows[0].image_url !== url) {
      await storage.removeUrl(existing.rows[0].image_url);
    }
    ok(res, result.rows[0]);
  } catch (error) {
    if (url) await storage.removeUrl(url);
    else await removeFile(req.file.path);
    throw error;
  }
}));

app.get('/api/skills', asyncHandler(async (req, res) => { ok(res, await skillsRepo.list()); }));
app.get('/api/admin/skills', requireAuth, asyncHandler(async (req, res) => { ok(res, await skillsRepo.list()); }));
app.post('/api/admin/skills', requireAuth, asyncHandler(async (req, res) => {
  const parsed = parseBody(schemas.skillSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  ok(res, await skillsRepo.create(parsed.data), 201);
}));
app.put('/api/admin/skills/:id', requireAuth, asyncHandler(async (req, res) => {
  if (invalidId(res, req.params.id)) return;
  const parsed = parseBody(schemas.skillSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  const row = await skillsRepo.update(req.params.id, parsed.data);
  if (!row) return fail(res, 404, 'NOT_FOUND', 'Not found');
  ok(res, row);
}));
app.delete('/api/admin/skills/:id', requireAuth, asyncHandler(async (req, res) => {
  if (invalidId(res, req.params.id)) return;
  await skillsRepo.remove(req.params.id);
  res.status(204).send();
}));

app.get('/api/experience', asyncHandler(async (req, res) => { ok(res, await experienceRepo.list()); }));
app.get('/api/admin/experience', requireAuth, asyncHandler(async (req, res) => { ok(res, await experienceRepo.list()); }));
app.post('/api/admin/experience', requireAuth, asyncHandler(async (req, res) => {
  const parsed = parseBody(schemas.experienceSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  ok(res, await experienceRepo.create(parsed.data), 201);
}));
app.put('/api/admin/experience/:id', requireAuth, asyncHandler(async (req, res) => {
  if (invalidId(res, req.params.id)) return;
  const parsed = parseBody(schemas.experienceSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  const row = await experienceRepo.update(req.params.id, parsed.data);
  if (!row) return fail(res, 404, 'NOT_FOUND', 'Not found');
  ok(res, row);
}));
app.delete('/api/admin/experience/:id', requireAuth, asyncHandler(async (req, res) => {
  if (invalidId(res, req.params.id)) return;
  await experienceRepo.remove(req.params.id);
  res.status(204).send();
}));

app.post('/api/contact', contactLimiter, asyncHandler(async (req, res) => {
  const parsed = parseBody(schemas.contactSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  ok(res, await contactMessages.create(parsed.data), 201);
}));
app.get('/api/admin/messages', requireAuth, asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const offset = (page - 1) * pageSize;
  const [items, total] = await Promise.all([
    contactMessages.list({ limit: pageSize, offset }),
    contactMessages.count(),
  ]);
  ok(res, { items, total, page, pageSize });
}));
app.put('/api/admin/messages/:id', requireAuth, asyncHandler(async (req, res) => {
  if (invalidId(res, req.params.id)) return;
  const parsed = parseBody(schemas.messageSchema, req.body);
  if (parsed.error) return fail(res, 400, 'VALIDATION', JSON.stringify(parsed.error));
  const row = await contactMessages.update(req.params.id, parsed.data);
  if (!row) return fail(res, 404, 'NOT_FOUND', 'Not found');
  ok(res, row);
}));
app.patch('/api/admin/messages/:id/read', requireAuth, asyncHandler(async (req, res) => {
  if (invalidId(res, req.params.id)) return;
  const isRead = !!req.body.is_read;
  const result = await pool.query('UPDATE contact_messages SET is_read=$1 WHERE id=$2 RETURNING *', [isRead, req.params.id]);
  if (!result.rows[0]) return fail(res, 404, 'NOT_FOUND', 'Not found');
  ok(res, result.rows[0]);
}));

app.get('/api/admin/dashboard', requireAuth, asyncHandler(async (req, res) => {
  const [projects, skills, experience, unread] = await Promise.all([
    pool.query('SELECT COUNT(*)::int c FROM projects'),
    pool.query('SELECT COUNT(*)::int c FROM skills'),
    pool.query('SELECT COUNT(*)::int c FROM experience'),
    pool.query('SELECT COUNT(*)::int c FROM contact_messages WHERE is_read=false'),
  ]);
  ok(res, {
    projects: projects.rows[0].c,
    skills: skills.rows[0].c,
    experience: experience.rows[0].c,
    unreadMessages: unread.rows[0].c,
  });
}));

app.get('/healthz', (req, res) => res.status(200).json({ status: 'ok' }));
app.get('/readyz', asyncHandler(async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ready' });
  } catch (error) {
    res.status(503).json({ status: 'not-ready' });
  }
}));

app.use((err, req, res, next) => {
  if (req.file) removeFile(req.file.path);
  if (res.headersSent) return next(err);
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File too large' : 'Upload failed';
    return fail(res, 400, 'VALIDATION', message);
  }
  if (err && err.message === 'Invalid file type') return fail(res, 400, 'VALIDATION', 'Invalid file type');
  if (err && err.code === '23505') return fail(res, 409, 'CONFLICT', 'Already exists');
  if (err && ['22P02', '22003', '22007', '22008', '23502', '23514'].includes(err.code)) {
    return fail(res, 400, 'VALIDATION', 'Invalid value');
  }
  console.error(err);
  return fail(res, 500, 'SERVER', 'Internal error');
});

app.listen(config.port, () => console.log(`Backend listening on ${config.port}; uploads on ${storage.label}`));
module.exports = app;
