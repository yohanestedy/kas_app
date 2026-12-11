<script setup lang="ts">
import { localToday } from '~/utils/format'
import type { TransactionDraft, TransactionView } from '~/types/transaction'

interface PersonnelOption { id: string; name: string }
const props = defineProps<{ people: PersonnelOption[]; initial?: TransactionView | null; busy?: boolean }>()
const emit = defineEmits<{ submit: [draft: TransactionDraft] }>()
const type = ref<'income' | 'expense'>('income')
const amount = ref('')
const transactionDate = ref(localToday())
const personnelId = ref('')
const description = ref('')
const category = ref('')
const amountError = ref('')
const receiptFile = ref<File | null>(null)
const receiptError = ref('')
const removeReceipt = ref(false)
const localReceiptUrl = ref<string | null>(null)
const receiptInput = ref<HTMLInputElement | null>(null)
const receiptPreviewUrl = computed(() => {
  if (removeReceipt.value) return null
  if (localReceiptUrl.value) return localReceiptUrl.value
  return props.initial?.hasReceipt ? `/api/transactions/${props.initial.id}/receipt` : null
})
const archivedInitialPerson = computed(() => {
  const initial = props.initial
  return initial?.personnelId && initial.personnelName && !props.people.some(person => person.id === initial.personnelId)
    ? { id: initial.personnelId, name: initial.personnelName }
    : null
})

watch(() => props.initial, (initial) => {
  if (!initial) return
  type.value = initial.type
  amount.value = initial.amount
  transactionDate.value = initial.transactionDate.slice(0, 10)
  personnelId.value = initial.personnelId || ''
  description.value = initial.description || ''
  category.value = initial.category || ''
  receiptFile.value = null
  removeReceipt.value = false
}, { immediate: true })

function changeReceipt(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] || null
  receiptError.value = ''
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    receiptError.value = 'Pilih foto berformat JPEG, PNG, atau WebP.'
    input.value = ''
    discardPendingReceipt()
    return
  }
  if (file.size > 15 * 1024 * 1024) {
    receiptError.value = 'Ukuran foto struk maksimal 15 MB.'
    input.value = ''
    discardPendingReceipt()
    return
  }
  if (localReceiptUrl.value) URL.revokeObjectURL(localReceiptUrl.value)
  receiptFile.value = file
  localReceiptUrl.value = URL.createObjectURL(file)
  removeReceipt.value = false
}

function discardPendingReceipt() {
  receiptFile.value = null
  if (localReceiptUrl.value) URL.revokeObjectURL(localReceiptUrl.value)
  localReceiptUrl.value = null
  removeReceipt.value = false
}

function clearReceipt(input: HTMLInputElement | null) {
  receiptFile.value = null
  if (localReceiptUrl.value) URL.revokeObjectURL(localReceiptUrl.value)
  localReceiptUrl.value = null
  if (input) input.value = ''
  removeReceipt.value = Boolean(props.initial?.hasReceipt)
  receiptError.value = ''
}

onUnmounted(() => {
  if (localReceiptUrl.value) URL.revokeObjectURL(localReceiptUrl.value)
})

function submit() {
  const amountText = amount.value.trim()
  if (!/^\d{1,18}$/.test(amountText) || BigInt(amountText) <= 0n) {
    amountError.value = 'Masukkan nominal positif sebagai angka Rupiah tanpa titik atau koma.'
    return
  }
  amountError.value = ''
  emit('submit', {
    type: type.value,
    amount: amountText,
    transactionDate: transactionDate.value,
    personnelId: personnelId.value || null,
    description: description.value.trim(),
    category: category.value.trim(),
    receipt: receiptFile.value,
    removeReceipt: removeReceipt.value,
  })
}
</script>

<template>
  <form class="transaction-form" @submit.prevent="submit">
    <div class="field-block">
      <span class="field-label">Jenis transaksi</span>
      <div class="type-switch" role="group" aria-label="Jenis transaksi">
        <button type="button" :class="{ selected: type === 'income' }" @click="type = 'income'">
          <span aria-hidden="true">↓</span> Uang masuk
        </button>
        <button type="button" :class="{ selected: type === 'expense' }" @click="type = 'expense'">
          <span aria-hidden="true">↑</span> Uang keluar
        </button>
      </div>
    </div>

    <div class="field-grid">
      <div class="field-block">
        <label class="field-label" for="amount">Nominal (Rupiah, angka saja)</label>
        <div class="amount-field"><span>Rp</span><input id="amount" v-model="amount" inputmode="numeric" autocomplete="off" placeholder="0" required :aria-invalid="Boolean(amountError)" @input="amountError = ''"></div>
        <span v-if="amountError" class="field-error" role="alert">{{ amountError }}</span>
      </div>
      <div class="field-block">
        <label class="field-label" for="transaction-date">Tanggal</label>
        <input id="transaction-date" v-model="transactionDate" type="date" required>
      </div>
    </div>

    <div class="field-grid">
      <div class="field-block">
        <label class="field-label" for="personnel">{{ type === 'income' ? 'Penyetor' : 'Penerima' }} <span class="optional">· opsional</span></label>
        <select id="personnel" v-model="personnelId">
          <option value="">Tidak terkait dengan personil</option>
          <option v-if="archivedInitialPerson" :value="archivedInitialPerson.id" disabled>{{ archivedInitialPerson.name }} (diarsipkan)</option>
          <option v-for="person in people" :key="person.id" :value="person.id">{{ person.name }}</option>
        </select>
        <span v-if="!people.length" class="field-help">Tambahkan nama di menu Personil.</span>
      </div>
      <div class="field-block">
        <label class="field-label" for="category">Kategori <span class="optional">· opsional</span></label>
        <input id="category" v-model="category" maxlength="100" placeholder="Contoh: iuran, konsumsi">
      </div>
    </div>

    <div class="field-block">
      <label class="field-label" for="description">Keterangan <span class="optional">· opsional</span></label>
      <textarea id="description" v-model="description" maxlength="500" rows="3" placeholder="Tambahkan detail bila diperlukan…" />
    </div>

    <div class="field-block">
      <label class="field-label" for="receipt">Foto struk <span class="optional">· opsional</span></label>
      <span class="field-help">JPEG, PNG, atau WebP · maksimal 15 MB. Foto hanya bisa dilihat bendahara.</span>
      <input id="receipt" ref="receiptInput" type="file" accept="image/jpeg,image/png,image/webp" @change="changeReceipt">
      <span v-if="receiptError" class="field-error" role="alert">{{ receiptError }} <button type="button" class="dismiss-receipt-error" @click="receiptError = ''">Tutup pesan</button></span>
      <div v-if="receiptPreviewUrl" class="receipt-preview">
        <img :src="receiptPreviewUrl" alt="Pratinjau foto struk">
        <div>
          <span>{{ receiptFile ? 'Foto baru dipilih' : 'Struk saat ini' }}</span>
          <button type="button" class="receipt-remove" @click="clearReceipt(receiptInput)">Hapus foto</button>
        </div>
      </div>
    </div>

    <div class="form-actions">
      <NuxtLink class="button button-quiet" to="/transactions">Batal</NuxtLink>
      <button class="button button-primary" type="submit" :disabled="busy || !amount || Boolean(receiptError)">
        {{ busy ? 'Menyimpan…' : 'Simpan transaksi' }}
        <span aria-hidden="true">→</span>
      </button>
    </div>
  </form>
</template>

<style scoped>
.transaction-form { display: grid; gap: 21px; }
.field-block { display: grid; gap: 8px; min-width: 0; }
.field-label { color: #394a40; font-size: .82rem; font-weight: 700; }
.optional { color: #9aa49d; font-size: .73rem; font-weight: 500; }
.field-block input, .field-block select, .field-block textarea { width: 100%; min-height: 45px; padding: 10px 12px; border: 1px solid #e0e6df; border-radius: 9px; color: #263a30; background: #fff; }
.field-block textarea { min-height: 90px; resize: vertical; }
.field-block input:focus, .field-block select:focus, .field-block textarea:focus { border-color: #82a991; outline: 3px solid rgb(54 121 94 / 10%); }
.type-switch { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.type-switch button { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 45px; border: 1px solid #e2e8e1; border-radius: 10px; color: #79867e; background: #fff; font-size: .83rem; font-weight: 700; }
.type-switch button:first-child span { color: var(--green); }
.type-switch button:last-child span { color: var(--orange); }
.type-switch button.selected:first-child { border-color: #b8d5bf; color: var(--green-dark); background: #eff7f0; }
.type-switch button.selected:last-child { border-color: #efc7b5; color: #9b492b; background: #fbf1ec; }
.amount-field { position: relative; }
.amount-field > span { position: absolute; top: 50%; left: 13px; color: #7e8a82; font-weight: 700; transform: translateY(-50%); }
.amount-field input { padding-left: 42px; font-size: 1.05rem; font-weight: 700; }
.field-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.field-help { color: #95a098; font-size: .72rem; }
.field-error { color: #a63e32; font-size: .75rem; }
.dismiss-receipt-error { margin-left: 5px; padding: 0; border: 0; color: #8c3028; background: transparent; font-weight: 700; text-decoration: underline; }
.receipt-preview { display: flex; align-items: center; gap: 12px; padding: 10px; border: 1px solid #e7ece5; border-radius: 10px; background: #fafbf9; }
.receipt-preview img { width: 76px; height: 76px; border-radius: 7px; object-fit: cover; background: #eef1ec; }
.receipt-preview > div { display: grid; justify-items: start; gap: 8px; color: #748078; font-size: .76rem; }
.receipt-remove { padding: 5px 8px; border: 0; border-radius: 6px; color: #a63e32; background: #faeee8; font-size: .72rem; font-weight: 700; }
.form-actions { display: flex; justify-content: flex-end; gap: 9px; padding-top: 6px; }
.button { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 43px; padding: 0 15px; border: 0; border-radius: 9px; font-size: .81rem; font-weight: 700; }
.button-primary { color: #fff; background: var(--green); }
.button-primary:hover { background: var(--green-dark); }
.button-primary:disabled { cursor: wait; opacity: .65; }
.button-quiet { color: #6f7c73; background: #f0f3ee; }
@media (max-width: 560px) { .field-grid { grid-template-columns: 1fr; } }
</style>
