import { and, eq, isNull } from 'drizzle-orm'
import { db } from '../database'
import { shareLinks } from '../database/schema'
import { requireTreasurer } from '../utils/auth'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  await db.update(shareLinks).set({ revokedAt: new Date() })
    .where(and(eq(shareLinks.ledgerKey, 'main'), isNull(shareLinks.revokedAt)))
  return { success: true }
})
