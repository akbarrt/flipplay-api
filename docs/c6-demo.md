# C6 — Demo Modul 6 (FlipPlay): Integrasi Frontend, Dokumentasi & Deploy Readiness

## Ringkasan
Pengerjaan ini melanjutkan **FlipPlay API (Modul 4–5)** untuk memenuhi kebutuhan **Demo Modul 6**: integrasi frontend (JS murni) ke API, autentikasi JWT di frontend, role-based UI (Creator Studio), upload file via `FormData`, penanganan loading/error/validasi, dokumentasi project, dan Postman collection.

## Perubahan yang Dilakukan

### 1. Frontend Demo (static, JS murni)
Ditambahkan di `public/demo/` agar bisa dijalankan langsung bersama Laravel (`php artisan serve`).

- `public/demo/index.html`
  - Halaman demo berisi: **navbar** (brand + status login user/creator), form **Register/Login**, info sesi, tombol **Logout**, tombol uji **`GET /api/me`** (protected), katalog media publik, dan form **Creator Studio**.
  - Creator Studio hanya ditampilkan saat user login dengan role `creator`.
  - Aksi **Hapus** pada kartu media hanya muncul saat login sebagai `creator`.
- `public/demo/config.js`
  - **Base URL API terpusat** (`window.APP_CONFIG.API_BASE_URL`).
  - Default: `window.location.origin + "/api"` (local). Untuk deploy terpisah, cukup ganti nilai ini ke URL backend production.
- `public/demo/app.js`
  - Login/Register ke API, **simpan token JWT** (`localStorage` key `flipplay_token`) dan data user.
  - **Lampirkan token** `Authorization: Bearer <token>` pada request protected.
  - **Logout** memanggil `POST /api/logout` lalu menghapus token localStorage.
  - **Role-based UI**: section Creator Studio disembunyikan untuk user belum login / role `user`; tampil untuk role `creator`.
  - **Upload file** menggunakan `FormData` (field `image`) ke `POST /api/creator/studio/media` (tanpa set `Content-Type` manual).
  - **Hapus media (creator)** menggunakan `DELETE /api/creator/studio/media/{id}` dengan konfirmasi, loading state, dan refresh katalog.
  - Menampilkan **gambar/file via URL publik** dari respons API (`image_url`) + link buka gambar.
  - **Loading state** dan **pesan error** pada setiap proses fetch (login, register, me, logout, load katalog, upload, hapus).
  - **Error validasi 422 ditampilkan per-field** (bukan alert generik).
  - Setelah upload/hapus sukses, katalog dimuat ulang sehingga perubahan langsung tampil.
  - Rendering data menggunakan DOM API (`textContent`/createElement), bukan `innerHTML` untuk konten user-generated.
- `public/demo/style.css`
  - Styling UI yang lebih rapi/responsif.
  - Navbar **sticky** saat scroll dengan efek **blur + gradasi** (backdrop blur + mask gradient) agar tetap terbaca tanpa menutupi konten secara keras.

### 2. Dokumentasi Project
- `README.md` diperbarui untuk Modul 4–6:
  - cara instalasi & menjalankan backend,
  - cara menjalankan frontend demo,
  - konfigurasi penting (`.env`, CORS, JWT, storage link),
  - **dokumentasi endpoint API** dengan kolom **Method, Endpoint, Auth, Role, Deskripsi**,
  - contoh request/respons, catatan upload (`FormData`, `_method=PATCH`), dan ringkas deploy.
- `.env.example` diperbarui (contoh `CORS_ALLOWED_ORIGINS` local + catatan production).

### 3. Postman Collection
- Ditambahkan: `postman/FlipPlay-API-Modul6.postman_collection.json`
  - mencakup Auth (register/login/me/logout), media public, Creator Studio (list/create+upload/update+`_method=PATCH`/delete), serta skenario forbidden (user akses creator studio) dan koleksi user.

### 4. Backend (kesiapan integrasi)
Backend Modul 5 sudah mendukung kebutuhan demo Modul 6:
- JWT auth (`/api/register`, `/api/login`, `/api/me`, `/api/logout`).
- Role `user`/`creator` + middleware (`jwt.auth`, `role:creator`).
- Creator Studio CRUD + upload gambar (`image`) dengan validasi dan URL publik (`image_url`).
- CORS configurable via `CORS_ALLOWED_ORIGINS`.
- Route update menerima `PUT/PATCH` (kompatibel dengan method spoofing `_method=PATCH` saat upload via `FormData`).

## Cara Menjalankan (Local)

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
# atur DB di .env (MySQL/SQLite)
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve
```

Buka frontend demo: `http://127.0.0.1:8000/demo/`

Akun seeder:
- Creator: `creator@flipplay.test` / `password`
- User: `user@flipplay.test` / `password`

## Alur Uji Demo (sesuai modul)
1. Register user baru (role `user`) / login user.
2. Token tersimpan, profil tampil, katalog media tampil.
3. Pastikan **Creator Studio tidak tampil** untuk role `user`.
4. Logout user, lalu klik **Cek /api/me** → request protected ditolak (401).
5. Login sebagai **creator** (`creator@flipplay.test`).
6. **Creator Studio tampil**.
7. Tambah konten + upload gambar (`FormData`) lewat form Creator Studio.
8. Konten baru langsung tampil di katalog; gambar bisa dibuka via `image_url` (URL publik API).
9. Coba akses endpoint Creator Studio dengan token user (via Postman / UI role user) → ditolak (403).
10. Logout creator, lalu coba aksi protected → ditolak.

## Pemetaan ke Rubrik Demo Modul 6

| Kebutuhan Rubrik | Implementasi |
|---|---|
| Auth JWT di frontend (login, simpan & lampirkan token, logout) | `public/demo/app.js`: login/register simpan token ke `localStorage`, request protected pakai `Authorization: Bearer`, logout panggil `/api/logout` lalu hapus token |
| Role-based UI (Creator Studio sesuai role) | Section Creator Studio tampil hanya saat role `creator`; hidden untuk user/belum login |
| File upload (FormData) & tampilan file via URL publik | Form upload Creator Studio kirim `FormData` (`image`) ke endpoint creator studio; hasil tampil pakai `image_url` dari API |
| Loading state & error message pada seluruh proses fetch | Status/loading pada load media, login, register, me, logout, upload; error 422 ditampilkan per-field |
| Base URL API sebagai env/konfigurasi terpusat | `public/demo/config.js` (`window.APP_CONFIG.API_BASE_URL`) sebagai konfigurasi terpusat |
| Dokumentasi project (README, .env.example, endpoint doc termasuk Auth & Role) | `README.md`, `.env.example`, tabel endpoint Auth/Role, `postman/FlipPlay-API-Modul6.postman_collection.json` |

## Checklist Ketentuan Pengerjaan (Demo)

| Ketentuan | Status | Bukti |
|---|---|---|
| Halaman register dan login | ✅ | `public/demo/index.html` (form login & register) + `public/demo/app.js` (`handleLogin`, `handleRegister`) |
| Simpan token JWT dari respons API setelah login | ✅ | `saveSession()` menyimpan `access_token` ke `localStorage` (`flipplay_token`) setelah login/register |
| Hapus token dan memanggil endpoint logout saat pengguna keluar | ✅ | `handleLogout()` memanggil `POST /api/logout` (Bearer token), lalu `clearSession()` menghapus token dari `localStorage` |
| Melampirkan token pada setiap request ke protected route | ✅ | `apiFetch()` menambah header `Authorization: Bearer <token>` saat `auth: true` (dipakai untuk `/me`, `/logout`, Creator Studio) |
| Sesuaikan tampilan Creator Studio berdasarkan role pengguna yang sedang login | ✅ | `renderSession()` menampilkan Creator Studio hanya jika user login dan `role === "creator"` |
| Tidak menampilkan Creator Studio kepada pengguna yang tidak memiliki hak akses | ✅ | Section Creator Studio default tersembunyi (`hidden`) dan tetap tersembunyi untuk belum login / role `user` |
| Menyediakan form upload file menggunakan `FormData` | ✅ | `handleCreateMedia()` membuat `FormData`, append field + `image`, kirim ke `/api/creator/studio/media` (tanpa set `Content-Type` manual) |
| Menampilkan file yang berhasil diunggah melalui URL dari API | ✅ | Katalog merender `image_url` dari respons API sebagai gambar + tautan "Buka URL gambar" |
| Menampilkan loading state pada setiap proses pengambilan/pengiriman data | ✅ | Status/loading + tombol disabled pada load katalog, login, register, cek `/me`, logout, dan upload/create media |
| Menampilkan pesan error, termasuk error validasi | ✅ | Pesan error umum ditampilkan; error 422 dipetakan per-field (`showFieldErrors()`) |
| Menyimpan base URL API menggunakan environment variable atau konfigurasi terpusat | ✅ | `public/demo/config.js` (`window.APP_CONFIG.API_BASE_URL`) sebagai konfigurasi terpusat (default same-origin `/api`) |
| Menyediakan `README.md` | ✅ | `README.md` (diperbarui untuk Modul 4–6) |
| Menyediakan `.env.example` | ✅ | `.env.example` (ada + diperbarui contoh CORS) |
| Menyediakan dokumentasi endpoint API | ✅ | Bagian "Dokumentasi Endpoint API" di `README.md` |
| Dokumentasi endpoint minimal memuat method, endpoint, Auth, Role, dan deskripsi | ✅ | Tabel endpoint di `README.md` memuat kolom **Method, Endpoint, Auth, Role, Deskripsi** |
| Menyertakan Postman Collection untuk pengujian endpoint API | ✅ | `postman/FlipPlay-API-Modul6.postman_collection.json` |

## Verifikasi Alur yang Diharapkan

| Alur yang diharapkan | Status | Cara terjadi di demo |
|---|---|---|
| Registrasi dan login sebagai pengguna baru dengan role `user` | ✅ | Tab **Register** → submit ke `POST /api/register` (backend otomatis role `user`), atau login via `POST /api/login` |
| Token berhasil disimpan dan halaman utama menampilkan konten FlipPlay | ✅ | Token disimpan di `localStorage`; katalog media otomatis dimuat dari `GET /api/media` |
| Creator Studio tidak ditampilkan kepada pengguna dengan role `user` | ✅ | Section Creator Studio *hidden* saat role bukan `creator` |
| Pengguna dengan role `creator` melakukan login | ✅ | Login dengan `creator@flipplay.test` / `password` (seeder) |
| Menu Creator Studio ditampilkan setelah login berhasil | ✅ | Setelah login creator, `renderSession()` menampilkan section Creator Studio |
| Creator menambahkan konten baru melalui formulir | ✅ | Form "Creator Studio" submit ke `POST /api/creator/studio/media` |
| Creator mengunggah file cover/gambar menggunakan `FormData` | ✅ | Input file `image` dikirim via `FormData` (tanpa set `Content-Type` manual) |
| Konten yang baru diunggah langsung tampil di halaman utama | ✅ | Setelah sukses upload, frontend memanggil ulang `loadMedia()` |
| File yang diunggah dapat diakses melalui URL dari API | ✅ | Gambar/tautan memakai `image_url` dari respons API (`/storage/...`) |
| Pengguna dengan role `user` tidak dapat mengakses Creator Studio | ✅ | UI disembunyikan; endpoint juga ditolak backend (403, ada juga di Postman collection) |
| Pengguna yang belum login juga tidak dapat mengakses Creator Studio | ✅ | UI disembunyikan; request protected tanpa token ditolak (401) |
| Pengguna melakukan logout | ✅ | Tombol **Logout** memanggil `POST /api/logout` lalu hapus token lokal |
| Setelah logout, pengguna mencoba aksi protected dan request ditolak | ✅ | Klik **Cek /api/me** setelah logout → request ke protected route ditolak (401) dan ditampilkan sebagai error |
| (Tambahan) Creator dapat menghapus media katalog | ✅ | Saat login sebagai `creator`, tombol **Hapus** muncul pada kartu media; aksi memanggil `DELETE /api/creator/studio/media/{id}` lalu katalog diperbarui |

## Catatan Teknis
- Frontend menggunakan **JS murni** (`fetch`) dan tidak memakai framework.
- Saat upload dengan `FormData`, frontend **tidak** menyetel `Content-Type` manual.
- Untuk update file (jika dipakai), gunakan `POST` + `_method=PATCH` (method spoofing Laravel) sesuai modul.
- CORS untuk origin frontend berbeda diatur lewat `CORS_ALLOWED_ORIGINS` di `.env`.
- File upload diakses via `image_url` (`/storage/...`) sehingga perlu `php artisan storage:link`.

---

## Lampiran: Rubrik Penilaian Modul 6

### Codelab (Total 10%)
| Aspek Penilaian | Poin (%) |
|---|---:|
| Integrasi GET (katalog buku) dengan loading & error state | 4 |
| Integrasi POST (form tambah buku) dengan penanganan sukses & error 422 per field | 4 |
| Base URL API tersentralisasi (bukan hardcode berulang) | 2 |

### Demo (Total 80%)
| Aspek Penilaian | Poin (%) |
|---|---:|
| Autentikasi JWT di frontend (login, simpan & lampirkan token, logout) | 20 |
| Role-based UI (akses Creator Studio menyesuaikan role pengguna) | 20 |
| File upload (FormData) & tampilan file via URL publik | 10 |
| Loading state & error message pada seluruh proses fetch | 10 |
| Base URL API sebagai environment variable terpusat | 10 |
| Dokumentasi project (README, .env.example, dokumentasi endpoint termasuk Auth & Role) | 10 |

### Pemahaman (Total 10%)
| Aspek Penilaian | Poin (%) |
|---|---:|
| Ketepatan menjawab pertanyaan | 10 |
