import { eq } from 'drizzle-orm'
import { createError, getRouterParam, setResponseHeader } from 'h3'
import { db } from '../../../database'
import { transactions } from '../../../database/schema'
import { requireTreasurer } from '../../../utils/auth'
import { readReceipt, receiptMimeFromKey } from '../../../utils/receipt'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isSafeInteger(id) || id < 1) throw createError({ status: 400, statusMessage: 'Transaksi tidak valid.' })

  const [row] = await db.select({ receiptKey: transactions.receiptKey, receiptMime: transactions.receiptMime })
    .from(transactions).where(eq(transactions.id, id)).limit(1)
  if (!row?.receiptKey || !row.receiptMime) throw createError({ status: 404, statusMessage: 'Foto struk tidak ditemukan.' })

  const mime = receiptMimeFromKey(row.receiptKey)
  if (mime !== row.receiptMime) throw createError({ status: 500, statusMessage: 'Data foto struk tidak valid.' })
  const image = await readReceipt(row.receiptKey)
  if (!image) throw createError({ status: 404, statusMessage: 'File foto struk tidak ditemukan.' })

  setResponseHeader(event, 'content-type', mime)
  setResponseHeader(event, 'content-disposition', `inline; filename="struk${mime === 'image/jpeg' ? '.jpg' : mime === 'image/png' ? '.png' : '.webp'}"`)
  setResponseHeader(event, 'cache-control', 'private, no-store')
  setResponseHeader(event, 'x-content-type-options', 'nosniff')
  setResponseHeader(event, 'referrer-policy', 'no-referrer')
  return image
})
