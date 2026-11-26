# Website Resmi & CMS RA Masithoh Kutasari

Website profil sekolah, informasi kegiatan, galeri foto, pendaftaran murid baru (PPDB), dan panel pengelola (admin) untuk **RA Masithoh Kutasari**.

## Arsitektur & Penyesuaian Stack

Aplikasi ini berjalan dengan:
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 (`react-router-dom`)
- **Backend**: Express (`server.ts`) dengan TypeScript (`tsx`)
- **Database**: SQLite (`node:sqlite`, tersimpan di `data/ra-masithoh.db`)
- **Keamanan & Validasi**: Zod, `sanitize-html`, Multer (validasi magic-byte JPG/PNG/WebP maks. 5 MB), cookie sesi `HttpOnly`, hashing kata sandi `scrypt`, honeypot & rate limit.

*(Catatan penyesuaian: Dalam lingkungan runtime Vite + Express yang digunakan proyek ini, routing dan SSR metadata disesuaikan menggunakan React Router + server Express yang melayani API, `sitemap.xml`, `robots.txt`, dan file upload secara terpadu.)*

---

## Cara Instalasi & Menjalankan Secara Lokal

1. **Pasang dependensi**
   ```bash
   npm install
   ```

2. **Siapkan file `.env`**
   Salin `.env.example` menjadi `.env` dan isi variabel yang diperlukan:
   ```bash
   cp .env.example .env
   ```
   Isi `SESSION_SECRET` dengan string acak panjang, serta (opsional) `ADMIN_EMAIL` dan `ADMIN_INITIAL_PASSWORD` untuk membuat akun admin pertama lewat skrip seed.

3. **Seed database & akun admin awal**
   ```bash
   npm run seed
   ```
   > Jika `ADMIN_EMAIL` dan `ADMIN_INITIAL_PASSWORD` belum disetel saat menjalankan aplikasi pertama kali, Anda juga dapat membuka `/admin/login` untuk mengisi formulir aktivasi akun admin pertama secara langsung (formulir ini otomatis terkunci setelah akun pertama dibuat).

4. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

5. **Build & Jalankan Mode Produksi**
   ```bash
   npm run build
   npm start
   ```

---

## Panduan Singkat untuk Admin / Operator Sekolah

1. **Masuk ke Panel Pengelola**
   - Buka halaman `/admin` (atau klik tautan *Portal Pengelola Sekolah* di bagian bawah website).
   - Masukkan email dan kata sandi admin.

2. **Melengkapi Data Sekolah (Wajib Dilakukan Pertama Kali)**
   - Buka menu **Pengaturan Sekolah** (`/admin/pengaturan`).
   - Ganti seluruh teks placeholder bertanda `TODO:` pada tab:
     - **Identitas & Beranda**: Nama sekolah, slogan, sambutan utama, logo, dan foto sekolah.
     - **Profil, Visi & Misi**: Nama kepala sekolah, sambutan, sejarah, visi, misi, dan daftar fasilitas.
     - **Program & Jadwal**: Program unggulan dan jadwal rutin harian.
     - **Pendaftaran & Biaya**: Jadwal PPDB, berkas persyaratan, dan rincian biaya.
     - **Kontak & Peta**: Alamat lengkap, nomor WhatsApp, email, jam layanan, dan link Google Maps.

3. **Mengelola Guru & Staf**
   - Buka menu **Guru & Staf**, tambahkan nama, jabatan, foto, dan gunakan tombol panah untuk mengatur urutan tampil.

4. **Menulis Berita & Mengunggah Galeri**
   - **Kelola Berita**: Tulis pengumuman, pilih status *Draft* atau *Terbitkan*, unggah foto sampul, dan gunakan toolbar teks untuk menebalkan teks, membuat daftar, atau menyisipkan gambar.
   - **Kelola Galeri**: Buat album terlebih dahulu, lalu pilih beberapa foto sekaligus untuk diunggah ke album tersebut.

5. **Menindaklanjuti Pendaftar PPDB**
   - Buka menu **Data Pendaftar** untuk mencari nama anak/orang tua, menyaring status (*Baru*, *Diproses*, *Diterima*, *Ditolak*), menghubungi langsung via WhatsApp, atau menekan **Ekspor CSV** untuk mengunduh data dalam format Excel/CSV.

---

## Panduan Deploy ke Produksi

1. Setel `NODE_ENV=production`, `APP_URL` (domain sekolah, mis. `https://madrasah.sch.id`), dan `SESSION_SECRET` yang kuat pada environment server/hosting.
2. Pastikan folder `data/` (database SQLite) dan `public/uploads/` (foto unggahan) dipasang pada penyimpanan persisten (persistent volume) agar data tidak hilang saat aplikasi diperbarui.
3. Jalankan `npm run build` diikuti `npm start`.

### Catatan hosting PaaS

- `npm start` sudah menyetel `NODE_ENV=production`; cukup tambahkan `APP_URL` dan `SESSION_SECRET` sebagai environment variables di dashboard hosting.
- `APP_URL` juga dipakai saat **build** untuk canonical URL dan structured data, jadi pastikan variabel ini tersedia saat `npm run build` (di PaaS, set sebagai build-time env/var).
- Biarkan proxy platform mengakhiri TLS dan meneruskan `X-Forwarded-Proto`/`X-Forwarded-For`; Express memakai `trust proxy 1` untuk menentukan skema cookie dan kunci rate limit.
- Gunakan persistent storage untuk `data/` dan `public/uploads/`; tanpa itu database dan foto hilang saat instance di-restart atau di-deploy ulang.
- `APP_URL` dipakai untuk metadata canonical dan sitemap; aplikasi tidak lagi membaca `Host`/`X-Forwarded-Host` untuk URL publik, jadi isi nilai ini dengan domain sekolah yang sebenarnya.
- `GET /api/auth/status` dan halaman aktivasi admin pertama mengubah perilaku setelah admin dibuat; jalankan `npm run seed` sekali atau buka `/admin/login` saat instalasi awal.
