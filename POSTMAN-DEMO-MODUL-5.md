# Urutan Uji Postman: Public Route lalu Protected Route

Dokumen ini berisi urutan pengujian demo Modul 5 FlipPlay API menggunakan
Postman.

**Base URL:** `http://127.0.0.1:8000`

Tambahkan header berikut pada semua request:

```http
Accept: application/json
```

## Persiapan

Pastikan `.env` menunjuk ke database yang benar dan server Laravel berjalan:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

Jalankan `php artisan migrate --seed` jika database belum diinisialisasi.
Hindari `php artisan migrate:fresh --seed` jika tidak ingin menghapus data yang
sudah ada.

## 1. Public routes

Request berikut dapat dipanggil tanpa Bearer token. Untuk `register` dan
`login`, pilih **Body → raw → JSON**.

| Urutan | Method dan URL | Yang perlu dilakukan | Hasil yang diharapkan |
|---|---|---|---|
| 1 | `POST /api/register` | Daftarkan akun baru. Contoh: `postman@example.test`, password `password123`. | `201 Created`; akun memiliki role `user`. |
| 2 | `POST /api/login` | Login dengan akun dari langkah 1. Salin `access_token` sebagai **token user**. | `200 OK`. |
| 3 | `GET /api/media` | Lihat katalog media tanpa token. | `200 OK`. |
| 4 | `GET /api/media/{id}` | Ganti `{id}` dengan ID media yang ada di katalog. | `200 OK`. |
| 5 | `GET /api/users` | Lihat daftar pengguna tanpa token. | `200 OK`. |
| 6 | `GET /api/users/{id}` | Ganti `{id}` dengan ID pengguna yang ada. | `200 OK`. |
| 7 | `GET /api/users/{id}/collection` | Lihat koleksi pengguna tanpa token. | `200 OK`. |
| 8 | `POST /api/login` | Login sebagai creator seed: `creator@flipplay.test` / `password`. Salin `access_token` sebagai **token creator**. | `200 OK`. |

Contoh Body untuk pendaftaran:

```json
{
  "name": "Postman User",
  "email": "postman@example.test",
  "password": "password123",
  "password_confirmation": "password123"
}
```

Field `role` tidak perlu dikirim saat register. Registrasi membuat akun dengan
role `user`; akun creator disediakan oleh seeder untuk demo lokal.

## 2. Protected routes untuk user

Pilih **Authorization → Bearer Token** dan gunakan **token user** dari langkah
2 pada bagian sebelumnya. Gunakan ID akun milik sendiri untuk mengubah koleksi.

| Urutan | Method dan URL | Yang perlu dilakukan | Hasil yang diharapkan |
|---|---|---|---|
| 1 | `GET /api/me` | Periksa profil akun yang sedang login. | `200 OK`. |
| 2 | `POST /api/users/{id}/collection` | Gunakan ID akun sendiri. Body raw JSON: `{"media_id": 1}`. Ganti `1` dengan ID media yang belum ada di koleksi. | `201 Created`. |
| 3 | `POST /api/users/{id}/collection` | Kirim lagi media ID yang sama untuk menguji duplikasi. | `409 Conflict`. |
| 4 | `GET /api/users/{id}/collection` | Periksa media sudah masuk ke koleksi. Route ini public, jadi token tidak wajib. | `200 OK`. |
| 5 | `DELETE /api/users/{id}/collection/{media_id}` | Hapus media yang baru ditambahkan dari koleksi akun sendiri. | `200 OK`. |
| 6 | `GET /api/creator/studio/media` | Coba akses Creator Studio dengan token user biasa. | `403 Forbidden`. |

Tanpa token, endpoint yang dilindungi seharusnya menghasilkan `401 Unauthorized`.
Jika user mencoba mengubah koleksi pengguna lain, request `POST` atau `DELETE`
seharusnya menghasilkan `403 Forbidden`.

## 3. Protected routes khusus creator

Gunakan **token creator** dari langkah 8 di bagian Public routes.

| Urutan | Method dan URL | Yang perlu dilakukan | Hasil yang diharapkan |
|---|---|---|---|
| 1 | `GET /api/creator/studio/media` | Lihat daftar media di Creator Studio. | `200 OK`. |
| 2 | `POST /api/creator/studio/media` | Buat media baru. Catat `data.id` dari response. | `201 Created`. |
| 3 | `GET /api/creator/studio/media/{id}` | Periksa media yang dibuat di langkah 2 dan cek `image_url`. | `200 OK`. |
| 4 | `PATCH /api/creator/studio/media/{id}` | Ubah sebagian data, misalnya judul. | `200 OK`. |
| 5 | `DELETE /api/creator/studio/media/{id}` | Hapus media dari langkah 2. | `200 OK`. |

Untuk membuat media dengan gambar, pilih **Body → form-data**:

| Key | Tipe | Contoh value |
|---|---|---|
| `title` | Text | `Postman Demo Media` |
| `type` | Text | `film` |
| `genre` | Text | `Drama` |
| `image` | File | Gambar JPG, PNG, atau WEBP maksimal 2 MB |

Untuk PATCH, pilih **Body → raw → JSON**, misalnya:

```json
{
  "title": "Postman Demo Updated"
}
```

## 4. Uji logout dan validasi

| Method dan URL | Yang perlu dilakukan | Hasil yang diharapkan |
|---|---|---|
| `POST /api/logout` | Gunakan token user. | `200 OK`. |
| `GET /api/me` | Ulangi menggunakan token user yang sudah logout. | `401 Unauthorized`. |
| `POST /api/creator/studio/media` | Opsional: coba upload file `.txt` atau gambar di atas 2 MB menggunakan token creator. | `422 Unprocessable Content` dengan error pada `image`. |

## Bukti untuk demo

Simpan screenshot request dan response, terutama:

- Register dan login berhasil.
- Katalog dapat dibaca tanpa token.
- User biasa mendapat `403` saat mengakses Creator Studio.
- Creator berhasil membuat media (`201`) dan response menampilkan `image_url`.
- Update dan delete media berhasil.
- Token tidak dapat digunakan lagi setelah logout (`401`).
- Validasi upload menghasilkan `422` untuk file yang tidak memenuhi syarat.
