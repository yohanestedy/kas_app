import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { db } from '../database'
import { personnel, transactions } from '../database/schema'
import { requireTreasurer } from '../utils/auth'
import { serializeTransaction, sumBalances } from '../utils/money'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const query = getQuery(event)
  const period = query.period === 'all' ? 'all' : 'month'
  const currentDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
  const monthStart = `${currentDate.slice(0, 7)}-01`

  const allRows = await db.select({ type: transactions.type, amount: transactions.amount })
    .from(transactions)
  const periodRows = period === 'all'
    ? allRows
    : await db.select({ type: transactions.type, amount: transactions.amount }).from(transactions)
      .where(and(gte(transactions.transactionDate, monthStart), lte(transactions.transactionDate, currentDate)))
  const recent = await db.select({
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
    .orderBy(desc(transactions.transactionDate), desc(transactions.id))
    .limit(6)

  const current = sumBalances(allRows)
  const selectedPeriod = sumBalances(periodRows)
  return {
    balance: current.balance.toString(),
    period,
    periodIncome: selectedPeriod.income.toString(),
    periodExpenses: selectedPeriod.expenses.toString(),
    recentTransactions: recent.map((row) => {
      const { receiptKey, ...serialized } = serializeTransaction(row)
      return { ...serialized, hasReceipt: Boolean(receiptKey) }
    }),
  }
})
