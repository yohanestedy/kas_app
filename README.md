# Kas Bersama

Aplikasi pencatatan kas responsif dengan Nuxt/Vue dan MySQL.

## Persiapan lokal

1. Gunakan Node.js 22.22.3 atau lebih baru dan MySQL 8.
2. Buat database `kas_app` dan akun database yang hanya punya akses ke database tersebut.
3. Salin `.env.example` menjadi `.env`, lalu isi `NUXT_DATABASE_URL` dan `NUXT_APP_SECRET` dengan nilai lokal yang aman. Jangan commit `.env`.
4. Pasang dependensi dengan `npm install`.
5. Jalankan migrasi menggunakan `npm run db:migrate`.
6. Buat akun bendahara pertama menggunakan `npm run admin:create`.
7. Jalankan aplikasi dengan `npm run dev`.

Jika database sudah pernah dimigrasikan, jalankan `npm run db:migrate` lagi setelah memperbarui aplikasi agar kolom foto struk ditambahkan.

Untuk deployment, jalankan sebagai server Nuxt menggunakan output `npm run build` dan `node --env-file=.env .output/server/index.mjs`, atau sediakan `NUXT_DATABASE_URL` dan `NUXT_APP_SECRET` lewat konfigurasi layanan. Aplikasi autentikasi dan tautan berbagi memerlukan server; deployment statis saja tidak mendukungnya.

Foto struk disimpan sebagai file privat di `./.data/receipts` relatif ke direktori kerja server. Atur `NUXT_UPLOAD_DIR` bila hosting menyediakan folder persisten yang berbeda. Pastikan folder tersebut dapat ditulis oleh proses aplikasi, berada di luar folder publik, dan ikut dicadangkan bersama database. Server pengembangan mengecualikan folder tersebut dari penyajian file. Foto hanya dapat dilihat bendahara yang login dan tidak tampil pada tautan laporan publik.

Permintaan unggah multipart harus membawa header `Content-Length`; pastikan reverse proxy hosting tidak menghapus header tersebut.
