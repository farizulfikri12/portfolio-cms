# Portfolio CMS

Monorepo npm workspaces.

- `apps/web` — Vue 3, paket `@portfolio/web`
- `apps/api` — Express, paket `@portfolio/api`
- `docs/` — PRD, FSD, DESIGN, TSD

Perintah dijalankan dari folder ini.

```bash
cp apps/api/.env.example apps/api/.env
```

Isi `JWT_SECRET` di `apps/api/.env` dengan string acak minimal 32 karakter. API menolak jalan jika nilai itu kosong atau masih placeholder. Jangan commit `.env`.

```bash
npm ci
npm run dev:api
npm run dev:web
```

Web dev: http://localhost:5173. API: http://localhost:4000.

```bash
npm run migrate
npm run build:web
docker compose up --build
```

Docker: web http://localhost:8080, API http://localhost:4000. Deploy dan rollback ada di [docs/DEPLOY.md](docs/DEPLOY.md).

Smoke test dan UAT memakai Playwright, dijalankan terhadap stack Docker yang sedang menyala (bukan server dev Vite):

```bash
npm --prefix e2e install
npx --prefix e2e playwright install chromium
npm run test:e2e
```

`test:smoke` hanya mengecek halaman dan kesehatan. `test:uat` login, mengubah konten, lalu mengembalikan data. Akun bawaan lokal: `admin@example.com`. Ganti dengan `ADMIN_EMAIL` dan `ADMIN_PASSWORD` bila akunnya lain. `BASE_URL` bawaan `http://127.0.0.1:8080`.
