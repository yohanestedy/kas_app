import { and, eq, isNull } from 'drizzle-orm'
import { db } from '../database'
import { shareLinks } from '../database/schema'
import { requireTreasurer } from '../utils/auth'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const [link] = await db.select({ createdAt: shareLinks.createdAt })
    .from(shareLinks)
    .where(and(eq(shareLinks.ledgerKey, 'main'), isNull(shareLinks.revokedAt)))
    .limit(1)
  return { active: Boolean(link), createdAt: link?.createdAt ?? null }
})
