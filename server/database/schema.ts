import { sql } from 'drizzle-orm'
import {
  bigint,
  char,
  datetime,
  date,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core'

export const users = mysqlTable('users', {
  id: char('id', { length: 36 }).primaryKey(),
  email: varchar('email', { length: 190 }).notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  accountKey: varchar('account_key', { length: 32 }).notNull().default('treasurer'),
  createdAt: datetime('created_at', { mode: 'date' }).notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex('users_email_uq').on(table.email),
  uniqueIndex('users_account_key_uq').on(table.accountKey),
])

export const personnel = mysqlTable('personnel', {
  id: char('id', { length: 36 }).primaryKey(),
  name: varchar('name', { length: 160 }).notNull(),
  note: varchar('note', { length: 240 }),
  createdAt: datetime('created_at', { mode: 'date' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  archivedAt: datetime('archived_at', { mode: 'date' }),
}, (table) => [index('personnel_active_name_idx').on(table.archivedAt, table.name)])

export const transactions = mysqlTable('transactions', {
  id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
  type: mysqlEnum('type', ['income', 'expense']).notNull(),
  amount: bigint('amount', { mode: 'bigint' }).notNull(),
  transactionDate: date('transaction_date', { mode: 'string' }).notNull(),
  personnelId: char('personnel_id', { length: 36 }).references(() => personnel.id, { onDelete: 'set null' }),
  description: varchar('description', { length: 500 }),
  category: varchar('category', { length: 100 }),
  receiptKey: varchar('receipt_key', { length: 80 }),
  receiptMime: varchar('receipt_mime', { length: 32 }),
  createdAt: datetime('created_at', { mode: 'date' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: datetime('updated_at', { mode: 'date' }).notNull().default(sql`CURRENT_TIMESTAMP`).$onUpdate(() => new Date()),
}, (table) => [
  index('transactions_date_idx').on(table.transactionDate),
  index('transactions_type_date_idx').on(table.type, table.transactionDate),
  index('transactions_personnel_idx').on(table.personnelId),
])

export const shareLinks = mysqlTable('share_links', {
  id: int('id').autoincrement().primaryKey(),
  ledgerKey: varchar('ledger_key', { length: 24 }).notNull().default('main'),
  tokenHash: char('token_hash', { length: 64 }).notNull(),
  createdAt: datetime('created_at', { mode: 'date' }).notNull().default(sql`CURRENT_TIMESTAMP`),
  revokedAt: datetime('revoked_at', { mode: 'date' }),
}, (table) => [
  uniqueIndex('share_links_ledger_key_uq').on(table.ledgerKey),
  uniqueIndex('share_links_token_hash_uq').on(table.tokenHash),
])
