import 'dotenv/config'
import { emitKeypressEvents } from 'node:readline'
import { randomUUID } from 'node:crypto'
import { users } from '../server/database/schema'
import { createDatabase } from '../server/database/mysql'
import { hashPassword } from '../server/utils/password'

function askLine(label: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(label)
    process.stdin.once('data', (chunk) => resolve(String(chunk).trim()))
  })
}

function askSecret(label: string): Promise<string> {
  if (!process.stdin.isTTY) throw new Error('Jalankan perintah ini langsung di terminal agar kata sandi tidak ditampilkan.')

  return new Promise((resolve, reject) => {
    const input = process.stdin
    emitKeypressEvents(input)
    input.setRawMode(true)
    input.resume()
    process.stdout.write(label)
    let value = ''

    const cleanup = () => {
      input.setRawMode(false)
      input.removeListener('keypress', onKeypress)
      process.stdout.write('\n')
    }

    const onKeypress = (character: string, key: { name?: string; ctrl?: boolean }) => {
      if (key.ctrl && key.name === 'c') {
        cleanup()
        reject(new Error('Pembuatan akun dibatalkan.'))
        return
      }
      if (key.name === 'return' || key.name === 'enter') {
        cleanup()
        resolve(value)
        return
      }
      if (key.name === 'backspace') {
        value = value.slice(0, -1)
        return
      }
      if (character && !key.ctrl) value += character
    }

    input.on('keypress', onKeypress)
  })
}

async function main() {
  const connectionUrl = process.env.NUXT_DATABASE_URL ?? process.env.DATABASE_URL
  if (!connectionUrl) throw new Error('Isi NUXT_DATABASE_URL di .env terlebih dahulu.')

  const email = (await askLine('Email bendahara: ')).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) {
    throw new Error('Format email tidak valid.')
  }

  const password = await askSecret('Kata sandi (minimal 12 karakter): ')
  const confirmation = await askSecret('Ulangi kata sandi: ')
  if (password.length < 12) throw new Error('Kata sandi harus memiliki minimal 12 karakter.')
  if (password !== confirmation) throw new Error('Kata sandi tidak cocok.')

  const { db, pool } = createDatabase(connectionUrl)
  try {
    const [existing] = await db.select({ id: users.id }).from(users).limit(1)
    if (existing) throw new Error('Akun bendahara sudah dibuat. Aplikasi hanya menggunakan satu akun pengelola.')

    try {
      await db.insert(users).values({ id: randomUUID(), email, passwordHash: await hashPassword(password) })
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY') {
        throw new Error('Akun bendahara sudah dibuat. Aplikasi hanya menggunakan satu akun pengelola.')
      }
      throw error
    }
    process.stdout.write('Akun bendahara berhasil dibuat.\n')
  } finally {
    await pool.end()
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Gagal membuat akun bendahara.'}\n`)
  process.exitCode = 1
})
