import { eq } from 'drizzle-orm'
import { db } from '../../database'
import { personnel, transactions } from '../../database/schema'
import { requireTreasurer } from '../../utils/auth'
import { serializeTransaction } from '../../utils/money'
import { saveReceipt } from '../../utils/receipt'
import { handleReceiptAfterTransactionFailure } from '../../utils/receipt-cleanup'
import { readTransactionRequest } from '../../utils/transaction-request'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const request = await readTransactionRequest(event)
  const stored = request.receipt ? await saveReceipt(request.receipt) : null
  let inserted: { id: number }
  try {
    ;[inserted] = await db.transaction(async (tx) => {
      if (request.input.personnelId) {
        const [person] = await tx.select({ archivedAt: personnel.archivedAt }).from(personnel)
          .where(eq(personnel.id, request.input.personnelId)).for('update').limit(1)
        if (!person) throw createError({ status: 400, statusMessage: 'Personil tidak ditemukan.' })
        if (person.archivedAt) throw createError({ status: 400, statusMessage: 'Pilih personil yang masih aktif.' })
      }
      return tx.insert(transactions).values({
        ...request.input,
        receiptKey: stored?.key ?? null,
        receiptMime: stored?.mime ?? null,
      }).$returningId()
    })
  } catch (error) {
    if (stored) await handleReceiptAfterTransactionFailure(stored.key, error)
    throw error
  }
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
    .where(eq(transactions.id, inserted.id)).limit(1)
  const { receiptKey, ...serialized } = serializeTransaction(row)
  return { ...serialized, hasReceipt: Boolean(receiptKey) }
})
