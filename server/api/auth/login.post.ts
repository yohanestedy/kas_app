import { eq } from 'drizzle-orm'
import { users } from '../../database/schema'
import { db } from '../../database'
import { verifyPassword } from '../../utils/password'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: unknown; password?: unknown }>(event)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!email || !password || email.length > 190 || password.length > 1024) {
    throw createError({ status: 400, statusMessage: 'Email dan kata sandi wajib diisi.' })
  }

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  if (!user || !(await verifyPassword(user.passwordHash, password))) {
    throw createError({ status: 401, statusMessage: 'Email atau kata sandi salah.' })
  }

  await setUserSession(event, { user: { id: user.id, email: user.email } })
  return { user: { id: user.id, email: user.email } }
})
