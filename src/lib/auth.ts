import { redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { auth } from '@clerk/tanstack-react-start/server'

export const requireAuth = createServerFn({ method: 'GET' }).handler(async () => {
  const { isAuthenticated } = await auth()

  if (!isAuthenticated) {
    throw redirect({
      to: '/sign-in',
    })
  }

  return null
})

export const redirectIfAuthenticated = createServerFn({ method: 'GET' }).handler(
  async () => {
    const { isAuthenticated } = await auth()

    if (isAuthenticated) {
      throw redirect({
        to: '/dashboard/statistics',
      })
    }

    return null
  },
)
