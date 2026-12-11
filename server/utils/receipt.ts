import { randomUUID } from 'node:crypto'
import { mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { extname, relative, resolve, sep } from 'node:path'
import { createError } from 'h3'
import sharp from 'sharp'

export type ReceiptMime = 'image/jpeg' | 'image/png' | 'image/webp'
export interface ValidatedReceipt { buffer: Buffer; mime: ReceiptMime }

export const MAX_RECEIPT_SIZE = 15 * 1024 * 1024
// Sisi terpanjang foto yang disimpan. Teks struk tetap tajam, foto HP 12-50 MP jauh lebih kecil.
const MAX_RECEIPT_DIMENSION = 2560
// Cukup untuk foto HP 48-64 MP; JPEG di-decode dengan shrink-on-load sehingga memori tetap wajar.
const MAX_INPUT_PIXELS = 70_000_000
const extensions: Record<ReceiptMime, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

function mimeFromSignature(buffer: Buffer): ReceiptMime | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg'
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
  if (buffer.length >= 12
    && buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46
    && buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) return 'image/webp'
  return null
}

export async function validateReceipt(buffer: Buffer, claimedMime: string): Promise<ValidatedReceipt> {
  if (!buffer.length) throw createError({ status: 400, statusMessage: 'Foto struk kosong.' })
  if (buffer.length > MAX_RECEIPT_SIZE) throw createError({ status: 413, statusMessage: 'Ukuran foto struk maksimal 15 MB.' })
  const mime = mimeFromSignature(buffer)
  if (!mime || claimedMime !== mime) {
    throw createError({ status: 400, statusMessage: 'Format foto harus JPEG, PNG, atau WebP yang valid.' })
  }
  let optimized: Buffer
  try {
    optimized = await optimizeReceipt(buffer, mime)
  } catch {
    throw createError({ status: 400, statusMessage: 'Foto struk rusak atau ukuran dimensinya terlalu besar.' })
  }
  // Jarang terjadi (mis. foto kecil yang sudah terkompres): simpan aslinya agar tidak membesar.
  if (optimized.length >= buffer.length) return { buffer, mime }
  return { buffer: optimized, mime: 'image/webp' }
}

/**
 * Post-process otomatis: luruskan orientasi, perkecil bila sisi terpanjang > 2560 px,
 * simpan sebagai WebP (foto: kualitas 90, screenshot PNG: lossless), buang metadata EXIF/GPS.
 */
async function optimizeReceipt(buffer: Buffer, mime: ReceiptMime): Promise<Buffer> {
  return sharp(buffer, { failOn: 'warning', limitInputPixels: MAX_INPUT_PIXELS })
    .autoOrient()
    .resize(MAX_RECEIPT_DIMENSION, MAX_RECEIPT_DIMENSION, { fit: 'inside', withoutEnlargement: true })
    .webp(mime === 'image/png' ? { lossless: true, effort: 5 } : { quality: 90, smartSubsample: true, effort: 5 })
    .toBuffer()
}

function receiptDirectory() {
  const config = useRuntimeConfig()
  const directory = resolve(config.uploadDir || './.data/receipts')
  for (const publicDirectory of [resolve(process.cwd(), 'public'), resolve(process.cwd(), '.output/public')]) {
    const publicRelative = relative(publicDirectory, directory)
    if (publicRelative === '' || (!publicRelative.startsWith(`..${sep}`) && publicRelative !== '..' && !publicRelative.startsWith(sep))) {
      throw createError({ status: 500, statusMessage: 'Folder foto struk harus berada di luar folder publik.' })
    }
  }
  return directory
}

async function safeReceiptPath(key: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/.test(key)) {
    throw createError({ status: 400, statusMessage: 'Kunci foto struk tidak valid.' })
  }
  const configuredDirectory = receiptDirectory()
  await mkdir(configuredDirectory, { recursive: true, mode: 0o700 })
  const directory = await realpath(configuredDirectory)
  for (const publicPath of ['public', '.output/public']) {
    const publicDirectory = await realpath(resolve(process.cwd(), publicPath)).catch(() => resolve(process.cwd(), publicPath))
    const publicRelative = relative(publicDirectory, directory)
    if (publicRelative === '' || (!publicRelative.startsWith(`..${sep}`) && publicRelative !== '..' && !publicRelative.startsWith(sep))) {
      throw createError({ status: 500, statusMessage: 'Folder foto struk harus berada di luar folder publik.' })
    }
  }
  return resolve(directory, key)
}

export async function saveReceipt(image: ValidatedReceipt): Promise<{ key: string; mime: ReceiptMime }> {
  const key = `${randomUUID()}${extensions[image.mime]}`
  const filePath = await safeReceiptPath(key)
  try {
    await writeFile(filePath, image.buffer, { flag: 'wx', mode: 0o600 })
  } catch (error) {
    await rm(filePath, { force: true }).catch(() => {})
    throw error
  }
  return { key, mime: image.mime }
}

export async function readReceipt(key: string): Promise<Buffer | null> {
  try {
    return await readFile(await safeReceiptPath(key))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

export async function deleteReceipt(key: string): Promise<void> {
  try {
    await rm(await safeReceiptPath(key), { force: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
}

export function receiptMimeFromKey(key: string): ReceiptMime {
  switch (extname(key)) {
    case '.jpg': return 'image/jpeg'
    case '.png': return 'image/png'
    case '.webp': return 'image/webp'
    default: throw createError({ status: 400, statusMessage: 'Format foto struk tidak valid.' })
  }
}
