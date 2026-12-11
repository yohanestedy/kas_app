<script setup lang="ts">
import type { TransactionView } from '~/types/transaction'

interface PersonnelOption { id: string; name: string }
const rows = ref<TransactionView[]>([])
const people = ref<PersonnelOption[]>([])
const loading = ref(true)
const errorMessage = ref('')
const filters = reactive({ type: '', personnelId: '', from: '', to: '' })

async function loadData() {
  loading.value = true
  errorMessage.value = ''
  try {
    const query = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
    const [transactions, personnel] = await Promise.all([
      $fetch<TransactionView[]>('/api/transactions', { query }),
      $fetch<PersonnelOption[]>('/api/personnel', { query: { includeArchived: 'true' } }),
    ])
    rows.value = transactions
    people.value = personnel
  } catch {
    errorMessage.value = 'Daftar transaksi belum dapat dimuat.'
  } finally {
    loading.value = false
  }
}

function clearFilters() {
  filters.type = ''
  filters.personnelId = ''
  filters.from = ''
  filters.to = ''
  loadData()
}

async function removeTransaction(row: TransactionView) {
  if (!window.confirm('Hapus transaksi ini? Saldo akan dihitung ulang.')) return
  try {
    await $fetch(`/api/transactions/${row.id}`, { method: 'DELETE' })
    await loadData()
  } catch {
    errorMessage.value = 'Transaksi belum dapat dihapus.'
  }
}

onMounted(loadData)
</script>

<template>
  <div class="transactions-page">
    <section class="page-heading">
      <div><p class="eyebrow">Buku kas</p><h1>Semua transaksi</h1><p class="heading-copy">Catatan uang masuk dan keluar dalam satu daftar.</p></div>
      <NuxtLink class="button button-primary" to="/transactions/new"><span aria-hidden="true">＋</span> Transaksi baru</NuxtLink>
    </section>

    <p v-if="errorMessage" class="inline-error" role="alert">{{ errorMessage }}</p>

    <section class="filter-panel">
      <div class="filter-title"><strong>Saring catatan</strong><button type="button" @click="clearFilters">Atur ulang</button></div>
      <div class="filter-grid">
        <label><span>Jenis</span><select v-model="filters.type"><option value="">Semua jenis</option><option value="income">Uang masuk</option><option value="expense">Uang keluar</option></select></label>
        <label><span>Personil</span><select v-model="filters.personnelId"><option value="">Semua personil</option><option v-for="person in people" :key="person.id" :value="person.id">{{ person.name }}</option></select></label>
        <label><span>Dari tanggal</span><input v-model="filters.from" type="date"></label>
        <label><span>Sampai tanggal</span><input v-model="filters.to" type="date"></label>
      </div>
      <button class="button button-filter" type="button" @click="loadData">Terapkan filter</button>
    </section>

    <section class="list-panel">
      <div class="list-heading"><div><p class="eyebrow">Riwayat</p><h2>{{ rows.length }} transaksi</h2></div><NuxtLink class="text-link" to="/personnel">Kelola personil →</NuxtLink></div>
      <TransactionTable :rows="rows" :busy="loading" show-actions @edit="row => navigateTo(`/transactions/${row.id}`)" @remove="removeTransaction" />
    </section>
  </div>
</template>

<style scoped>
.transactions-page { display: grid; gap: 22px; }
.page-heading { display: flex; align-items: end; justify-content: space-between; gap: 18px; }
.page-heading h1 { margin: 5px 0; font-size: clamp(1.8rem, 4vw, 2.4rem); letter-spacing: -.06em; }
.heading-copy { margin: 0; color: var(--muted); font-size: .88rem; }
.button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 42px; padding: 0 14px; border: 0; border-radius: 9px; font-size: .8rem; font-weight: 700; }
.button-primary { color: #fff; background: var(--green); }
.filter-panel, .list-panel { padding: 20px 22px; border: 1px solid var(--line); border-radius: 15px; background: #fff; }
.filter-title, .list-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.filter-title strong { font-size: .86rem; }
.filter-title button { padding: 5px 7px; border: 0; color: #728078; background: transparent; font-size: .75rem; }
.filter-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.filter-grid label { display: grid; gap: 6px; color: #748078; font-size: .73rem; font-weight: 700; }
.filter-grid input, .filter-grid select { width: 100%; height: 40px; min-width: 0; padding: 0 9px; border: 1px solid var(--line); border-radius: 8px; color: #405047; background: #fff; font-size: .76rem; }
.button-filter { margin-top: 14px; color: var(--green-dark); background: var(--green-soft); }
.list-heading { margin-bottom: 3px; }
.list-heading .eyebrow { margin-bottom: 4px; }
.list-heading h2 { margin: 0; font-size: 1.1rem; }
.text-link { color: var(--green); font-size: .78rem; font-weight: 700; }
.limit-note { margin: 12px 0 0; color: #8a958e; font-size: .75rem; }
.inline-error { margin: 0; padding: 11px 13px; border-radius: 9px; color: #963d32; background: #faeee8; font-size: .82rem; }
@media (max-width: 760px) { .filter-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 560px) {
  .page-heading { align-items: start; flex-direction: column; }
  .filter-panel, .list-panel { padding: 17px 15px; }
  .filter-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
  .list-heading { align-items: start; flex-direction: column; }
}
</style>
