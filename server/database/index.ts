import { createDatabase } from './mysql'

const connectionUrl = process.env.NUXT_DATABASE_URL ?? process.env.DATABASE_URL

if (!connectionUrl) {
  throw new Error('NUXT_DATABASE_URL is required to start the server.')
}

const { db } = createDatabase(connectionUrl)

export { db }
