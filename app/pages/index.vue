<script setup lang="ts">
import { formatDate, formatRupiah } from '~/utils/format'
import type { TransactionView } from '~/types/transaction'

interface DashboardData {
  balance: string
  period: 'month' | 'all'
  periodIncome: string
  periodExpenses: string
  recentTransactions: TransactionView[]
}

const period = ref<'month' | 'all'>('month')
const loading = ref(true)
const errorMessage = ref('')
const dashboard = ref<DashboardData | null>(null)

async function loadDashboard() {
  loading.value = true
  errorMessage.value = ''
  dashboard.value = null
  try {
    dashboard.value = await $fetch<DashboardData>('/api/dashboard', { query: { period: period.value } })
  } catch {
    errorMessage.value = 'Ringkasan kas belum dapat dimuat.'
  } finally {
    loading.value = false
  }
}

watch(period, loadDashboard)
onMounted(loadDashboard)
</script>

<template>
  <div class="dashboard-page">
    <section class="welcome-row">
      <div>
        <p class="eyebrow">Ruang kas pribadi</p>
        <h1>Ringkasan kas</h1>
        <p class="welcome-copy">Semua catatan kas, tertata dalam satu tempat.</p>
      </div>
      <NuxtLink class="button button-primary" to="/transactions/new"><span aria-hidden="true">＋</span> Catat transaksi</NuxtLink>
    </section>

    <p v-if="errorMessage" class="inline-error" role="alert">{{ errorMessage }}</p>

    <section class="metric-grid" aria-label="Ringkasan saldo">
      <MetricCard label="Saldo kas saat ini" :value="loading ? 'Memuat…' : dashboard ? formatRupiah(dashboard.balance) : 'Tidak tersedia'" tone="green" caption="Saldo bersih dari seluruh transaksi" icon="◈" />
      <MetricCard label="Uang masuk" :value="loading ? 'Memuat…' : dashboard ? formatRupiah(dashboard.periodIncome) : 'Tidak tersedia'" caption="Pada periode terpilih" icon="↓" />
      <MetricCard label="Uang keluar" :value="loading ? 'Memuat…' : dashboard ? formatRupiah(dashboard.periodExpenses) : 'Tidak tersedia'" tone="orange" caption="Pada periode terpilih" icon="↑" />
    </section>

    <section class="activity-panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">Aktivitas terbaru</p>
          <h2>Transaksi kas</h2>
        </div>
        <div class="panel-actions">
          <label class="sr-only" for="period">Periode ringkasan</label>
          <select id="period" v-model="period" class="period-select">
            <option value="month">Bulan ini</option>
            <option value="all">Semua waktu</option>
          </select>
          <NuxtLink class="text-link" to="/transactions">Lihat semua <span aria-hidden="true">→</span></NuxtLink>
        </div>
      </div>
      <TransactionTable v-if="!errorMessage" :rows="dashboard?.recentTransactions || []" :busy="loading" />
      <p v-else class="unavailable-state">Data transaksi belum dapat ditampilkan.</p>
      <div v-if="!loading && dashboard?.recentTransactions.length === 0" class="first-action">
        <span>Mulai dengan transaksi pertama Anda.</span>
        <NuxtLink class="text-link" to="/transactions/new">Catat uang masuk atau keluar →</NuxtLink>
      </div>
    </section>

    <aside class="share-hint">
      <span class="share-hint-icon" aria-hidden="true">↗</span>
      <div><strong>Perlu membagikan laporan kas?</strong><span>Buat tautan baca-saja untuk dibagikan ke siapa saja.</span></div>
      <NuxtLink to="/sharing">Atur tautan <span aria-hidden="true">→</span></NuxtLink>
    </aside>
  </div>
</template>

<style scoped>
.dashboard-page { display: grid; gap: 25px; }
.welcome-row { display: flex; align-items: end; justify-content: space-between; gap: 20px; }
.welcome-row h1 { margin: 5px 0; font-size: clamp(1.8rem, 4vw, 2.45rem); letter-spacing: -.06em; }
.welcome-copy { margin: 0; color: var(--muted); font-size: .9rem; }
.button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 16px; border: 0; border-radius: 10px; font-size: .84rem; font-weight: 700; }
.button-primary { color: #fff; background: var(--green); }
.button-primary:hover { background: var(--green-dark); }
.metric-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 15px; }
.activity-panel { padding: 22px 23px 10px; border: 1px solid var(--line); border-radius: 16px; background: #fff; }
.panel-heading { display: flex; align-items: center; justify-content: space-between; gap: 15px; padding-bottom: 13px; }
.panel-heading .eyebrow { margin-bottom: 5px; }
.panel-heading h2 { margin: 0; font-size: 1.18rem; letter-spacing: -.04em; }
.panel-actions { display: flex; align-items: center; gap: 17px; }
.period-select { height: 35px; padding: 0 10px; border: 1px solid var(--line); border-radius: 8px; color: #66746b; background: #fff; font-size: .77rem; }
.text-link { color: var(--green); font-size: .8rem; font-weight: 700; white-space: nowrap; }
.text-link:hover { color: var(--green-dark); }
.first-action { display: flex; flex-wrap: wrap; justify-content: center; gap: 7px; padding: 0 0 17px; color: #89958d; font-size: .8rem; }
.share-hint { display: flex; align-items: center; gap: 13px; padding: 16px 18px; border: 1px solid #e5ece2; border-radius: 14px; background: #eef4eb; }
.share-hint-icon { display: grid; width: 35px; height: 35px; flex: 0 0 auto; place-items: center; border-radius: 11px; color: var(--green); background: #fff; font-weight: 800; }
.share-hint div { display: grid; flex: 1; gap: 3px; }
.share-hint strong { font-size: .83rem; }
.share-hint div span { color: #7c8980; font-size: .76rem; }
.share-hint > a { color: var(--green-dark); font-size: .8rem; font-weight: 700; white-space: nowrap; }
.inline-error { margin: 0; padding: 12px 14px; border-radius: 10px; color: #963d32; background: #faeee8; font-size: .85rem; }
.unavailable-state { margin: 0; padding: 36px 10px; color: #89958d; text-align: center; font-size: .82rem; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
@media (max-width: 720px) {
  .metric-grid { grid-template-columns: 1fr; gap: 10px; }
  .metric-grid :deep(.metric-card) { padding: 15px 17px; }
  .metric-grid :deep(.metric-card strong) { margin: 9px 0 4px; font-size: 1.4rem; }
  .welcome-row { align-items: start; flex-direction: column; }
  .activity-panel { padding: 18px 15px 8px; }
  .panel-heading { align-items: start; flex-direction: column; }
  .panel-actions { width: 100%; justify-content: space-between; }
}
@media (max-width: 480px) { .share-hint { align-items: start; flex-wrap: wrap; } .share-hint > a { margin-left: 48px; } }
</style>
