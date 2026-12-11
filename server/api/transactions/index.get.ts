import { and, desc, eq, gte, lte, type SQL } from 'drizzle-orm'
import { db } from '../../database'
import { personnel, transactions } from '../../database/schema'
import { requireTreasurer } from '../../utils/auth'
import { serializeTransaction } from '../../utils/money'
import { parseTransactionFilters } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const filters = parseTransactionFilters(event)
  const conditions: SQL[] = []
  if (filters.type) conditions.push(eq(transactions.type, filters.type))
  if (filters.personnelId) conditions.push(eq(transactions.personnelId, filters.personnelId))
  if (filters.from) conditions.push(gte(transactions.transactionDate, filters.from))
  if (filters.to) conditions.push(lte(transactions.transactionDate, filters.to))

  const rows = await db.select({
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
    .where(and(...conditions))
    .orderBy(desc(transactions.transactionDate), desc(transactions.id))
  return rows.map((row) => {
    const { receiptKey, ...serialized } = serializeTransaction(row)
    return { ...serialized, hasReceipt: Boolean(receiptKey) }
  })
})
