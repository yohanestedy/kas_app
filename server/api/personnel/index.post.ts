import { randomUUID } from 'node:crypto'
import { db } from '../../database'
import { personnel } from '../../database/schema'
import { requireTreasurer } from '../../utils/auth'
import { parsePersonnelInput } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  await requireTreasurer(event)
  const input = parsePersonnelInput(await readBody(event))
  const id = randomUUID()
  await db.insert(personnel).values({ id, ...input })
  return { id, ...input, archivedAt: null }
})
