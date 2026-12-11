// Kelola akun login dari CLI. Semua akun punya akses penuh (aplikasi tidak punya role terpisah).
// Di server:  docker compose exec app node scripts/users.mjs <perintah>
// Lokal:      npm run users -- <perintah>
import 'dotenv/config'
import { randomBytes, randomUUID } from 'node:crypto'
import { emitKeypressEvents } from 'node:readline'
import { asc, eq } from 'drizzle-orm'
import { users } from '../server/database/schema'
import { createDatabase } from '../server/database/mysql'
import { hashPassword } from '../server/utils/password'

const USAGE = `Kelola akun login Kas Bersama.

Perintah:
  list                 Tampilkan semua akun
  add <email>          Tambah akun baru (kata sandi ditanyakan, tidak tampil di layar)
  password <email>     Ganti kata sandi akun
  remove <email>       Hapus akun (akun terakhir tidak bisa dihapus)

Contoh di server:
  docker compose exec app node scripts/users.mjs add saya@email.com
`

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 12

function normalizeEmail(raw: string | undefined) {
  const email = (raw ?? '').trim().toLowerCase()
  if (!EMAIL_PATTERN.test(email) || email.length > 190) throw new Error('Format email tidak valid.')
  return email
}

function askLine(label: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(label)
    process.stdin.resume()
    process.stdin.once('data', (chunk) => {
      process.stdin.pause()
      resolve(String(chunk).trim())
    })
  })
}

function askSecret(label: string): Promise<string> {
  if (!process.stdin.isTTY) {
    throw new Error('Jalankan langsung di terminal (docker compose exec, bukan exec -T) agar kata sandi bisa diketik tersembunyi.')
  }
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
      input.pause()
      process.stdout.write('\n')
    }
    const onKeypress = (character: string, key: { name?: string; ctrl?: boolean }) => {
      if (key.ctrl && key.name === 'c') { cleanup(); reject(new Error('Dibatalkan.')); return }
      if (key.name === 'return' || key.name === 'enter') { cleanup(); resolve(value); return }
      if (key.name === 'backspace') { value = value.slice(0, -1); return }
      if (character && !key.ctrl) value += character
    }
    input.on('keypress', onKeypress)
  })
}

async function askNewPassword() {
  const password = await askSecret(`Kata sandi baru (minimal ${MIN_PASSWORD_LENGTH} karakter): `)
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`)
  if (password.length > 1024) throw new Error('Kata sandi terlalu panjang.')
  const confirmation = await askSecret('Ulangi kata sandi: ')
  if (password !== confirmation) throw new Error('Kata sandi tidak cocok.')
  return password
}

async function main() {
  const [command, emailArg] = process.argv.slice(2)
  if (!command || command === 'help' || command === '--help' || command === '-h') {
    process.stdout.write(USAGE)
    return
  }

  const connectionUrl = process.env.NUXT_DATABASE_URL ?? process.env.DATABASE_URL
  if (!connectionUrl) throw new Error('NUXT_DATABASE_URL belum diisi.')
  const { db, pool } = createDatabase(connectionUrl)

  try {
    if (command === 'list') {
      const rows = await db.select({ email: users.email, createdAt: users.createdAt, accountKey: users.accountKey })
        .from(users).orderBy(asc(users.createdAt))
      if (!rows.length) { console.log('Belum ada akun.'); return }
      for (const row of rows) {
        const created = row.createdAt.toISOString().slice(0, 16).replace('T', ' ')
        console.log(`${row.email.padEnd(40)} dibuat ${created} UTC${row.accountKey === 'treasurer' ? '  (akun awal)' : ''}`)
      }
      return
    }

    const email = normalizeEmail(emailArg ?? await askLine('Email: '))
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)

    if (command === 'add') {
      if (existing) throw new Error(`Email ${email} sudah terdaftar. Pakai perintah "password" untuk ganti kata sandi.`)
      const password = await askNewPassword()
      await db.insert(users).values({
        id: randomUUID(),
        email,
        passwordHash: await hashPassword(password),
        accountKey: `user-${randomBytes(8).toString('hex')}`,
      })
      console.log(`Akun ${email} berhasil dibuat. Silakan login di aplikasi.`)
      return
    }

    if (!existing) throw new Error(`Akun ${email} tidak ditemukan.`)

    if (command === 'password') {
      const password = await askNewPassword()
      await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, existing.id))
      console.log(`Kata sandi ${email} berhasil diganti.`)
      return
    }

    if (command === 'remove') {
      const all = await db.select({ id: users.id }).from(users)
      if (all.length <= 1) throw new Error('Tidak bisa menghapus akun terakhir.')
      const answer = await askLine(`Ketik "hapus" untuk menghapus ${email}: `)
      if (answer !== 'hapus') throw new Error('Dibatalkan.')
      await db.delete(users).where(eq(users.id, existing.id))
      console.log(`Akun ${email} dihapus. Sesi login yang masih aktif berakhir saat kedaluwarsa atau logout.`)
      return
    }

    throw new Error(`Perintah "${command}" tidak dikenal.\n\n${USAGE}`)
  } finally {
    await pool.end()
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Gagal menjalankan perintah.'}\n`)
  process.exitCode = 1
})
