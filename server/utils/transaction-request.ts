import { createError, getRequestHeader, readBody, readMultipartFormData, type H3Event } from 'h3'
import { parseTransactionInput, type TransactionInput } from './validation'
import { MAX_RECEIPT_SIZE, validateReceipt, type ValidatedReceipt } from './receipt'

const MAX_MULTIPART_SIZE = MAX_RECEIPT_SIZE + 64 * 1024
const allowedFields = new Set(['type', 'amount', 'transactionDate', 'personnelId', 'description', 'category', 'removeReceipt'])

export interface TransactionRequest {
  input: TransactionInput
  receipt: ValidatedReceipt | null
  removeReceipt: boolean
}

export async function readTransactionRequest(event: H3Event): Promise<TransactionRequest> {
  const contentType = getRequestHeader(event, 'content-type') || ''
  if (!contentType.toLowerCase().startsWith('multipart/form-data')) {
    return {
      input: parseTransactionInput(await readBody(event)),
      receipt: null,
      removeReceipt: false,
    }
  }

  const contentLengthHeader = getRequestHeader(event, 'content-length')
  if (!contentLengthHeader || !/^\d+$/.test(contentLengthHeader)) {
    throw createError({ status: 411, statusMessage: 'Permintaan unggah harus mencantumkan ukuran data.' })
  }
  const contentLength = Number(contentLengthHeader)
  if (contentLength > MAX_MULTIPART_SIZE) {
    throw createError({ status: 413, statusMessage: 'Ukuran permintaan foto terlalu besar.' })
  }

  const parts = await readMultipartFormData(event)
  if (!parts) throw createError({ status: 400, statusMessage: 'Form transaksi tidak valid.' })
  let totalSize = 0
  const values: Record<string, unknown> = {}
  let receipt: ValidatedReceipt | null = null

  for (const part of parts) {
    totalSize += part.data.length
    if (totalSize > MAX_MULTIPART_SIZE) throw createError({ status: 413, statusMessage: 'Ukuran permintaan foto terlalu besar.' })
    if (!part.name) throw createError({ status: 400, statusMessage: 'Kolom form transaksi tidak valid.' })

    if (part.filename !== undefined) {
      if (part.name !== 'receipt' || receipt) throw createError({ status: 400, statusMessage: 'Unggah hanya satu foto struk.' })
      receipt = await validateReceipt(part.data, part.type || '')
      continue
    }

    if (!allowedFields.has(part.name) || Object.prototype.hasOwnProperty.call(values, part.name)) {
      throw createError({ status: 400, statusMessage: 'Kolom form transaksi tidak valid.' })
    }
    values[part.name] = part.data.toString('utf8')
  }

  const removeValue = values.removeReceipt
  if (removeValue !== undefined && removeValue !== '1' && removeValue !== '0') {
    throw createError({ status: 400, statusMessage: 'Pilihan foto struk tidak valid.' })
  }
  const removeReceipt = removeValue === '1'
  if (removeReceipt && receipt) throw createError({ status: 400, statusMessage: 'Pilih foto baru atau hapus foto lama.' })

  return {
    input: parseTransactionInput(values),
    receipt,
    removeReceipt,
  }
}
