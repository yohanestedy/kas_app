import { asc, isNull } from 'drizzle-orm'
import { getQuery } from 'h3'
import { db } from '../../database'
import { personnel } from '../../database/schema'
import { requireTreasurer } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  if (getQuery(event).includeArchived === 'true') {
    return db.select().from(personnel).orderBy(asc(personnel.name))
  }
  return db.select().from(personnel).where(isNull(personnel.archivedAt)).orderBy(asc(personnel.name))
})
