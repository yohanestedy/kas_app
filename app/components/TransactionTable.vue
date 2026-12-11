<script setup lang="ts">
import { formatDate, formatRupiah } from '~/utils/format'
import type { TransactionView } from '~/types/transaction'

defineProps<{ rows: TransactionView[]; busy?: boolean; showActions?: boolean }>()
const emit = defineEmits<{ edit: [row: TransactionView]; remove: [row: TransactionView] }>()
const receiptDialog = ref<HTMLDialogElement | null>(null)
const previewReceiptId = ref<number | null>(null)

async function previewReceipt(id: number) {
  previewReceiptId.value = id
  await nextTick()
  if (receiptDialog.value && !receiptDialog.value.open) receiptDialog.value.showModal()
}

function closeReceiptPreview() {
  if (receiptDialog.value?.open) receiptDialog.value.close()
}

function closeOnBackdrop(event: MouseEvent) {
  if (event.target === receiptDialog.value) closeReceiptPreview()
}
</script>

<template>
  <div v-if="busy" class="empty-state">Memuat transaksi…</div>
  <div v-else-if="!rows.length" class="empty-state">
    <span class="empty-icon" aria-hidden="true">⌁</span>
    <strong>Belum ada transaksi</strong>
    <span>Catatan kas Anda akan muncul di sini.</span>
  </div>
  <div v-else class="transaction-list">
    <article v-for="row in rows" :key="row.id" class="transaction-row">
      <span class="transaction-symbol" :class="row.type" aria-hidden="true">{{ row.type === 'income' ? '↓' : '↑' }}</span>
      <div class="transaction-copy">
        <strong>{{ row.personnelName || (row.type === 'income' ? 'Pemasukan kas' : 'Pengeluaran kas') }}</strong>
        <span v-if="row.description">{{ row.description }}</span>
        <span v-else-if="!row.category">{{ row.type === 'income' ? 'Uang masuk' : 'Uang keluar' }}</span>
        <span v-if="row.category" class="transaction-category">{{ row.category }}</span>
        <button v-if="row.hasReceipt" type="button" class="receipt-link" :aria-label="`Lihat foto struk transaksi ${row.id}`" @click="previewReceipt(row.id)">Lihat foto struk</button>
      </div>
      <time class="transaction-date">{{ formatDate(row.transactionDate) }}</time>
      <strong class="transaction-amount" :class="row.type">{{ row.type === 'income' ? '+' : '−' }}{{ formatRupiah(row.amount) }}</strong>
      <div v-if="showActions" class="row-actions">
        <button type="button" :aria-label="`Ubah transaksi ${row.id}`" @click="emit('edit', row)">Ubah</button>
        <button type="button" class="delete-action" :aria-label="`Hapus transaksi ${row.id}`" @click="emit('remove', row)">Hapus</button>
      </div>
    </article>
  </div>
  <Teleport to="body">
    <dialog ref="receiptDialog" class="receipt-dialog" aria-labelledby="receipt-dialog-title" @click="closeOnBackdrop" @close="previewReceiptId = null">
      <div class="receipt-dialog-content">
        <header class="receipt-dialog-header">
          <h2 id="receipt-dialog-title">Foto struk</h2>
          <button type="button" class="receipt-dialog-close" aria-label="Tutup pratinjau foto struk" @click="closeReceiptPreview">×</button>
        </header>
        <img v-if="previewReceiptId" class="receipt-dialog-image" :src="`/api/transactions/${previewReceiptId}/receipt`" alt="Pratinjau foto struk transaksi">
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.transaction-list { display: grid; }
.transaction-row { display: grid; grid-template-columns: 38px minmax(130px, 1fr) 100px auto auto; align-items: center; gap: 14px; min-height: 73px; padding: 12px 0; border-bottom: 1px solid #edf0eb; }
.transaction-row:last-child { border-bottom: 0; }
.transaction-symbol { display: grid; width: 36px; height: 36px; place-items: center; border-radius: 12px; font-size: 1.2rem; font-weight: 700; }
.transaction-symbol.income { color: var(--green); background: var(--green-soft); }
.transaction-symbol.expense { color: var(--orange); background: var(--orange-soft); }
.transaction-copy { display: grid; min-width: 0; gap: 4px; }
.transaction-copy strong { overflow: hidden; color: #283a32; font-size: .86rem; text-overflow: ellipsis; white-space: nowrap; }
.transaction-copy span { overflow: hidden; color: #96a098; font-size: .75rem; text-overflow: ellipsis; white-space: nowrap; }
.transaction-copy .transaction-category { width: max-content; max-width: 100%; padding: 2px 6px; border-radius: 5px; color: #687a6e; background: #f1f5ef; font-size: .66rem; }
.receipt-link { width: max-content; padding: 0; border: 0; color: var(--green); background: transparent; font-size: .71rem; font-weight: 700; text-decoration: underline; text-underline-offset: 2px; }
.receipt-dialog { width: min(92vw, 760px); max-width: 760px; max-height: 92vh; padding: 0; overflow: auto; border: 1px solid #e2e8e1; border-radius: 15px; color: var(--ink); background: #fff; box-shadow: 0 24px 80px rgb(20 36 26 / 24%); }
.receipt-dialog::backdrop { background: rgb(17 27 20 / 64%); backdrop-filter: blur(3px); }
.receipt-dialog-content { display: grid; gap: 14px; padding: 17px; }
.receipt-dialog-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.receipt-dialog-header h2 { margin: 0; font-size: 1rem; }
.receipt-dialog-close { display: grid; width: 36px; height: 36px; place-items: center; border: 0; border-radius: 9px; color: #526158; background: #f1f4ef; font-size: 1.5rem; line-height: 1; }
.receipt-dialog-image { display: block; max-width: 100%; max-height: 76vh; justify-self: center; border-radius: 8px; object-fit: contain; }
.transaction-date { color: #8a968f; font-size: .76rem; }
.transaction-amount { text-align: right; font-size: .84rem; white-space: nowrap; }
.transaction-amount.income { color: var(--green); }
.transaction-amount.expense { color: var(--orange); }
.row-actions { display: flex; gap: 5px; }
.row-actions button { padding: 6px 8px; border: 0; border-radius: 7px; color: #728078; background: #f4f6f2; font-size: .72rem; font-weight: 700; }
.row-actions .delete-action:hover { color: #a63e32; background: #faeee8; }
.empty-state { display: grid; min-height: 176px; place-content: center; justify-items: center; gap: 8px; color: #97a19a; text-align: center; font-size: .82rem; }
.empty-state strong { color: #4f5e55; font-size: .94rem; }
.empty-icon { color: #8eb39a; font-size: 1.7rem; }
@media (max-width: 700px) {
  .transaction-row { grid-template-columns: 36px minmax(0, 1fr) auto; gap: 10px; }
  .transaction-date { grid-column: 2; grid-row: 2; }
  .transaction-amount { grid-column: 3; grid-row: 1 / span 2; }
  .row-actions { grid-column: 2 / -1; justify-content: flex-end; }
}
</style>
