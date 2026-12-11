import mysql from 'mysql2/promise'
import { drizzle } from 'drizzle-orm/mysql2'
import * as schema from './schema'

export function createDatabase(connectionUrl: string) {
  const url = new URL(connectionUrl)
  const pool = mysql.createPool({
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
    supportBigNumbers: true,
    bigNumberStrings: true,
    timezone: 'Z',
    connectionLimit: 10,
  })
  return { db: drizzle(pool, { schema, mode: 'default' }), pool }
}
