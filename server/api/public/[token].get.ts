import { and, desc, eq, isNull } from 'drizzle-orm'
import { setResponseHeader } from 'h3'
import { db } from '../../database'
import { personnel, shareLinks, transactions } from '../../database/schema'
import { hashShareToken } from '../../utils/share-token'
import { serializeTransaction, sumBalances } from '../../utils/money'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, private')
  setResponseHeader(event, 'Referrer-Policy', 'no-referrer')
  setResponseHeader(event, 'X-Robots-Tag', 'noindex, nofollow')
  const token = getRouterParam(event, 'token') || ''
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) {
    throw createError({ status: 404, statusMessage: 'Tautan laporan tidak tersedia.' })
  }

  const [link] = await db.select({ id: shareLinks.id }).from(shareLinks)
    .where(and(eq(shareLinks.ledgerKey, 'main'), eq(shareLinks.tokenHash, hashShareToken(token)), isNull(shareLinks.revokedAt)))
    .limit(1)
  if (!link) throw createError({ status: 404, statusMessage: 'Tautan laporan tidak tersedia.' })

  const rows = await db.select({
    id: transactions.id,
    type: transactions.type,
    amount: transactions.amount,
    transactionDate: transactions.transactionDate,
    personnelId: transactions.personnelId,
    personnelName: personnel.name,
    description: transactions.description,
    category: transactions.category,
  }).from(transactions)
    .leftJoin(personnel, eq(transactions.personnelId, personnel.id))
    .orderBy(desc(transactions.transactionDate), desc(transactions.id))

  const totals = sumBalances(rows)
  return {
    balance: totals.balance.toString(),
    income: totals.income.toString(),
    expenses: totals.expenses.toString(),
    transactions: rows.map(serializeTransaction),
  }
})
