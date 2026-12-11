<script setup lang="ts">
interface ShareStatus { active: boolean; createdAt: string | null }
const status = ref<ShareStatus>({ active: false, createdAt: null })
const shareUrl = ref('')
const loading = ref(true)
const working = ref(false)
const message = ref('')
const errorMessage = ref('')

async function loadStatus() {
  loading.value = true
  try { status.value = await $fetch<ShareStatus>('/api/sharing') }
  catch { errorMessage.value = 'Status tautan belum dapat dimuat.' }
  finally { loading.value = false }
}

async function createLink() {
  working.value = true
  errorMessage.value = ''
  message.value = ''
  try {
    const result = await $fetch<{ path: string; createdAt: string }>('/api/sharing', { method: 'POST' })
    shareUrl.value = `${window.location.origin}${result.path}`
    status.value = { active: true, createdAt: result.createdAt }
    message.value = 'Tautan siap dibagikan. Simpan atau salin tautan ini.'
  } catch {
    errorMessage.value = 'Tautan belum dapat dibuat.'
  } finally {
    working.value = false
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    message.value = 'Tautan berhasil disalin.'
  } catch {
    message.value = 'Salin tautan dari kolom di bawah.'
  }
}

async function revokeLink() {
  if (!window.confirm('Cabut tautan ini? Orang yang memilikinya tidak lagi dapat membuka laporan.')) return
  working.value = true
  errorMessage.value = ''
  try {
    await $fetch('/api/sharing', { method: 'DELETE' })
    status.value = { active: false, createdAt: null }
    shareUrl.value = ''
    message.value = 'Tautan sudah dicabut.'
  } catch {
    errorMessage.value = 'Tautan belum dapat dicabut.'
  } finally {
    working.value = false
  }
}

onMounted(loadStatus)
</script>

<template>
  <div class="sharing-page">
    <section class="page-heading">
      <div><p class="eyebrow">Akses baca-saja</p><h1>Bagikan laporan kas</h1><p class="heading-copy">Penerima tautan dapat melihat saldo dan seluruh transaksi terkini.</p></div>
    </section>

    <section class="share-card">
      <div class="share-card-icon" aria-hidden="true">↗</div>
      <p class="eyebrow">Tautan laporan</p>
      <h2>{{ status.active ? 'Tautan sedang aktif' : 'Bagikan dengan tautan' }}</h2>
      <p v-if="loading" class="body-copy">Memeriksa tautan…</p>
      <p v-else-if="status.active" class="body-copy">Laporan kas dapat dilihat tanpa login. Tautan hanya untuk melihat dan selalu menampilkan catatan terbaru.</p>
      <p v-else class="body-copy">Buat tautan baca-saja agar anggota dapat melihat rincian kas tanpa mengubah catatan.</p>

      <div v-if="status.active && shareUrl" class="share-url-row">
        <input :value="shareUrl" readonly aria-label="Tautan laporan kas">
        <button type="button" class="button button-primary" @click="copyLink">Salin tautan</button>
      </div>
      <div v-else-if="status.active" class="link-note"><span aria-hidden="true">ℹ</span><span>Tautan yang sudah dibuat tidak disimpan dalam bentuk yang bisa ditampilkan kembali. Buat tautan baru untuk mendapatkan tautan yang dapat disalin.</span></div>

      <div class="share-actions">
        <button class="button button-primary" type="button" :disabled="loading || working" @click="createLink">{{ working ? 'Memproses…' : status.active ? 'Ganti tautan' : 'Buat tautan' }} <span aria-hidden="true">→</span></button>
        <button v-if="status.active" class="button button-danger" type="button" :disabled="working" @click="revokeLink">Cabut tautan</button>
      </div>

      <p v-if="status.active && status.createdAt" class="created-note">Tautan aktif sejak {{ new Date(status.createdAt).toLocaleDateString('id-ID') }}.</p>
      <p v-if="message" class="inline-success" role="status">{{ message }}</p>
      <p v-if="errorMessage" class="inline-error" role="alert">{{ errorMessage }}</p>
    </section>

    <aside class="privacy-note"><strong>Catatan privasi</strong><span>Siapa pun yang memiliki tautan dapat melihat seluruh saldo dan riwayat transaksi. Tautan baru otomatis menggantikan tautan sebelumnya.</span></aside>
  </div>
</template>

<style scoped>
.sharing-page { display: grid; gap: 21px; }
.page-heading h1 { margin: 5px 0; font-size: clamp(1.8rem, 4vw, 2.4rem); letter-spacing: -.06em; }
.heading-copy { margin: 0; color: var(--muted); font-size: .88rem; }
.share-card { width: min(100%, 690px); padding: 28px; border: 1px solid var(--line); border-radius: 16px; background: #fff; box-shadow: 0 12px 36px rgb(27 49 39 / 4%); }
.share-card-icon { display: grid; width: 42px; height: 42px; margin-bottom: 21px; place-items: center; border-radius: 13px; color: var(--green); background: var(--green-soft); font-size: 1.25rem; font-weight: 700; }
.share-card .eyebrow { margin-bottom: 5px; }
.share-card h2 { margin: 0 0 8px; font-size: 1.3rem; letter-spacing: -.04em; }
.body-copy { max-width: 540px; margin: 0 0 20px; color: #7d8981; font-size: .85rem; line-height: 1.65; }
.share-url-row { display: flex; gap: 8px; margin: 19px 0 12px; }
.share-url-row input { min-width: 0; flex: 1; padding: 0 12px; border: 1px solid var(--line); border-radius: 9px; color: #64736a; background: #f9faf7; font-size: .8rem; }
.button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 42px; padding: 0 14px; border: 0; border-radius: 9px; font-size: .8rem; font-weight: 700; }
.button-primary { color: #fff; background: var(--green); }
.button-primary:hover { background: var(--green-dark); }
.button-primary:disabled, .button-danger:disabled { cursor: wait; opacity: .65; }
.button-danger { color: #a24a35; background: #fbefea; }
.button-danger:hover { background: #f7e2d8; }
.share-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.link-note { display: flex; gap: 8px; padding: 11px 12px; border-radius: 9px; color: #6f7d74; background: #f4f6f2; font-size: .76rem; line-height: 1.5; }
.created-note { margin: 15px 0 0; color: #98a29b; font-size: .72rem; }
.inline-success, .inline-error { margin: 13px 0 0; padding: 10px 12px; border-radius: 8px; font-size: .78rem; }
.inline-success { color: #2c684a; background: #edf6ef; }
.inline-error { color: #963d32; background: #faeee8; }
.privacy-note { display: grid; gap: 5px; width: min(100%, 690px); padding: 15px 18px; border: 1px solid #efe3cb; border-radius: 12px; color: #786842; background: #faf6eb; font-size: .78rem; line-height: 1.55; }
.privacy-note strong { color: #5f4d2e; font-size: .8rem; }
@media (max-width: 560px) { .share-card { padding: 22px 17px; } .share-url-row { flex-direction: column; } .share-url-row input { min-height: 42px; } }
</style>
