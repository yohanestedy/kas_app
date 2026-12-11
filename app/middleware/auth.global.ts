export default defineNuxtRouteMiddleware(async (to) => {
  const isPublic = to.path === '/login' || to.path.startsWith('/share/')
  if (isPublic) return

  const session = useUserSession()
  if (!session.loggedIn.value) await session.fetch()
  if (!session.loggedIn.value) return navigateTo('/login')
})
