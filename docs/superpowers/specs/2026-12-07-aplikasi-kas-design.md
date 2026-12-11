# Rancangan Aplikasi Kas Sederhana

## Niat dan tujuan

Membuat aplikasi pencatatan kas sederhana untuk bendahara, yang dapat digunakan dari komputer maupun ponsel. Aplikasi membantu mencatat uang masuk dan keluar, menghitung saldo, meninjau rincian transaksi, dan membagikan laporan melalui tautan.

## Sasaran

- Bendahara dapat login dan mengelola satu kas bersama.
- Bendahara dapat menambah, mengubah, dan menghapus transaksi uang masuk atau keluar.
- Setiap transaksi memiliki tanggal, jenis, nominal, personil terkait, keterangan opsional, evidance, dan kategori opsional.
- Bendahara dapat mengelola daftar personil dan memilih nama saat mencatat transaksi.
- Saldo dan riwayat transaksi mudah dipahami.
- Bendahara dapat membuat tautan baca-saja untuk membagikan detail transaksi kepada orang lain.
- Halaman dapat digunakan dengan nyaman pada layar ponsel dan desktop.
- Data disimpan di MySQL dan tersedia lintas perangkat.

## Bukan sasaran

- Banyak kas/organisasi atau peran anggota yang berbeda.
- Penerima tautan dapat mengubah transaksi.
- Akuntansi formal, rekonsiliasi bank, pembayaran, atau banyak lampiran per transaksi.

## Batasan dan asumsi

- Stack yang diminta: Nuxt dan Vue untuk aplikasi/UI, MySQL untuk database.
- Satu bendahara menjadi satu-satunya pengguna yang dapat mengelola kas. Tautan laporan memberi akses baca-saja tanpa login.
- Data akun dan transaksi disimpan di server; jangan menaruh kredensial database di kode sisi klien.
- Pendaftaran publik tidak diperlukan untuk satu bendahara. Cara membuat akun awal dan penyediaan hosting ditentukan saat implementasi berdasarkan konfigurasi proyek.
- Tautan berbagi menggunakan token acak yang sulit ditebak, hanya memberi akses baca, dan dapat dicabut oleh bendahara.
- Mata uang awal adalah Rupiah (IDR), dengan format tanggal dan nominal lokal Indonesia.

## Pendekatan yang dipertimbangkan

1. **Nuxt dengan MySQL (dipilih).** Antarmuka responsif dibuat dengan Vue di Nuxt. Server Nuxt menangani login, operasi transaksi, dan halaman laporan publik yang diakses menggunakan token berbagi. MySQL menjadi penyimpanan utama. Pendekatan ini cocok dengan stack yang diminta dan mendukung tautan lintas perangkat.
2. **Demo lokal di browser.** Cepat dibuat, tetapi data melekat pada perangkat dan tidak mendukung login sungguhan atau berbagi laporan dengan andal. Tidak dipilih karena tidak memenuhi penggunaan bersama lintas perangkat.
3. **Frontend Nuxt dengan backend terpisah.** Memisahkan API dapat memberi keleluasaan untuk skala dan deployment, tetapi menambah komponen serta konfigurasi yang belum dibutuhkan oleh aplikasi satu kas sederhana. Tidak dipilih untuk tahap pertama.

## Alur dan perilaku utama

### Login dan dashboard

Bendahara login melalui halaman khusus. Setelah berhasil, dashboard menampilkan saldo terkini, jumlah pemasukan dan pengeluaran pada periode yang dipilih, serta transaksi terbaru. Navigasi dibuat ringkas dan menyesuaikan layar kecil.

### Transaksi

Bendahara menambahkan pemasukan atau pengeluaran melalui formulir yang sama dengan jenis transaksi yang jelas. Nominal harus positif; jenis transaksi menentukan dampaknya pada saldo. Bendahara memilih personil terkait dari daftar yang dikelola di aplikasi: untuk pemasukan, nama berperan sebagai penyetor/sumber dana; untuk pengeluaran, sebagai penerima. Keterangan tetap tersedia untuk informasi tambahan. Riwayat transaksi menampilkan tanggal, personil, keterangan bila ada, kategori bila ada, dan nominal dengan tanda/warna yang mudah dibedakan. Daftar dapat difilter menurut jenis, personil, dan rentang tanggal. Perubahan saldo dihitung dari transaksi tersimpan, bukan diketik terpisah.

Bendahara dapat melampirkan satu foto struk JPEG, PNG, atau WebP hingga 5 MB; foto disimpan di folder server privat dan tidak dibagikan lewat tautan publik. Rincian implementasi ada di `2026-12-07-upload-foto-struk-design.md`.

### Daftar personil

Bendahara dapat menambah, mengubah, dan mengarsipkan personil dari menu khusus. Nama personil yang sudah dipakai pada transaksi terdahulu tetap terlihat di riwayat walaupun personil tersebut diarsipkan. Personil pada transaksi bersifat opsional untuk transaksi yang tidak terkait dengan orang tertentu.

### Berbagi laporan

Bendahara menyalin tautan baca-saja dari halaman berbagi. Tautan menampilkan seluruh buku kas terkini dan mengikuti perubahan transaksi yang tersimpan. Penerima dapat melihat saldo dan rincian transaksi tanpa login, tetapi tidak dapat mengubah data. Hanya satu tautan aktif pada satu waktu; membuat ulang tautan mengganti tautan sebelumnya, dan bendahara dapat mencabut tautan tanpa menggantinya. Halaman publik tidak menampilkan data akun atau informasi pengelola yang tidak diperlukan.

### Aturan saldo

Saldo boleh menjadi negatif. Aplikasi tetap mencatat transaksi yang dimasukkan bendahara dan menampilkan hasil perhitungannya; aplikasi tidak menolak transaksi hanya karena nilai saldo berubah menjadi negatif.

## Keamanan dan privasi

- Sesi login dikelola di sisi server dengan cookie yang aman.
- Password disimpan sebagai hash yang kuat.
- Semua operasi tulis memerlukan sesi bendahara.
- Token berbagi disimpan dalam bentuk hash di database bila sesuai dengan implementasi, dan tidak memuat data sensitif secara langsung.
- Validasi nominal, tanggal, jenis, dan input teks dilakukan di server.
- Query database menggunakan parameterisasi.

## Yang diserahkan kepada implementer

- Memilih pustaka koneksi/ORM MySQL yang paling sesuai dengan versi Nuxt dan lingkungan proyek.
- Memilih pendekatan sesi dan hash password yang terawat, serta cara aman menginisialisasi akun bendahara pertama.
- Menentukan gaya visual yang bersih dan sederhana, dengan navigasi yang nyaman untuk ponsel dan desktop.
- Menyertakan instruksi konfigurasi `DATABASE_URL`/variabel MySQL, migrasi, dan pembuatan akun awal agar aplikasi dapat dijalankan.

## Keputusan rancangan setelah pemeriksaan builder

- "Detail kas" ditafsirkan sebagai seluruh buku kas terkini, bukan pilihan transaksi atau laporan yang dibekukan saat tautan dibuat.
- Untuk menjaga alur sederhana, hanya satu tautan aktif untuk kas; tautan baru menggantikan yang lama.
- Saldo negatif diperbolehkan agar pencatatan transaksi tidak terhambat oleh validasi saldo.
- Satu daftar personil dipakai untuk penyetor pemasukan dan penerima pengeluaran. Personil transaksi bersifat opsional; keterangan tetap tersedia untuk catatan tambahan.
