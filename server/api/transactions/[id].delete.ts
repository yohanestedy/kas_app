import { eq } from 'drizzle-orm'
import { db } from '../../database'
import { transactions } from '../../database/schema'
import { requireTreasurer } from '../../utils/auth'
import { deleteReceipt } from '../../utils/receipt'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isSafeInteger(id) || id < 1) throw createError({ status: 400, statusMessage: 'Transaksi tidak valid.' })
  let receiptKey: string | null = null
  await db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: transactions.id, receiptKey: transactions.receiptKey }).from(transactions)
      .where(eq(transactions.id, id)).for('update').limit(1)
    if (!existing) throw createError({ status: 404, statusMessage: 'Transaksi tidak ditemukan.' })
    receiptKey = existing.receiptKey
    await tx.delete(transactions).where(eq(transactions.id, id))
  })
  if (receiptKey) await deleteReceipt(receiptKey).catch((error) => console.error('Gagal menghapus foto struk transaksi:', error))
  return { success: true }
})
