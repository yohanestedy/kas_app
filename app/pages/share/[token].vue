<script setup lang="ts">
import type { TransactionView } from '~/types/transaction'
import { formatDate, formatRupiah } from '~/utils/format'

interface SharedLedger {
  balance: string
  income: string
  expenses: string
  transactions: TransactionView[]
}

definePageMeta({ layout: false })
const route = useRoute()
const token = String(route.params.token)
const { data, error, pending } = await useFetch<SharedLedger>(`/api/public/${encodeURIComponent(token)}`, {
  key: `public-ledger-${token}`,
  default: () => ({ balance: '0', income: '0', expenses: '0', transactions: [] }),
})
</script>

<template>
  <main class="public-page">
    <div class="public-shell">
      <header class="public-header">
        <NuxtLink class="brand" to="/login"><span class="brand-mark">K</span><span>kas<span class="brand-light">bersama</span></span></NuxtLink>
        <span class="read-only"><span aria-hidden="true">◉</span> Laporan baca-saja</span>
      </header>

      <section v-if="pending" class="message-card">Memuat laporan kas…</section>
      <section v-else-if="error" class="message-card unavailable">
        <span class="message-symbol" aria-hidden="true">⌁</span>
        <h1>Tautan tidak tersedia</h1>
        <p>Tautan laporan ini sudah tidak aktif atau alamatnya tidak tepat.</p>
      </section>
      <template v-else>
        <section class="report-heading">
          <div><p class="eyebrow">Laporan kas</p><h1>Kas bersama</h1><p>Rincian kas terkini yang dibagikan bendahara.</p></div>
          <span class="updated-tag"><span aria-hidden="true">●</span> Data terkini</span>
        </section>

        <section class="balance-card">
          <span>Saldo kas saat ini</span>
          <strong>{{ formatRupiah(data?.balance || '0') }}</strong>
          <div class="balance-mark" aria-hidden="true">◈</div>
        </section>

        <section class="summary-grid">
          <article><span class="summary-icon income">↓</span><div><small>Total uang masuk</small><strong>{{ formatRupiah(data?.income || '0') }}</strong></div></article>
          <article><span class="summary-icon expense">↑</span><div><small>Total uang keluar</small><strong>{{ formatRupiah(data?.expenses || '0') }}</strong></div></article>
        </section>

        <section class="report-list">
          <div class="list-heading"><div><p class="eyebrow">Buku kas</p><h2>Rincian transaksi</h2></div><span>{{ data?.transactions.length || 0 }} catatan</span></div>
          <div v-if="!data?.transactions.length" class="empty-state">Belum ada transaksi pada kas ini.</div>
          <article v-for="row in data?.transactions" :key="row.id" class="public-transaction">
            <span class="transaction-symbol" :class="row.type" aria-hidden="true">{{ row.type === 'income' ? '↓' : '↑' }}</span>
            <div class="transaction-copy">
              <strong>{{ row.personnelName || (row.type === 'income' ? 'Pemasukan kas' : 'Pengeluaran kas') }}</strong>
              <span v-if="row.description">{{ row.description }}</span>
              <span v-else-if="!row.category">{{ row.type === 'income' ? 'Uang masuk' : 'Uang keluar' }}</span>
              <span v-if="row.category" class="transaction-category">{{ row.category }}</span>
            </div>
            <time>{{ formatDate(row.transactionDate) }}</time>
            <strong class="amount" :class="row.type">{{ row.type === 'income' ? '+' : '−' }}{{ formatRupiah(row.amount) }}</strong>
          </article>
        </section>

        <footer class="public-footer">Laporan ini hanya untuk dilihat. Hubungi bendahara untuk pertanyaan tentang catatan kas.</footer>
      </template>
    </div>
  </main>
</template>

<style scoped>
.public-page { min-height: 100vh; padding: 26px 18px 42px; background: #f4f5ef; }
.public-shell { width: min(100%, 850px); margin: 0 auto; }
.public-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 36px; }
.brand { display: inline-flex; align-items: center; gap: 9px; font-family: Manrope, sans-serif; font-size: .98rem; font-weight: 800; letter-spacing: -.05em; }
.brand-mark { display: grid; width: 31px; height: 31px; place-items: center; border-radius: 10px; color: #fff; background: var(--green); }
.brand-light { color: #7b887f; font-weight: 500; }
.read-only { display: inline-flex; align-items: center; gap: 7px; padding: 7px 10px; border: 1px solid #e0e9df; border-radius: 99px; color: #688071; background: #fff; font-size: .71rem; font-weight: 700; }
.read-only span { color: var(--green); font-size: .57rem; }
.report-heading { display: flex; align-items: end; justify-content: space-between; gap: 12px; margin-bottom: 19px; }
.report-heading .eyebrow { margin-bottom: 5px; }
.report-heading h1 { margin: 0 0 5px; font-size: clamp(1.8rem, 5vw, 2.3rem); letter-spacing: -.06em; }
.report-heading p:last-child { margin: 0; color: #829087; font-size: .84rem; }
.updated-tag { margin-bottom: 4px; color: #76877b; font-size: .73rem; white-space: nowrap; }
.updated-tag span { color: #62a378; font-size: .6rem; }
.balance-card { position: relative; overflow: hidden; padding: 24px 26px; border-radius: 17px; color: #fff; background: linear-gradient(125deg, #2f7255, #448465); box-shadow: 0 16px 35px rgb(43 105 77 / 19%); }
.balance-card > span { display: block; margin-bottom: 8px; color: rgb(255 255 255 / 78%); font-size: .8rem; }
.balance-card strong { position: relative; z-index: 1; font-family: Manrope, sans-serif; font-size: clamp(1.75rem, 6vw, 2.5rem); letter-spacing: -.055em; }
.balance-mark { position: absolute; top: -28px; right: 20px; color: rgb(255 255 255 / 12%); font-size: 9rem; }
.summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 13px; margin: 14px 0 22px; }
.summary-grid article { display: flex; align-items: center; gap: 12px; padding: 16px; border: 1px solid var(--line); border-radius: 13px; background: #fff; }
.summary-grid article div { display: grid; min-width: 0; gap: 5px; }
.summary-grid small { color: #829087; font-size: .72rem; }
.summary-grid strong { overflow-wrap: anywhere; font-size: 1rem; }
.summary-icon { display: grid; width: 35px; height: 35px; flex: 0 0 auto; place-items: center; border-radius: 11px; font-size: 1.13rem; font-weight: 700; }
.summary-icon.income { color: var(--green); background: var(--green-soft); }
.summary-icon.expense { color: var(--orange); background: var(--orange-soft); }
.report-list { padding: 19px 21px 7px; border: 1px solid var(--line); border-radius: 15px; background: #fff; }
.list-heading { display: flex; align-items: end; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
.list-heading .eyebrow { margin-bottom: 4px; }
.list-heading h2 { margin: 0; font-size: 1.1rem; letter-spacing: -.04em; }
.list-heading > span { color: #8a968e; font-size: .74rem; }
.public-transaction { display: grid; grid-template-columns: 36px minmax(120px, 1fr) 92px auto; align-items: center; gap: 13px; min-height: 70px; padding: 11px 0; border-bottom: 1px solid #edf0eb; }
.public-transaction:last-child { border-bottom: 0; }
.transaction-symbol { display: grid; width: 35px; height: 35px; place-items: center; border-radius: 11px; font-size: 1.1rem; font-weight: 700; }
.transaction-symbol.income { color: var(--green); background: var(--green-soft); }
.transaction-symbol.expense { color: var(--orange); background: var(--orange-soft); }
.transaction-copy { display: grid; min-width: 0; gap: 4px; }
.transaction-copy strong { overflow: hidden; font-size: .83rem; text-overflow: ellipsis; white-space: nowrap; }
.transaction-copy span, .public-transaction time { color: #89958d; font-size: .74rem; }
.transaction-copy .transaction-category { width: max-content; max-width: 100%; padding: 2px 6px; border-radius: 5px; color: #687a6e; background: #f1f5ef; font-size: .66rem; }
.amount { text-align: right; font-size: .81rem; white-space: nowrap; }
.amount.income { color: var(--green); }
.amount.expense { color: var(--orange); }
.empty-state, .message-card { display: grid; min-height: 160px; place-content: center; justify-items: center; color: #88958c; text-align: center; font-size: .83rem; }
.message-card { width: min(100%, 540px); margin: 50px auto; padding: 24px; border: 1px solid var(--line); border-radius: 15px; background: #fff; }
.unavailable h1 { margin: 8px 0 5px; color: var(--ink); font-size: 1.35rem; }
.unavailable p { margin: 0; }
.message-symbol { color: #81a68c; font-size: 1.7rem; }
.public-footer { padding: 17px 0; color: #94a097; text-align: center; font-size: .72rem; }
@media (max-width: 600px) {
  .public-header { margin-bottom: 28px; }
  .report-heading { align-items: start; flex-direction: column; }
  .summary-grid { grid-template-columns: 1fr; gap: 9px; }
  .report-list { padding: 17px 14px 5px; }
  .public-transaction { grid-template-columns: 35px minmax(0, 1fr) auto; gap: 10px; }
  .public-transaction time { grid-column: 2; grid-row: 2; }
  .amount { grid-column: 3; grid-row: 1 / span 2; }
}
</style>
