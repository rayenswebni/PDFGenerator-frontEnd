import { createFileRoute, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { auth } from '@clerk/tanstack-react-start/server'



const authStateFn = createServerFn({ method: 'GET' }).handler(async () => {
  const { isAuthenticated } = await auth()

  if (!isAuthenticated) {
    throw redirect({
      to: '/sign-in',
    })
  }

  throw redirect({
    to: '/dashboard/statistics',
  })
})

export const Route = createFileRoute('/')({
  component: Home,
  beforeLoad: async () => {
    await authStateFn()
  },
})

function Home() {
}