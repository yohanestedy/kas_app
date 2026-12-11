# Unggah Foto Struk Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bendahara dapat mengunggah, melihat, mengganti, dan menghapus foto struk pada transaksi kas.

**Architecture:** Foto disimpan sebagai file di folder privat server yang dapat dikonfigurasi. MySQL hanya menyimpan kunci acak dan MIME yang tervalidasi. API terproteksi sesi menerima multipart, menyajikan foto inline dengan header privat, dan tidak pernah menyertakan foto pada respons/halaman tautan publik.

**Tech Stack:** Nuxt 4 server routes, Vue 3, H3 multipart handling, Drizzle ORM, MySQL, Node filesystem.

**Spec:** `docs/superpowers/specs/2026-12-07-upload-foto-struk-design.md`

## Global Constraints

- Satu foto per transaksi; transaksi lama tetap valid tanpa foto.
- Format yang diterima: JPEG, PNG, WebP; maksimal 5 MB.
- Gambar harus berhasil didekode server dengan batas 16 megapiksel; permintaan multipart harus menyertakan `Content-Length` dan totalnya maksimal 5 MiB + 64 KiB.
- Foto hanya dapat dibaca oleh bendahara yang sudah login; foto tidak ditampilkan pada share publik.
- File disimpan di luar direktori publik; folder unggahan harus persisten dan dicadangkan di deployment.
- Jangan mempercayai nama berkas atau MIME dari browser; validasi isi gambar di server.
- Jangan menambah atau menjalankan tes/build kecuali diminta user, sesuai instruksi workspace.

## Review Focus

- File bukan gambar, MIME palsu, signature gambar tidak cocok, dan format di luar JPEG/PNG/WebP harus ditolak.
- File tepat di atas 5 MB harus ditolak sebelum disimpan.
- Gambar dengan header cocok tetapi payload rusak atau lebih dari 16 megapiksel harus ditolak.
- Multipart tanpa `Content-Length` tidak boleh dibaca penuh ke memori.
- Pengguna tanpa sesi tidak boleh membaca atau mengubah file bukti.
- Ganti/hapus lampiran dan hapus transaksi tidak boleh meninggalkan lampiran yang tertaut salah.
- Share publik tidak boleh mengeluarkan kunci file atau URL endpoint bukti.

---

## Files and Responsibilities

- `server/database/schema.ts`, `drizzle/`: simpan kunci file acak dan tipe konten per transaksi; migrasi database.
- `nuxt.config.ts`, `.env.example`, `.gitignore`: direktori unggahan privat yang dapat dikonfigurasi, dikecualikan dari Vite dev serving, dan tidak masuk Git.
- `server/utils/receipt.ts`, `server/utils/receipt-cleanup.ts`, `server/utils/transaction-request.ts`: validasi/decode JPEG/PNG/WebP, ukuran, pembuatan/penghapusan file acak, akses path aman, rekonsiliasi file setelah transaksi database gagal, parsing JSON/multipart, dan kontrak upload yang sama untuk create/update.
- `package.json`, `package-lock.json`: decoder gambar server-side dengan batas dimensi.
- `server/api/transactions/index.post.ts`, `server/api/transactions/[id].put.ts`, `server/api/transactions/[id].delete.ts`: unggah, ganti/hapus lampiran, serta bersihkan file saat transaksi dihapus.
- `server/api/transactions/[id].get.ts`, `server/api/transactions/index.get.ts`, `server/api/public/[token].get.ts`: ekspos hanya penanda `hasReceipt` pada query privat dan pastikan data publik tidak memuat metadata lampiran.
- `server/api/transactions/[id]/receipt.get.ts`: sajikan foto untuk bendahara login dengan tipe konten tervalidasi dan header `private, no-store`.
- `app/types/transaction.ts`, `app/components/TransactionForm.vue`, `app/pages/transactions/new.vue`, `app/pages/transactions/[id].vue`, `app/components/TransactionTable.vue`: pilihan/pratinjau foto, unggah FormData, pratinjau foto tersimpan, kontrol ganti/hapus, dan indikator struk pada riwayat.
- `README.md`: konfigurasi folder persisten dan instruksi backup bukti transaksi.

## Task 1: Add private receipt storage and schema

**Interfaces:** Add nullable `receiptKey: string | null` and `receiptMime: 'image/jpeg' | 'image/png' | 'image/webp' | null` columns to `transactions`. Add runtime config `uploadDir` sourced from `NUXT_UPLOAD_DIR`, defaulting to `./.data/receipts`. In `server/utils/receipt.ts`, define `ReceiptMime = 'image/jpeg' | 'image/png' | 'image/webp'` and `ValidatedReceipt = { buffer: Buffer; mime: ReceiptMime }`; expose `validateReceipt(buffer: Buffer, claimedMime: string): Promise<ValidatedReceipt>` (throw HTTP 400/413 for invalid files and reject failed decodes or images over 16 megapixels), `saveReceipt(image: ValidatedReceipt): Promise<{ key: string; mime: ReceiptMime }>`, `readReceipt(key: string): Promise<Buffer | null>`, and `deleteReceipt(key: string): Promise<void>`. Stored keys are generated UUIDs with server-derived extensions; no user-provided path is accepted.

- [x] Add schema columns and generate a Drizzle migration.
- [x] Add `NUXT_UPLOAD_DIR` runtime config, exclude the receipt folder from Vite dev file serving, and ignore the default data folder from Git.
- [x] Implement exact JPEG, PNG, and WebP signatures, full decoding with a 16-megapixel limit, and a strict 5 MiB maximum.
- [x] Implement safe directory creation, UUID-based file storage, safe reads, and idempotent deletion.
- [x] Statically review generated migration, extension mapping, and that resolved paths remain under the configured receipt directory.

## Task 2: Integrate authenticated receipt lifecycle in transaction APIs

**Consumes:** Task 1 storage helpers and schema fields.

**Produces:** Transaction request multipart fields preserve current JSON fields; optional `receipt` part uploads/replaces a photo; `removeReceipt=1` deletes the current receipt. Private transaction responses contain only `hasReceipt: boolean`. `GET /api/transactions/:id/receipt` requires a treasurer session and streams the stored image.

- [x] Add multipart parsing and server validation to transaction create/update while preserving all current validation and personnel locking rules.
- [x] Save a new file before metadata update; clean it up for known 4xx rollbacks, reconcile it against MySQL on other failures, and preserve it when commit outcome is uncertain; after a successful update, delete the superseded file.
- [x] Add an authenticated receipt GET route with validated content type, `private, no-store`, and `X-Content-Type-Options: nosniff` headers.
- [x] Clean up attached files after deleting a transaction; handle missing files safely and leave only unreferenced files if filesystem cleanup itself fails.
- [x] Confirm public response projections contain no receipt key, MIME, or URL, and private list/detail responses expose only `hasReceipt`.

## Task 3: Add receipt controls to responsive Vue flows

**Consumes:** Task 2 multipart contract and receipt GET route.

**Produces:** `TransactionDraft` includes optional `receipt: File | null` and `removeReceipt: boolean`. Create/edit pages submit `FormData`; the form previews a selected photo, shows an existing authorized image on edit, and allows replacing or removing it.

- [x] Add mobile-friendly image input with `accept="image/jpeg,image/png,image/webp"`, file-size feedback, and preview/revoke object URLs safely.
- [x] Extend transaction form state and submit payload for optional attachment and explicit removal.
- [x] Use `FormData` in create/edit pages without manually setting multipart content-type.
- [x] Show an authenticated receipt preview button when `hasReceipt`; open a same-page modal with close button, backdrop dismissal, and Escape support, while leaving public share UI unchanged.
- [x] Statically review empty, existing, replacement, and removal UI states for both income and expense forms.

## Task 4: Document persistent storage and handoff

- [x] Add `NUXT_UPLOAD_DIR` default and backup/persistence notes to `.env.example` and `README.md`.
- [x] Review the final changes statically for private file paths, auth checks, and absence of receipt fields from public response paths.
- [x] Do not run tests or build unless the user requests verification.

## Execution Notes

- Implement in the current workspace; no Git repository is present for commits/worktrees.
- No test files or test commands are added because the higher-priority workspace instruction prohibits them unless requested.
