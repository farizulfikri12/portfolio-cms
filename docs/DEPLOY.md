# Deploy lokal dan rollback

Monorepo root: `portfolio-cms`. Image dibangun dari root, bukan dari dalam `apps/`, karena lockfile npm ada di root.

## Variabel lingkungan

Salin `apps/api/.env.example` menjadi `apps/api/.env` untuk jalan di luar Docker. Jangan commit `.env`.

| Nama | Wajib | Kegunaan |
| --- | --- | --- |
| DATABASE_URL | wajib | Koneksi PostgreSQL |
| JWT_SECRET | wajib | Rahasia tanda tangan sesi, minimal 32 karakter acak. API menolak start jika kosong atau masih placeholder |
| PORT | opsional | Port API, default 4000 |
| CORS_ORIGIN | opsional | Origin web yang diizinkan. Dev Vite: `http://localhost:5173`. Docker: `http://localhost:8080` |
| UPLOAD_DIR | opsional | Folder unggahan saat R2 tidak dipakai. Lokal: `./uploads`. Docker: `/app/apps/api/uploads` |
| NODE_ENV | opsional | `development` atau `production` |
| R2_ACCOUNT_ID | opsional | ID akun Cloudflare, 32 karakter. Harus diisi bersama tiga variabel R2 lain |
| R2_BUCKET | opsional | Nama bucket R2. Bucket tetap privat; API yang membaca objeknya |
| R2_ACCESS_KEY_ID | opsional | Access key token R2. Jangan di-commit |
| R2_SECRET_ACCESS_KEY | opsional | Secret token R2. Jangan di-commit |

Keempat variabel R2 dipakai bersama. Kosongkan semuanya untuk menyimpan gambar di disk. Alamat gambar di situs tetap `/uploads/...`.

`JWT_SECRET` tidak boleh disalin dari contoh. Compose membaca `apps/api/.env`, bukan `.env.example`. Port API di host hanya `127.0.0.1:4000`. Situs tetap di `http://localhost:8080`.

## Jalan dengan Docker

```bash
docker compose up --build
docker compose run --rm api node src/migrate.js
```

- Web: http://localhost:8080
- API: http://localhost:4000/healthz dan http://localhost:4000/readyz
- Postgres hanya untuk lingkungan lokal, user/password/db: `postgres` / `postgres` / `portfolio`

`/readyz` butuh database yang sudah dimigrasi. `/healthz` hanya memastikan proses API hidup.

## Smoke test dan UAT

Suite ada di `e2e/` dan tidak ikut ke dalam image. Jalankan saat stack Docker sudah menyala:

```bash
npm --prefix e2e install
npx --prefix e2e playwright install chromium
npm run test:smoke
npm run test:uat
```

Alamat yang dicek: web `http://127.0.0.1:8080`, API `http://127.0.0.1:4000`. Akun baru di database kosong bisa dibuat tanpa mengubah password yang sudah ada:

```bash
docker compose exec -T -e ADMIN_EMAIL -e ADMIN_PASSWORD api node scripts/ensure-admin.js
```

`ADMIN_PASSWORD` minimal 8 karakter. Perintah itu tidak mencetak password. Jika email sudah ada, akun tidak diubah.

## Rollback

1. Hentikan stack saat ini: `docker compose down`.
2. Jalankan lagi image tag sebelumnya (tag yang sudah terbukti sehat), lalu `docker compose up`.
3. Migrasi SQL di `apps/api/migrations/` hanya berjalan maju. Jika migrasi yang baru sudah terlanjur diterapkan dan skema tidak cocok dengan image lama, pulihkan database dari backup sebelum migrasi itu. Belum ada migrasi turun atau jadwal backup otomatis.
