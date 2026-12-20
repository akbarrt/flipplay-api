# FlipPlay API — Pemrograman Web (Modul 4–6)

REST API FlipPlay berbasis **Laravel 12** + MySQL/SQLite. Project ini melanjutkan Modul 3–5 (CRUD media, JWT auth, role, Creator Studio, file upload) dan dilengkapi integrasi frontend demo untuk **Modul 6**.

## Teknologi
- Backend: Laravel 12, PHP 8.2+, MySQL/SQLite
- Auth: JWT (HS256), Bearer token
- Upload: `multipart/form-data` (gambar media ke disk `public`)
- Frontend demo: HTML + CSS + JavaScript murni (`public/demo`)
- Testing: PHPUnit, Postman Collection

## Struktur Folder Penting
- `app/Http/Controllers` — controller API (`AuthController`, `MediaController`, `UserController`)
- `app/Http/Middleware` — `jwt.auth` dan `role`
- `app/Http/Requests` — Form Request validation
- `app/Http/Resources` — API Resource (`MediaResource`, `UserResource`)
- `routes/api.php` — definisi endpoint API
- `config/cors.php` — konfigurasi CORS (baca `CORS_ALLOWED_ORIGINS`)
- `public/demo` — frontend demo Modul 6 (static HTML/CSS/JS)
- `postman/` — Postman collection
- `docs/c6-demo.md` — ringkasan pengerjaan demo Modul 6 + rubrik

## Prasyarat
- PHP >= 8.2
- Composer
- MySQL aktif (Laragon/XAMPP) *atau* SQLite

## Cara Instalasi / Menjalankan (Local)

```bash
# 1. Install dependency
composer install

# 2. Siapkan environment
cp .env.example .env
php artisan key:generate

# 3. Atur database di .env
#    - MySQL: isi DB_CONNECTION/DB_HOST/DB_PORT/DB_DATABASE/DB_USERNAME/DB_PASSWORD
#    - SQLite: DB_CONNECTION=sqlite dan buat file database/database.sqlite

# 4. Generate JWT secret
php artisan jwt:secret

# 5. Migrasi + seed data demo
php artisan migrate:fresh --seed

# 6. Buat symlink storage untuk file upload (WAJIB agar image_url bisa diakses)
php artisan storage:link

# 7. Jalankan backend
php artisan serve
```

Backend aktif di `http://127.0.0.1:8000`.

## Menjalankan Frontend Demo (Modul 6)
Frontend demo statis ada di `public/demo` dan memakai backend yang sama.

1. Pastikan backend sudah berjalan (`php artisan serve`).
2. Buka: `http://127.0.0.1:8000/demo/`.
3. Base URL API frontend terpusat di `public/demo/config.js` (`window.APP_CONFIG.API_BASE_URL`).
   - Default: `window.location.origin + "/api"` (cocok untuk local/Laravel serve).
   - Untuk deploy terpisah (mis. frontend Vercel, backend Railway), ubah ke URL backend production, contoh:
     ```js
     window.APP_CONFIG = { API_BASE_URL: "https://your-backend.up.railway.app/api" };
     ```

### Akun Demo Seeder
- Creator: `creator@flipplay.test` / `password`
- User: `user@flipplay.test` / `password`

> Catatan: password default factory (`password`) hanya untuk demo lokal.

## Konfigurasi Penting (.env)
- `APP_URL` — URL backend (local: `http://127.0.0.1:8000`).
- `JWT_SECRET` — secret JWT (generate dengan `php artisan jwt:secret`).
- `JWT_TTL` — masa berlaku token (menit).
- `CORS_ALLOWED_ORIGINS` — origin frontend yang diizinkan, pisahkan dengan koma.
  - Local contoh: `http://127.0.0.1:8000,http://localhost:8000,http://127.0.0.1:5500,http://localhost:5173`
  - Production contoh: `https://nama-frontend.vercel.app`
- `FILESYSTEM_DISK` — default `local`; upload media disimpan ke disk `public`.

Jika mengubah config, jalankan `php artisan config:clear`.

## Dokumentasi Endpoint API

Base URL local: `http://127.0.0.1:8000/api`

Semua request yang mengirim body JSON gunakan header:
```http
Accept: application/json
Content-Type: application/json
```

Untuk endpoint protected, kirim token:
```http
Authorization: Bearer <access_token>
Accept: application/json
```

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| POST | `/api/register` | Tidak | - | Registrasi akun baru (role otomatis `user`), mengembalikan JWT |
| POST | `/api/login` | Tidak | - | Login dan mengembalikan JWT (`access_token`) |
| GET | `/api/me` | Ya (Bearer) | user/creator | Profil pengguna yang sedang login |
| POST | `/api/logout` | Ya (Bearer) | user/creator | Logout dan mencabut token aktif |
| GET | `/api/media` | Tidak | - | Daftar katalog media (public, pagination, filter `search/type/genre`) |
| GET | `/api/media/{id}` | Tidak | - | Detail media (public) |
| GET | `/api/users` | Tidak | - | Daftar user (read-only) |
| GET | `/api/users/{id}` | Tidak | - | Detail user + koleksi |
| GET | `/api/users/{user}/collection` | Tidak | - | Daftar koleksi media milik user |
| POST | `/api/users/{user}/collection` | Ya (Bearer) | user/creator (pemilik koleksi) | Tambah media ke koleksi sendiri (`media_id`) |
| DELETE | `/api/users/{user}/collection/{media}` | Ya (Bearer) | user/creator (pemilik koleksi) | Hapus media dari koleksi sendiri |
| GET | `/api/creator/studio/media` | Ya (Bearer) | creator | Daftar media (Creator Studio) |
| POST | `/api/creator/studio/media` | Ya (Bearer) | creator | Tambah media baru + upload gambar (`multipart/form-data`) |
| GET | `/api/creator/studio/media/{media}` | Ya (Bearer) | creator | Detail media (Creator Studio) |
| PUT/PATCH | `/api/creator/studio/media/{media}` | Ya (Bearer) | creator | Update media (dukung upload gambar; bisa pakai POST + `_method=PATCH`) |
| DELETE | `/api/creator/studio/media/{media}` | Ya (Bearer) | creator | Hapus media |

### Contoh Request/Respons

**Register**
```json
POST /api/register
{
  "name": "Budi",
  "email": "budi@example.com",
  "password": "password123",
  "password_confirmation": "password123"
}
```

**Login (sukses)**
```json
{
  "access_token": "<jwt>",
  "token_type": "Bearer",
  "expires_in": 3600,
  "user": { "id": 1, "name": "Budi", "email": "budi@example.com", "role": "user" }
}
```

**Error validasi (422)**
```json
{
  "message": "Judul media wajib diisi",
  "errors": {
    "title": ["Judul media wajib diisi"]
  }
}
```

### Upload File (Creator Studio)
- Gunakan `multipart/form-data`.
- Field file: `image` (opsional, `jpg/jpeg/png/webp`, maks 2MB).
- Field data: `title`, `type` (`film|series|music|game`), `genre`, `release_year` (opsional), `description` (opsional).
- **Jangan set `Content-Type` manual** saat memakai `FormData` di frontend.
- Untuk update dengan file, kirim sebagai `POST` dan tambahkan field `_method=PATCH` (method spoofing Laravel).

Contoh respons media berisi URL file publik:
```json
{
  "data": {
    "id": 1,
    "title": "Inception",
    "image_url": "http://127.0.0.1:8000/storage/media/xxx.jpg"
  }
}
```

## CORS (untuk Frontend Terpisah)
Jika frontend berjalan di origin berbeda, set `CORS_ALLOWED_ORIGINS` di `.env`:

```env
CORS_ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5173,https://nama-frontend.vercel.app
```

Lalu jalankan:
```bash
php artisan config:clear
```

## Pengujian
- Postman collection: `postman/FlipPlay-API-Modul6.postman_collection.json` (termasuk auth, role, creator studio, upload).
- Jalankan test otomatis:

```bash
php artisan test --compact
```

## Deploy (Ringkas)
### Backend (Railway)
- Set env production: `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `APP_KEY` (baru), `JWT_SECRET` (baru), DB_*, `CORS_ALLOWED_ORIGINS` (domain frontend).
- Jalankan setelah deploy: `php artisan migrate --force` dan `php artisan storage:link`.
- Untuk upload persisten, pasang Volume ke `/app/storage/app/public` lalu jalankan ulang `php artisan storage:link`.
- Set logging ke stderr: `LOG_CHANNEL=stderr`, `LOG_STDERR_FORMATTER=\Monolog\Formatter\JsonFormatter`.

### Frontend (Vercel / static hosting)
- Deploy folder/static frontend (atau `public/demo` sebagai static site).
- Ubah `public/demo/config.js` -> `API_BASE_URL` ke URL backend production.
- Pastikan CORS backend mengizinkan domain frontend production.

## Catatan Modul
- Demo Modul 4: CRUD + Eloquent + Resource + validation.
- Demo Modul 5: JWT, role, middleware, Creator Studio, upload, CORS.
- Demo Modul 6: integrasi frontend, dokumentasi, dan kesiapan deploy (lihat `docs/c6-demo.md`).
