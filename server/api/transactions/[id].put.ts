import { eq } from 'drizzle-orm'
import { db } from '../../database'
import { personnel, transactions } from '../../database/schema'
import { requireTreasurer } from '../../utils/auth'
import { serializeTransaction } from '../../utils/money'
import { deleteReceipt, saveReceipt } from '../../utils/receipt'
import { handleReceiptAfterTransactionFailure } from '../../utils/receipt-cleanup'
import { readTransactionRequest } from '../../utils/transaction-request'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isSafeInteger(id) || id < 1) throw createError({ status: 400, statusMessage: 'Transaksi tidak valid.' })
  const request = await readTransactionRequest(event)
  const stored = request.receipt ? await saveReceipt(request.receipt) : null
  let oldReceiptKey: string | null = null
  try {
    await db.transaction(async (tx) => {
      const [existing] = await tx.select({
        id: transactions.id,
        personnelId: transactions.personnelId,
        receiptKey: transactions.receiptKey,
        receiptMime: transactions.receiptMime,
      }).from(transactions).where(eq(transactions.id, id)).for('update').limit(1)
      if (!existing) throw createError({ status: 404, statusMessage: 'Transaksi tidak ditemukan.' })
      oldReceiptKey = existing.receiptKey
      if (request.input.personnelId && request.input.personnelId !== existing.personnelId) {
        const [person] = await tx.select({ archivedAt: personnel.archivedAt }).from(personnel)
          .where(eq(personnel.id, request.input.personnelId)).for('update').limit(1)
        if (!person) throw createError({ status: 400, statusMessage: 'Personil tidak ditemukan.' })
        if (person.archivedAt) throw createError({ status: 400, statusMessage: 'Pilih personil yang masih aktif.' })
      }
      await tx.update(transactions).set({
        ...request.input,
        receiptKey: stored ? stored.key : request.removeReceipt ? null : existing.receiptKey,
        receiptMime: stored ? stored.mime : request.removeReceipt ? null : existing.receiptMime,
      }).where(eq(transactions.id, id))
    })
  } catch (error) {
    if (stored) await handleReceiptAfterTransactionFailure(stored.key, error)
    throw error
  }
  if (oldReceiptKey && (stored || request.removeReceipt)) await deleteReceipt(oldReceiptKey).catch((error) => console.error('Gagal menghapus foto struk lama:', error))
  const [row] = await db.select({
    id: transactions.id,
    type: transactions.type,
    amount: transactions.amount,
    transactionDate: transactions.transactionDate,
    personnelId: transactions.personnelId,
    personnelName: personnel.name,
    description: transactions.description,
    category: transactions.category,
    receiptKey: transactions.receiptKey,
  }).from(transactions)
    .leftJoin(personnel, eq(transactions.personnelId, personnel.id))
    .where(eq(transactions.id, id)).limit(1)
  const { receiptKey, ...serialized } = serializeTransaction(row)
  return { ...serialized, hasReceipt: Boolean(receiptKey) }
})
