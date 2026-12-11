import { eq } from 'drizzle-orm'
import { db } from '../database'
import { transactions } from '../database/schema'
import { deleteReceipt } from './receipt'

export async function handleReceiptAfterTransactionFailure(key: string, error: unknown) {
  const statusCode = (error as { statusCode?: number; status?: number })?.statusCode
    ?? (error as { status?: number })?.status
  if (statusCode && statusCode >= 400 && statusCode < 500) {
    await deleteReceipt(key).catch((cleanupError) => console.error('Gagal membersihkan foto struk yang tidak tersimpan:', cleanupError))
    return
  }

  try {
    const [reference] = await db.select({ id: transactions.id }).from(transactions)
      .where(eq(transactions.receiptKey, key)).limit(1)
    if (reference) return
  } catch (error) {
    console.error('Tidak dapat memastikan status foto struk; file dipertahankan:', error)
    return
  }
  console.error('Hasil transaksi tidak pasti; foto struk dipertahankan untuk mencegah lampiran hilang.')
}
