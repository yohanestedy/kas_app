# Kas Bersama

Aplikasi pencatatan kas masuk/keluar berbasis **Nuxt 4 (Vue)** + **MySQL** dengan ORM **Drizzle**.
Produksi berjalan di Docker dan di-deploy otomatis lewat GitHub Actions setiap ada perubahan di branch `main`.

Untuk development di lokal **tidak perlu Docker**. Cukup Node.js, MySQL, dan `npm run dev`.

---

## Daftar isi

1. [Alur kerja singkat](#alur-kerja-singkat)
2. [Development lokal](#development-lokal)
3. [Struktur project](#struktur-project)
4. [Menambah fitur: yang wajib diperhatikan](#menambah-fitur-yang-wajib-diperhatikan)
5. [Checklist sebelum membuat Pull Request](#checklist-sebelum-membuat-pull-request)
6. [Produksi & deploy](#produksi--deploy)

---

## Alur kerja singkat

```
branch fitur ──► Pull Request ──► CI: cek build ──► review ──► merge ke main
                                                                   │
                  ┌────────────────────────────────────────────────┘
                  ▼
   CI/CD otomatis: build image ─► migrasi database ─► restart app di server
```

- **Jangan push langsung ke `main`.** Setiap commit di `main` langsung ter-deploy ke produksi.
- Setiap Pull Request otomatis dicek: GitHub Actions mem-build aplikasi. Kalau build gagal, PR jangan di-merge.
- Setelah PR di-merge, deploy berjalan otomatis (± 1–2 menit). Tidak ada langkah manual di server.

```bash
git checkout main && git pull
git checkout -b fitur/nama-fitur
# ... kerjakan, commit ...
git push -u origin fitur/nama-fitur
# buka GitHub → "Compare & pull request"
```

---

## Development lokal

### Prasyarat

- **Node.js 22.22.3 atau lebih baru**
- **MySQL 8.0 atau 5.7** (produksi memakai MySQL 8.0). Hindari MySQL 8.4 / 9.x, misalnya versi default
  Homebrew saat ini: metode login lamanya sudah dihapus sehingga driver `mysql2` gagal konek tanpa konfigurasi TLS.

### Langkah pertama kali

1. **Clone & pasang dependensi**

   ```bash
   git clone https://github.com/yohanestedy/kas_app.git
   cd kas_app
   npm ci
   ```

   Pakai `npm ci` (bukan `npm install`) agar versi paket sama persis dengan `package-lock.json`.

2. **Siapkan database MySQL.** Pilih salah satu:

   **Opsi A: MySQL di Docker (paling cepat, versinya sama dengan produksi).** Hanya database yang di Docker; aplikasi tetap `npm run dev`.

   ```bash
   docker run -d --name kas-mysql --restart unless-stopped -p 3306:3306 \
     -e MYSQL_ROOT_PASSWORD=root-lokal -e MYSQL_DATABASE=kas_app \
     -e MYSQL_USER=kas -e MYSQL_PASSWORD=password-lokal \
     -v kas-mysql-data:/var/lib/mysql \
     mysql:8.0 --default-authentication-plugin=mysql_native_password
   ```

   Lanjut ke langkah 3. Database `kas_app` dan user `kas` sudah dibuat otomatis.

   **Opsi B: MySQL yang sudah terpasang di komputer (8.0 / 5.7).** Buat database & user:

   ```sql
   CREATE DATABASE kas_app CHARACTER SET utf8mb4;
   CREATE USER 'kas'@'localhost' IDENTIFIED WITH mysql_native_password BY 'password-lokal';
   GRANT ALL PRIVILEGES ON kas_app.* TO 'kas'@'localhost';
   ```

   > **Penting untuk MySQL 8:** pakai `IDENTIFIED WITH mysql_native_password`. Driver `mysql2` versi terbaru menolak
   > metode login bawaan MySQL 8 (`caching_sha2_password`) tanpa TLS dan muncul error
   > `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`. Di MySQL 5.7 bagian `IDENTIFIED WITH ...` boleh dihilangkan.

3. **Buat file `.env`**

   ```bash
   cp .env.example .env
   ```

   | Variabel | Wajib | Keterangan |
   |---|---|---|
   | `NUXT_DATABASE_URL` | ya | `mysql://kas:password-lokal@localhost:3306/kas_app` (karakter khusus di password harus di-URL-encode) |
   | `NUXT_APP_SECRET` | di produksi | Kunci enkripsi cookie login, minimal 32 karakter (`openssl rand -base64 32`). Saat `npm run dev`, Nuxt membuatkan otomatis bila kosong. |
   | `NUXT_UPLOAD_DIR` | tidak | Folder foto struk. Default `./.data/receipts`. |

   File `.env` sudah di-ignore git. **Jangan pernah commit `.env`.**

4. **Buat tabel (migrasi) & akun login**

   ```bash
   npm run db:migrate                  # membuat/memperbarui tabel sesuai folder drizzle/
   npm run users -- add email@kamu.com # tambah akun (kata sandi ditanyakan, min. 12 karakter)
   ```

5. **Jalankan**

   ```bash
   npm run dev
   ```

   Buka http://localhost:3000.

### Perintah npm

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server development dengan hot reload |
| `npm run build` | Build produksi (CI menjalankan ini juga; harus lolos sebelum PR) |
| `npm run preview` | Jalankan hasil build secara lokal |
| `npm run db:generate` | Buat file migrasi baru dari perubahan `server/database/schema.ts` |
| `npm run db:migrate` | Terapkan migrasi ke database lokal |
| `npm run users -- <perintah>` | Kelola akun: `list`, `add <email>`, `password <email>`, `remove <email>` |
| `npm run admin:create` | (Lama) buat akun pertama; sekarang lebih baik pakai `npm run users -- add` |

---

## Struktur project

```
app/                      Frontend (Vue/Nuxt)
  pages/                  Halaman; nama file = URL (pages/transactions/[id].vue → /transactions/123)
  components/             Komponen UI (TransactionForm, TransactionTable, ...)
  middleware/auth.global.ts  Wajib login untuk semua halaman, kecuali /login dan /share/*
server/
  api/                    Endpoint API; nama file = route + method (index.post.ts → POST /api/...)
  database/schema.ts      Definisi tabel (sumber kebenaran struktur database)
  database/mysql.ts       Koneksi MySQL
  utils/                  Helper server: auth, validasi, uang, foto struk, token berbagi
shared/types/             Tipe yang dipakai frontend & server
drizzle/                  File migrasi SQL hasil `db:generate` (JANGAN diedit manual setelah di-merge)
scripts/                  Script CLI: migrate.ts, users.ts (juga dipakai di produksi), create-admin.ts
docs/superpowers/         Dokumen desain & rencana fitur sebelumnya
Dockerfile, docker-compose.yml, .github/workflows/   Konfigurasi produksi & CI/CD
```

---

## Menambah fitur: yang wajib diperhatikan

### 1. Perubahan struktur database (paling penting)

Migrasi diterapkan **otomatis** ke database produksi saat deploy. Alurnya:

1. Ubah `server/database/schema.ts`.
2. Jalankan `npm run db:generate`. File baru muncul di `drizzle/` (SQL + `meta/`).
3. Jalankan `npm run db:migrate` untuk mencoba di database lokal, lalu tes aplikasinya.
4. **Commit semua file baru di `drizzle/`**, termasuk `drizzle/meta/*`.

Aturan:

- **Jangan edit atau hapus file migrasi yang sudah di-merge ke `main`.** File itu sudah dijalankan di produksi. Kalau perlu koreksi, buat migrasi baru.
- **Jangan pakai `drizzle-kit push`.** Selalu `generate` lalu `migrate`, supaya ada file migrasi yang bisa dijalankan di produksi.
- **Hati-hati dengan perubahan yang menghapus/mengganti nama** (drop column, rename). Saat migrasi berjalan, app versi lama masih melayani pengguna sebentar. Lebih aman dua tahap: tambah kolom baru & pakai di kode → PR berikutnya baru hapus kolom lama.
- **Migrasi MySQL tidak bisa di-rollback otomatis.** Kalau migrasi gagal di tengah, deploy berhenti dan app lama tetap jalan, tapi sebagian perubahan mungkin sudah diterapkan dan perlu diperbaiki manual. Uji migrasi di lokal sebelum PR.
- Kalau ada data penting yang berubah bentuk, sebutkan di deskripsi PR.

### 2. Environment variable baru

Kalau fitur butuh variabel `.env` baru, ubah **tiga tempat**:

1. `.env.example`, untuk development lokal.
2. `docker-compose.yml` → bagian `services.app.environment`. **Produksi hanya meneruskan variabel yang tertulis di sini.** Kalau lupa, variabelnya kosong di produksi walau sudah ada di `.env` server.
3. `deploy.env.example`, lalu kabari pemilik server untuk mengisi nilainya di `~/apps/kas_app/.env` **sebelum** PR di-merge.

Rahasia (password, API key) tidak boleh ditulis langsung di kode atau `docker-compose.yml`.

### 3. Login & akses

- Aplikasi **tidak punya sistem role**. Semua akun punya akses penuh yang sama.
- Setiap endpoint API baru **wajib** memanggil `await requireTreasurer(event)` di awal (lihat endpoint yang sudah ada). Pengecualian hanya login/logout/session dan laporan publik `server/api/public/[token].get.ts`.
- Halaman baru otomatis wajib login (middleware `auth.global.ts`), kecuali `/login` dan `/share/*`.
- Laporan publik (`/share/<token>`) bisa dibuka siapa pun yang punya tautan. Jangan menampilkan data sensitif (misalnya foto struk) di situ.

### 4. Uang

- Nominal disimpan sebagai **bilangan bulat rupiah** (`BIGINT`, tipe `bigint` di TypeScript). Jangan pakai float/desimal.
- Validasi input lewat `server/utils/validation.ts`, kirim ke frontend lewat `serializeTransaction()` / `sumBalances()` di `server/utils/money.ts`.

### 5. Foto struk

- File disimpan di folder `NUXT_UPLOAD_DIR` (lokal: `./.data/receipts`, produksi: volume `receipts/` di server), **bukan** di database dan **bukan** di folder `public/`.
- Setiap upload otomatis diproses di server (`server/utils/receipt.ts`): diluruskan orientasinya, diperkecil maks. 2560 px, disimpan sebagai WebP, dan metadata/GPS dibuang. Batas upload 15 MB.
- Foto hanya bisa diakses lewat endpoint yang mewajibkan login.

### 6. Dependensi (paket npm)

- Selalu commit `package-lock.json` bersama perubahan `package.json`.
- Server produksi memakai **CPU ARM (arm64/aarch64)**. Paket dengan binary native harus mendukung `linux/arm64` (contoh: `sharp` aman).
- Beberapa paket ditulis `latest` di `package.json`; versi sebenarnya dikunci oleh `package-lock.json`. Jangan menjalankan `npm update` sembarangan tanpa mengetes.

### 7. Script CLI yang perlu jalan di server

Image produksi tidak berisi source code atau `node_modules` lengkap. Script di `scripts/` yang perlu dijalankan di server harus:

- ditambahkan ke perintah `esbuild` di `Dockerfile` (di-bundle jadi `scripts/<nama>.mjs`);
- hanya meng-import file dengan **import eksplisit**. Auto-import Nuxt (`defineEventHandler`, `useRuntimeConfig`, dll.) tidak tersedia di luar Nuxt.

Saat ini `scripts/users.ts` memakai `server/database/*` dan `server/utils/password.ts`, jadi file-file itu harus tetap memakai import eksplisit.

---

## Checklist sebelum membuat Pull Request

- [ ] `npm run build` berhasil tanpa error.
- [ ] Fitur dites manual di lokal: login, tambah/edit/hapus transaksi, upload foto, laporan publik (kalau terkait).
- [ ] Kalau mengubah `schema.ts`: file migrasi di `drizzle/` ikut di-commit, dan `npm run db:migrate` sudah dicoba di lokal.
- [ ] Kalau ada env variable baru: sudah ditambahkan di `.env.example`, `docker-compose.yml`, `deploy.env.example`, dan pemilik server sudah dikabari.
- [ ] Endpoint API baru memanggil `requireTreasurer(event)`.
- [ ] Tidak ada `.env`, file dump `.sql`, atau foto struk yang ikut ter-commit.
- [ ] Deskripsi PR menjelaskan apa yang berubah dan apakah ada perubahan database.

---

## Produksi & deploy

Bagian ini untuk pemilik server. Developer cukup membuat PR; deploy berjalan otomatis setelah merge.

### Cara kerja

- Server: Ubuntu ARM (Oracle Cloud), folder `~/apps/kas_app`, di belakang Caddy (`reverse_proxy localhost:<APP_PORT>`).
- Container: `kas_app-app-1` (Nuxt, port `APP_PORT` → 3000) dan `kas_app-db-1` (MySQL 8.0, tidak membuka port ke luar).
- Setiap push ke `main`, workflow `.github/workflows/deploy.yml` akan:
  1. build image `linux/arm64` dan push ke `ghcr.io/yohanestedy/kas_app`;
  2. di server: pull image → **jalankan migrasi database** (kalau gagal, deploy berhenti dan app lama tetap jalan) → restart app dan tunggu sampai sehat.
- Pull Request hanya menjalankan build (tanpa deploy).

Isi folder server:

```
~/apps/kas_app/
├── docker-compose.yml   dikirim otomatis oleh CI
├── .env                 rahasia produksi (lihat deploy.env.example); APP_IMAGE diisi CI
├── initdb/              dump SQL awal (hanya dipakai saat database pertama kali dibuat)
└── receipts/            foto struk (backup bersama database!)
```

GitHub Secrets (Settings → Secrets and variables → Actions): `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY`.

### Perintah di server

Jalankan dari `~/apps/kas_app`:

```bash
docker compose ps                                     # status container
docker compose logs -f app                            # log aplikasi
docker compose restart app                            # restart app

docker compose exec app node scripts/users.mjs list   # kelola akun
docker compose exec app node scripts/users.mjs add email@contoh.com
docker compose exec app node scripts/users.mjs password email@contoh.com
docker compose exec app node scripts/users.mjs remove email@contoh.com

docker compose exec app node scripts/migrate.mjs      # migrasi manual (biasanya tidak perlu)
```

**Backup database:**

```bash
docker compose exec db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" kas_app' > backup-$(date +%F).sql
```

Backup folder `receipts/` juga, karena foto struk tidak ada di database.

**Rollback ke versi sebelumnya:** ubah `APP_IMAGE` di `.env` ke tag commit lama
(`ghcr.io/yohanestedy/kas_app:<sha-commit>`), lalu `docker compose up -d`.
Perubahan database tidak ikut di-rollback, jadi pastikan versi lama masih cocok dengan struktur database saat ini.

### Rekomendasi pengaturan repo

Di GitHub → Settings → Branches, tambahkan aturan untuk `main`: **Require a pull request before merging** dan
**Require status checks to pass** (pilih job `build`). Dengan begitu tidak ada yang bisa langsung push ke produksi tanpa PR dan build yang lolos.
