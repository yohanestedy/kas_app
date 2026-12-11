import { eq } from 'drizzle-orm'
import { db } from '../database'
import { shareLinks } from '../database/schema'
import { requireTreasurer } from '../utils/auth'
import { createShareToken, hashShareToken } from '../utils/share-token'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const token = createShareToken()
  const tokenHash = hashShareToken(token)
  const [existing] = await db.select({ id: shareLinks.id }).from(shareLinks)
    .where(eq(shareLinks.ledgerKey, 'main')).limit(1)

  if (existing) {
    await db.update(shareLinks).set({ tokenHash, createdAt: new Date(), revokedAt: null })
      .where(eq(shareLinks.id, existing.id))
  } else {
    await db.insert(shareLinks).values({ ledgerKey: 'main', tokenHash })
  }

  return { path: `/share/${token}`, createdAt: new Date().toISOString() }
})
