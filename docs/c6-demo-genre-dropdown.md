# C6 — Fitur Tambahan: Dropdown Genre Berdasarkan Jenis

## Ringkasan
Fitur tambahan ini meningkatkan form **Creator Studio** pada demo Modul 6 agar field **Genre** tidak lagi berupa input bebas sepenuhnya, tetapi menjadi **dropdown yang bergantung pada `type`**. Daftar genre diambil dari file JSON terpusat (`public/demo/genres.json`), dan tetap tersedia opsi **Lainnya (isi sendiri)** untuk input manual.

## Perubahan yang Dilakukan

### 1. Data Genre (JSON)
- Ditambahkan `public/demo/genres.json` sebagai sumber daftar genre per jenis media.

Contoh isi:
- `film`: Action, Adventure, Animation, Comedy, Drama, Horror, Romance, Sci-Fi, Thriller
- `series`: Action, Comedy, Crime, Documentary, Drama, Fantasy, Mystery, Sci-Fi
- `music`: Pop, Rock, Jazz, Hip-Hop, R&B, Electronic, Classical, Indie
- `game`: Action, Adventure, RPG, FPS, Strategy, Simulation, Sports, Puzzle

### 2. Frontend (Form Creator Studio)
- `public/demo/index.html`
  - Field `genre` diubah dari input teks menjadi `<select>`.
  - Ditambahkan input manual `Genre (isi sendiri)` yang muncul saat opsi **Lainnya (isi sendiri)** dipilih.
- `public/demo/app.js`
  - Memuat `genres.json` saat halaman dibuka.
  - Mengisi opsi genre berdasarkan `type` yang dipilih.
  - Saat `type` berubah, opsi genre di-reset.
  - Jika user memilih **Lainnya (isi sendiri)**, nilai genre diambil dari input manual dan divalidasi wajib isi sebelum submit.
  - Setelah submit sukses / form reset, field genre kembali ke kondisi awal.
- `public/demo/style.css`
  - Penyesuaian kecil untuk area input genre manual (`.custom-genre`, `.help-text`).

## Alasan Pendekatan
- Menggunakan **JSON terpisah** (`genres.json`) membuat daftar genre mudah diubah tanpa mengubah logic utama JS.
- Opsi **Lainnya (isi sendiri)** tetap disediakan agar user tidak terkunci pada daftar.
- Backend saat ini masih menerima `genre` sebagai string valid (`required|string|max:100`), sehingga genre manual tetap kompatibel tanpa perubahan API.

## Cara Uji
1. Jalankan backend dan buka `http://127.0.0.1:8000/demo/`.
2. Login sebagai creator.
3. Pilih `Jenis` (mis. `film`) lalu cek dropdown `Genre` berubah sesuai jenis.
4. Pilih salah satu genre daftar lalu submit media — harus berhasil.
5. Pilih **Lainnya (isi sendiri)**, isi genre manual, lalu submit — harus berhasil.
6. Ganti `Jenis` setelah memilih genre — dropdown genre harus ter-reset sesuai jenis baru.

## Catatan
- Fitur ini adalah **peningkatan UX** (fitur tambahan), bukan menggantikan ketentuan wajib Modul 6.
- Jika ingin validasi genre per jenis juga ditegakkan di backend, mapping yang sama bisa dipindahkan ke config/backend endpoint agar frontend dan backend satu sumber.