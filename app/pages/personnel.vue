<script setup lang="ts">
interface Personnel { id: string; name: string; note: string | null; createdAt: string }
const people = ref<Personnel[]>([])
const name = ref('')
const note = ref('')
const editingId = ref<string | null>(null)
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

async function loadPeople() {
  loading.value = true
  try { people.value = await $fetch<Personnel[]>('/api/personnel') }
  catch { errorMessage.value = 'Daftar personil belum dapat dimuat.' }
  finally { loading.value = false }
}

function resetForm() {
  name.value = ''
  note.value = ''
  editingId.value = null
}

function editPerson(person: Personnel) {
  editingId.value = person.id
  name.value = person.name
  note.value = person.note || ''
  successMessage.value = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function savePerson() {
  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    if (editingId.value) {
      await $fetch(`/api/personnel/${editingId.value}`, { method: 'PUT', body: { name: name.value, note: note.value } })
      successMessage.value = 'Nama personil berhasil diperbarui.'
    } else {
      await $fetch('/api/personnel', { method: 'POST', body: { name: name.value, note: note.value } })
      successMessage.value = 'Personil berhasil ditambahkan.'
    }
    resetForm()
    await loadPeople()
  } catch (error: any) {
    errorMessage.value = error?.data?.statusMessage || 'Data personil belum dapat disimpan.'
  } finally {
    saving.value = false
  }
}

async function archivePerson(person: Personnel) {
  if (!window.confirm(`Arsipkan ${person.name}? Namanya tetap terlihat pada transaksi lama.`)) return
  errorMessage.value = ''
  successMessage.value = ''
  try {
    await $fetch(`/api/personnel/${person.id}`, { method: 'DELETE' })
    if (editingId.value === person.id) resetForm()
    successMessage.value = `${person.name} diarsipkan.`
    await loadPeople()
  } catch {
    errorMessage.value = 'Personil belum dapat diarsipkan.'
  }
}

onMounted(loadPeople)
</script>

<template>
  <div class="personnel-page">
    <section class="page-heading">
      <div><p class="eyebrow">Daftar kas</p><h1>Personil</h1><p class="heading-copy">Pilih nama penyetor atau penerima saat mencatat transaksi.</p></div>
      <NuxtLink class="button button-primary" to="/transactions/new">＋ Catat transaksi</NuxtLink>
    </section>

    <p v-if="errorMessage" class="inline-error" role="alert">{{ errorMessage }}</p>
    <p v-if="successMessage" class="inline-success" role="status">{{ successMessage }}</p>

    <div class="personnel-layout">
      <section class="person-form-card">
        <div class="card-heading"><span class="form-icon" aria-hidden="true">＋</span><div><p class="eyebrow">{{ editingId ? 'Perbarui daftar' : 'Tambah nama' }}</p><h2>{{ editingId ? 'Ubah personil' : 'Personil baru' }}</h2></div></div>
        <form class="person-form" @submit.prevent="savePerson">
          <label for="person-name">Nama lengkap</label>
          <input id="person-name" v-model="name" maxlength="160" placeholder="Contoh: Rina Putri" required>
          <label for="person-note">Catatan <span>· opsional</span></label>
          <input id="person-note" v-model="note" maxlength="240" placeholder="Contoh: Koordinator kelas">
          <button class="button button-primary" type="submit" :disabled="saving || !name.trim()">{{ saving ? 'Menyimpan…' : editingId ? 'Simpan perubahan' : 'Tambah personil' }}</button>
          <button v-if="editingId" class="cancel-edit" type="button" @click="resetForm">Batal mengubah</button>
        </form>
        <div class="usage-note"><strong>Catatan tetap terhubung</strong><span>Personil yang diarsipkan tidak muncul di form transaksi baru. Namanya tetap ada pada transaksi terdahulu.</span></div>
      </section>

      <section class="people-card">
        <div class="list-heading"><div><p class="eyebrow">Pilihan transaksi</p><h2>Personil aktif</h2></div><span>{{ people.length }} nama</span></div>
        <div v-if="loading" class="empty-state">Memuat daftar personil…</div>
        <div v-else-if="!people.length" class="empty-state"><span class="person-empty-icon" aria-hidden="true">♧</span><strong>Belum ada personil</strong><span>Tambahkan nama untuk mencatat siapa yang menyetor atau menerima kas.</span></div>
        <article v-for="person in people" :key="person.id" class="person-row">
          <span class="person-avatar" aria-hidden="true">{{ person.name.trim().slice(0, 1).toUpperCase() }}</span>
          <div class="person-copy"><strong>{{ person.name }}</strong><span>{{ person.note || 'Personil kas' }}</span></div>
          <div class="person-actions"><button type="button" @click="editPerson(person)">Ubah</button><button class="archive-action" type="button" @click="archivePerson(person)">Arsipkan</button></div>
        </article>
      </section>
    </div>
  </div>
</template>

<style scoped>
.personnel-page { display: grid; gap: 19px; }
.page-heading { display: flex; align-items: end; justify-content: space-between; gap: 15px; }
.page-heading h1 { margin: 5px 0; font-size: clamp(1.8rem, 4vw, 2.4rem); letter-spacing: -.06em; }
.heading-copy { margin: 0; color: var(--muted); font-size: .87rem; }
.button { display: inline-flex; align-items: center; justify-content: center; min-height: 41px; padding: 0 14px; border: 0; border-radius: 9px; font-size: .78rem; font-weight: 700; }
.button-primary { color: #fff; background: var(--green); }
.button-primary:disabled { cursor: wait; opacity: .65; }
.personnel-layout { display: grid; grid-template-columns: minmax(250px, .78fr) minmax(0, 1.5fr); align-items: start; gap: 16px; }
.person-form-card, .people-card { padding: 20px; border: 1px solid var(--line); border-radius: 15px; background: #fff; }
.card-heading { display: flex; align-items: center; gap: 11px; margin-bottom: 20px; }
.form-icon { display: grid; width: 36px; height: 36px; place-items: center; border-radius: 11px; color: var(--green); background: var(--green-soft); font-size: 1.15rem; font-weight: 600; }
.card-heading .eyebrow, .list-heading .eyebrow { margin-bottom: 3px; }
.card-heading h2, .list-heading h2 { margin: 0; font-size: 1.07rem; letter-spacing: -.035em; }
.person-form { display: grid; gap: 8px; }
.person-form label { margin-top: 4px; color: #435249; font-size: .78rem; font-weight: 700; }
.person-form label span { color: #9aa49d; font-size: .7rem; font-weight: 500; }
.person-form input { width: 100%; height: 42px; padding: 0 11px; border: 1px solid #e0e6df; border-radius: 8px; font-size: .8rem; }
.person-form button { margin-top: 8px; }
.cancel-edit { justify-self: center; border: 0; color: #79867e; background: none; font-size: .76rem; }
.usage-note { display: grid; gap: 5px; margin-top: 21px; padding: 12px; border-radius: 9px; color: #748078; background: #f4f7f1; font-size: .72rem; line-height: 1.5; }
.usage-note strong { color: #4d6455; font-size: .74rem; }
.list-heading { display: flex; align-items: end; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
.list-heading > span { color: #8a968e; font-size: .73rem; }
.person-row { display: flex; align-items: center; gap: 11px; min-height: 68px; border-bottom: 1px solid #edf0eb; }
.person-row:last-child { border-bottom: 0; }
.person-avatar { display: grid; width: 36px; height: 36px; flex: 0 0 auto; place-items: center; border: 1px solid #e1ece2; border-radius: 50%; color: var(--green-dark); background: #f0f6ef; font-size: .78rem; font-weight: 700; }
.person-copy { display: grid; flex: 1; min-width: 0; gap: 4px; }
.person-copy strong { overflow: hidden; color: #304239; font-size: .83rem; text-overflow: ellipsis; white-space: nowrap; }
.person-copy span { overflow: hidden; color: #97a19a; font-size: .72rem; text-overflow: ellipsis; white-space: nowrap; }
.person-actions { display: flex; gap: 4px; }
.person-actions button { padding: 6px 8px; border: 0; border-radius: 7px; color: #69786e; background: #f3f5f1; font-size: .7rem; font-weight: 700; }
.person-actions .archive-action { color: #a45239; background: #fbf0ea; }
.empty-state { display: grid; min-height: 160px; place-content: center; justify-items: center; gap: 7px; color: #98a29b; text-align: center; font-size: .76rem; }
.empty-state strong { color: #4c5c52; font-size: .88rem; }
.person-empty-icon { color: #81a68c; font-size: 1.4rem; }
.inline-error, .inline-success { margin: 0; padding: 10px 12px; border-radius: 8px; font-size: .79rem; }
.inline-error { color: #963d32; background: #faeee8; }
.inline-success { color: #2c684a; background: #edf6ef; }
@media (max-width: 760px) { .personnel-layout { grid-template-columns: 1fr; } }
@media (max-width: 560px) { .page-heading { align-items: start; flex-direction: column; } .person-form-card, .people-card { padding: 17px 15px; } .person-actions { gap: 2px; } .person-actions button { padding: 6px; } }
</style>
