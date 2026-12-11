// Menjalankan migrasi drizzle yang belum diterapkan (folder ./drizzle).
// Produksi: otomatis saat deploy & saat container app start.
// Manual di server: docker compose exec app node scripts/migrate.mjs
import 'dotenv/config'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import { drizzle } from 'drizzle-orm/mysql2'
import { migrate } from 'drizzle-orm/mysql2/migrator'

async function countApplied(connection: mysql.Connection) {
  try {
    const [rows] = await connection.query('SELECT COUNT(*) AS total FROM `__drizzle_migrations`')
    return Number((rows as Array<{ total: number }>)[0]?.total ?? 0)
  } catch {
    return 0 // tabel belum ada (database baru)
  }
}

async function main() {
  const connectionUrl = process.env.NUXT_DATABASE_URL ?? process.env.DATABASE_URL
  if (!connectionUrl) throw new Error('NUXT_DATABASE_URL belum diisi.')

  const migrationsFolder = process.env.MIGRATIONS_DIR
    ?? resolve(dirname(fileURLToPath(import.meta.url)), '../drizzle')

  const url = new URL(connectionUrl)
  const connection = await mysql.createConnection({
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
    timezone: 'Z',
  })

  try {
    const before = await countApplied(connection)
    await migrate(drizzle(connection), { migrationsFolder })
    const after = await countApplied(connection)
    console.log(`[migrate] ${after - before} migrasi baru diterapkan (total ${after}).`)
  } finally {
    await connection.end()
  }
}

main().catch((error: unknown) => {
  console.error('[migrate] GAGAL:', error instanceof Error ? error.message : error)
  process.exit(1)
})
