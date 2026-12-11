import type { H3Event } from 'h3'
import { createError, getQuery } from 'h3'

export type TransactionInput = {
  type: 'income' | 'expense'
  amount: bigint
  transactionDate: string
  personnelId: string | null
  description: string | null
  category: string | null
}

export type PersonnelInput = {
  name: string
  note: string | null
}

function optionalText(value: unknown, field: string, maxLength: number) {
  if (value == null || value === '') return null
  if (typeof value !== 'string') throw createError({ status: 400, statusMessage: `${field} tidak valid.` })
  const cleaned = value.trim()
  if (cleaned.length > maxLength) throw createError({ status: 400, statusMessage: `${field} terlalu panjang.` })
  return cleaned || null
}

export function parseTransactionInput(body: unknown): TransactionInput {
  if (!body || typeof body !== 'object') throw createError({ status: 400, statusMessage: 'Data transaksi tidak valid.' })
  const input = body as Record<string, unknown>
  if (input.type !== 'income' && input.type !== 'expense') {
    throw createError({ status: 400, statusMessage: 'Jenis transaksi tidak valid.' })
  }

  const amountText = typeof input.amount === 'number' ? String(input.amount) : input.amount
  if ((typeof input.amount === 'number' && !Number.isSafeInteger(input.amount))
    || typeof amountText !== 'string'
    || !/^\d{1,18}$/.test(amountText)
    || BigInt(amountText) <= 0n
    || BigInt(amountText) > 9223372036854775807n) {
    throw createError({ status: 400, statusMessage: 'Nominal harus berupa bilangan Rupiah positif.' })
  }

  const transactionDate = input.transactionDate
  if (typeof transactionDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(transactionDate)) {
    throw createError({ status: 400, statusMessage: 'Tanggal transaksi tidak valid.' })
  }
  const parsedDate = new Date(`${transactionDate}T00:00:00.000Z`)
  if (Number.isNaN(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== transactionDate) {
    throw createError({ status: 400, statusMessage: 'Tanggal transaksi tidak valid.' })
  }

  const personnelId = input.personnelId == null || input.personnelId === '' ? null : input.personnelId
  if (personnelId !== null && (typeof personnelId !== 'string' || personnelId.length !== 36)) {
    throw createError({ status: 400, statusMessage: 'Personil tidak valid.' })
  }

  return {
    type: input.type,
    amount: BigInt(amountText),
    transactionDate,
    personnelId,
    description: optionalText(input.description, 'Keterangan', 500),
    category: optionalText(input.category, 'Kategori', 100),
  }
}

export function parsePersonnelInput(body: unknown): PersonnelInput {
  if (!body || typeof body !== 'object') throw createError({ status: 400, statusMessage: 'Data personil tidak valid.' })
  const input = body as Record<string, unknown>
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.trim().length > 160) {
    throw createError({ status: 400, statusMessage: 'Nama personil wajib diisi (maksimal 160 karakter).' })
  }
  return { name: input.name.trim(), note: optionalText(input.note, 'Catatan personil', 240) }
}

export function parseTransactionFilters(event: H3Event) {
  const query = getQuery(event)
  const type = query.type === 'income' || query.type === 'expense' ? query.type : null
  const personnelId = typeof query.personnelId === 'string' && query.personnelId ? query.personnelId : null
  const from = typeof query.from === 'string' ? query.from : null
  const to = typeof query.to === 'string' ? query.to : null
  for (const value of [from, to]) {
    const date = value ? new Date(`${value}T00:00:00.000Z`) : null
    if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date!.valueOf()) || date!.toISOString().slice(0, 10) !== value)) {
      throw createError({ status: 400, statusMessage: 'Rentang tanggal tidak valid.' })
    }
  }
  if (from && to && from > to) throw createError({ status: 400, statusMessage: 'Tanggal awal melewati tanggal akhir.' })
  return { type, personnelId, from, to }
}
