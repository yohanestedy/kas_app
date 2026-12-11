import { and, eq, isNull } from 'drizzle-orm'
import { db } from '../../database'
import { personnel } from '../../database/schema'
import { requireTreasurer } from '../../utils/auth'
import { parsePersonnelInput } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ status: 400, statusMessage: 'Personil tidak valid.' })
  const input = parsePersonnelInput(await readBody(event))
  const [existing] = await db.select({ id: personnel.id }).from(personnel)
    .where(and(eq(personnel.id, id), isNull(personnel.archivedAt))).limit(1)
  if (!existing) throw createError({ status: 404, statusMessage: 'Personil tidak ditemukan.' })
  await db.update(personnel).set(input).where(eq(personnel.id, id))
  return { id, ...input }
})
