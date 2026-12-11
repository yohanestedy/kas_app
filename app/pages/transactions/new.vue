<script setup lang="ts">
import type { TransactionDraft } from '~/types/transaction'

interface PersonnelOption { id: string; name: string }
const people = ref<PersonnelOption[]>([])
const saving = ref(false)
const errorMessage = ref('')

onMounted(async () => {
  try { people.value = await $fetch<PersonnelOption[]>('/api/personnel') }
  catch { errorMessage.value = 'Daftar personil belum dapat dimuat.' }
})

async function save(draft: TransactionDraft) {
  saving.value = true
  errorMessage.value = ''
  try {
    const body = new FormData()
    body.set('type', draft.type)
    body.set('amount', draft.amount)
    body.set('transactionDate', draft.transactionDate)
    body.set('personnelId', draft.personnelId || '')
    body.set('description', draft.description)
    body.set('category', draft.category)
    body.set('removeReceipt', draft.removeReceipt ? '1' : '0')
    if (draft.receipt) body.set('receipt', draft.receipt)
    await $fetch('/api/transactions', { method: 'POST', body })
    await navigateTo('/transactions')
  } catch (error: any) {
    errorMessage.value = error?.data?.statusMessage || 'Transaksi belum dapat disimpan.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="form-page">
    <NuxtLink class="back-link" to="/transactions">← Kembali ke transaksi</NuxtLink>
    <section class="form-card">
      <div class="form-heading"><p class="eyebrow">Catatan baru</p><h1>Catat transaksi</h1><p>Masukkan uang masuk atau uang keluar dari kas.</p></div>
      <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
      <TransactionForm :people="people" :busy="saving" @submit="save" />
    </section>
  </div>
</template>

<style scoped>
.form-page { width: min(100%, 720px); margin: 0 auto; }
.back-link { display: inline-block; margin-bottom: 17px; color: #6c7a71; font-size: .8rem; font-weight: 700; }
.form-card { padding: 27px; border: 1px solid var(--line); border-radius: 16px; background: #fff; }
.form-heading { margin-bottom: 23px; }
.form-heading .eyebrow { margin-bottom: 5px; }
.form-heading h1 { margin: 0 0 5px; font-size: 1.75rem; letter-spacing: -.05em; }
.form-heading p:last-child { margin: 0; color: var(--muted); font-size: .83rem; }
.form-error { margin: 0 0 17px; padding: 11px 13px; border-radius: 9px; color: #963d32; background: #faeee8; font-size: .82rem; }
@media (max-width: 560px) { .form-card { padding: 21px 16px; } }
</style>
