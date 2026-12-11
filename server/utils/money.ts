import type { InferSelectModel } from 'drizzle-orm'
import { transactions } from '../database/schema'

export type TransactionRow = InferSelectModel<typeof transactions>

export function serializeTransaction<T extends { amount: bigint; personnelName?: string | null }>(row: T) {
  return { ...row, amount: row.amount.toString() }
}

export function sumBalances(rows: Array<Pick<TransactionRow, 'type' | 'amount'>>) {
  let income = 0n
  let expenses = 0n
  for (const row of rows) {
    if (row.type === 'income') income += row.amount
    else expenses += row.amount
  }
  return { income, expenses, balance: income - expenses }
}
