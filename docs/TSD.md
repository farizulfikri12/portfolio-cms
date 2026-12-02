# TSD — Portfolio Website with CMS

## Project
- **Name:** Portfolio CMS
- **Target folder:** `/Users/farizul.fikri/Portofolio-ai-based/portfolio-cms`
- **Stack:** Vue 3 (Vite) frontend, Node.js/Express backend, PostgreSQL.

## 1. Architecture
- Monorepo npm workspaces: `apps/web` (Vue, `@portfolio/web`), `apps/api` (Express, `@portfolio/api`), `docs/`. Root `package.json` menjalankan tiap app dengan `npm run <script> --workspace=...`. Lockfile ada di root.
- Backend layered: routes → controllers → services → repositories (pg).
- Auth: JWT in httpOnly cookie, bcrypt password hash.
- Uploads: Multer checks jpg/png/webp, then stores the file. With `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY` set together, the object goes to a private Cloudflare R2 bucket and the API serves it at `/uploads/:name`. Without those four, the file stays in `apps/api/uploads/`. Deleting a project removes its image.
- DB migrations: SQL files in `apps/api/migrations/`.

## 2. Folder Structure (backend)
```
apps/api/
  src/
    index.js        # app bootstrap
    config.js       # env
    db.js           # pg pool
    middleware/     # auth, validate, error, rateLimit
    routes/         # auth, profile, projects, skills, experience, contact, messages, upload
    controllers/
    services/
    repositories/
    validators/     # zod schemas
  migrations/       # 001_init.sql
  uploads/
  package.json
```

## 3. API Contract
Base `/api`. See FSD section 5. All responses `{ data }` or `{ error: { code, message } }`. Status codes: 200/201/204, 400 validation, 401 auth, 403 forbidden, 404 not found, 409 conflict, 429 rate limit, 500 server.
- `POST /api/auth/login` → `{ user }`. Sesi hanya di cookie httpOnly. Body tidak berisi token, dan header Authorization tidak diterima.
- `GET /api/admin/skills` dan `GET /api/admin/experience` (auth) mengembalikan daftar.
- `GET /api/admin/messages?page=1&limit=10` (auth) → `{ items, total, page, pageSize }`. Default page size 10, max 50.
- `PUT /api/admin/messages/:id` (auth) body `{ name, email, subject, message, is_read }` updates that row.
- Profil paling banyak satu baris.

## 4. Database Schema
Tables: users, profile, projects, skills, experience, contact_messages. UUID PKs. See migration.

## 5. Security
- bcrypt (cost 12), JWT expiry 8h, httpOnly cookie SameSite=Lax. Logout menghapus cookie itu.
- `JWT_SECRET` wajib saat API start: minimal 32 karakter dan bukan placeholder.
- Rate limit login 5 kegagalan / 15 menit per pengunjung. Login yang berhasil tidak dihitung. Contact 10/jam per pengunjung. API hanya memercayai alamat container web (`TRUSTED_PROXY`). Nginx mengganti `X-Forwarded-For` dengan alamat yang benar-benar tersambung.
- Error dari handler async masuk ke middleware error, jadi proses API tetap hidup.
- Helmet, CORS allowlist, input validation (zod), parameterized queries. Nilai yang disimpan adalah hasil parse, bukan body mentah.
- Upload: jpg/png/webp dicek dari isi file, max 5MB. File dihapus jika proyek tidak ada. Nginx memakai batas yang sama.

## 6. Env Vars
DATABASE_URL, JWT_SECRET, PORT, CORS_ORIGIN, UPLOAD_DIR, NODE_ENV. Optional R2: R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY. All four or none.

## 7. Frontend Integration
- Vite proxy /api from `apps/web` to `apps/api`.
- Pinia stores per resource; axios with credentials.
- Router guards for /admin/*.

## 8. Testing
- Unit: validators, services. Integration: supertest API. (Node unavailable locally; code provided.)

## 9. Risks
- Node/psql not installed in dev env; verification deferred.
