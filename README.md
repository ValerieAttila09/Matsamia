# Website MTs 14

Selamat datang di repositori kode untuk website MTs 14. Proyek ini adalah aplikasi web berbasis Node.js dan Express yang berfungsi sebagai portal informasi untuk sekolah, lengkap dengan galeri kegiatan dan panel admin untuk manajemen konten.

## Fitur Utama

- **Galeri Kegiatan**: Menampilkan foto dan deskripsi kegiatan sekolah.
- **Formulir Kontak**: Pengunjung dapat mengirim pesan melalui formulir yang terintegrasi dengan Nodemailer.
- **Panel Admin**: Dasbor aman untuk mengunggah dan mengelola konten kegiatan.
- **Integrasi Bot Telegram**: Admin dapat mengontrol status website (aktif/nonaktif) dan menerima notifikasi langsung dari Telegram.
- **Desain Responsif**: Tampilan yang dapat diakses dengan baik di perangkat desktop maupun mobile.

## Teknologi yang Digunakan

- **Backend**: Node.js, Express.js
- **Frontend**: EJS (Embedded JavaScript templates), CSS
- **Database**: File JSON datar (untuk kesederhanaan)
- **Fitur Tambahan**:
  - `jsonwebtoken` untuk otentikasi admin.
  - `multer` untuk menangani unggahan file.
  - `nodemailer` untuk pengiriman email.
  - `telegraf` untuk integrasi bot Telegram.
  - `fs-extra` untuk operasi sistem file yang lebih mudah.

## Prasyarat

- [Node.js](https://nodejs.org/) (versi 18.x atau lebih tinggi direkomendasikan)
- [npm](https://www.npmjs.com/) (biasanya terinstal bersama Node.js)

## Instalasi & Penyiapan

1.  **Kloning Repositori**
    ```bash
    git clone https://github.com/nama-pengguna-anda/nama-repo-anda.git
    cd nama-repo-anda
    ```

2.  **Instal Dependensi**
    Jalankan perintah berikut untuk menginstal semua paket yang diperlukan dari `package.json`:
    ```bash
    npm install
    ```

3.  **Konfigurasi Variabel Lingkungan**
    - Buat salinan dari file `.env.example` dan beri nama `.env`:
      ```bash
      cp .env.example .env
      ```
    - Buka file `.env` dan isi nilainya sesuai dengan kebutuhan Anda.
      - `SECRET_KEY`: Kunci rahasia yang kuat untuk JWT.
      - `ADMIN_USER` & `ADMIN_PASS`: Kredensial untuk login admin.
      - `BOT_TOKEN` & `BOT_ADMIN_ID`: (Opsional) Jika Anda ingin menggunakan bot Telegram.
      - `MAIL_USER` & `MAIL_PASS`: (Opsional) Kredensial Gmail untuk formulir kontak. Gunakan "App Password" jika 2FA aktif.

## Menjalankan Aplikasi

- **Mode Pengembangan**
  Untuk menjalankan server dengan restart otomatis saat ada perubahan file (menggunakan flag `--watch` dari Node.js):
  ```bash
  npm run dev
  ```

- **Mode Produksi**
  Untuk menjalankan server dalam mode produksi:
  ```bash
  npm start
  ```

Setelah server berjalan, Anda dapat mengaksesnya di:
- **Halaman Utama**: `http://localhost:3000` (sesuai `PORT` di `.env`)
- **Halaman Admin**: `http://localhost:3000/path-admin-anda` (sesuai `ADMIN_PATH` di `.env`)

## Lisensi

Proyek ini dilisensikan di bawah Lisensi MIT. Lihat file `LICENSE` untuk detail lebih lanjut.