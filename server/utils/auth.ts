import type { H3Event } from 'h3'

export async function requireTreasurer(event: H3Event) {
  const session = await requireUserSession(event)
  if (!session.user?.id || !session.user?.email) {
    throw createError({ status: 401, statusMessage: 'Silakan login untuk melanjutkan.' })
  }
  return session.user
}
