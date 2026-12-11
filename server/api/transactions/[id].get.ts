import { eq } from 'drizzle-orm'
import { db } from '../../database'
import { personnel, transactions } from '../../database/schema'
import { requireTreasurer } from '../../utils/auth'
import { serializeTransaction } from '../../utils/money'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isSafeInteger(id) || id < 1) throw createError({ status: 400, statusMessage: 'Transaksi tidak valid.' })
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
  if (!row) throw createError({ status: 404, statusMessage: 'Transaksi tidak ditemukan.' })
  const { receiptKey, ...serialized } = serializeTransaction(row)
  return { ...serialized, hasReceipt: Boolean(receiptKey) }
})
