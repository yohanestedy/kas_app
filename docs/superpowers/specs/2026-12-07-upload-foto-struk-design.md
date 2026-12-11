# Rancangan Unggah Foto Struk

## Tujuan

Bendahara dapat melampirkan satu foto struk ke transaksi uang masuk atau keluar, lalu melihat, mengganti, atau menghapus foto saat mengubah transaksi.

## Cakupan

- Terima JPEG, PNG, atau WebP dengan batas 5 MB untuk setiap transaksi.
- Form transaksi menampilkan pilihan foto dan pratinjau; saat mengedit, tampilkan struk yang tersimpan dengan opsi ganti atau hapus.
- Tombol foto pada riwayat membuka pratinjau di modal pada halaman yang sama, dengan tombol tutup, klik backdrop, dan dukungan Escape.
- Simpan file pada folder server privat, sementara MySQL menyimpan kunci acak dan tipe konten.
- Foto hanya disajikan melalui endpoint yang memerlukan sesi bendahara. Tautan laporan publik tidak menyertakan foto.
- Hapus file terkait ketika transaksi dihapus; ganti atau hapus lampiran memperbarui file dan metadata transaksi.
- Tambahkan petunjuk untuk lokasi folder, penyimpanan persisten, dan pencadangan file.

## Bukan cakupan

- Banyak lampiran, PDF, atau format gambar HEIC.
- Membagikan foto lewat tautan publik.
- Pengubahan ukuran/kompresi foto otomatis atau object storage.

## Pendekatan

1. **Folder privat pada server (dipilih pengguna).** Simpan file di luar direktori publik, beri nama acak, simpan metadata minimal di MySQL, dan layani melalui endpoint autentikasi. Ini menjaga database tetap kecil dan memakai server yang sudah ada, tetapi folder perlu penyimpanan persisten dan pencadangan tersendiri.
2. **Simpan byte foto sebagai blob MySQL.** Backup data dan foto terpusat, tetapi memperbesar database serta beban backup.
3. **Object storage.** Cocok untuk beberapa server dan skala lebih besar, tetapi memerlukan layanan, kredensial, dan konfigurasi tambahan.

## Keamanan dan perilaku

- Validasi ukuran, MIME, dan tanda tangan byte gambar di server; jangan mempercayai nama file atau MIME dari browser.
- Decode gambar pada server dan tolak file yang rusak atau berukuran lebih dari 16 megapiksel.
- Wajibkan ukuran Content-Length pada multipart agar badan permintaan dapat dibatasi sebelum diparsing.
- Nama berkas dibuat acak dan tidak memuat data pengguna; jangan simpan file di folder yang dapat diakses sebagai URL statis.
- Semua operasi unggah/ubah/hapus dan pembacaan foto memerlukan sesi bendahara.
- Endpoint foto memakai `private, no-store` dan tipe konten yang divalidasi.
- Foto tidak muncul pada API atau halaman laporan publik.

## Keputusan implementasi

- Direktori unggahan ditentukan melalui `NUXT_UPLOAD_DIR`, dengan default `./.data/receipts` relatif ke direktori kerja server. Server pengembangan menolak penyajian file dari folder unggahan.
- Gunakan `sharp` untuk decode gambar dengan batas 16 megapiksel; simpan byte file aslinya setelah lolos decode.
- Satu foto per transaksi; unggah foto baru mengganti foto sebelumnya.
- Transaksi lama tetap valid tanpa foto.
- Pengujian otomatis/build tidak dijalankan kecuali diminta, sesuai instruksi workspace.
