import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'

export const Route = createFileRoute('/dashboard')({
  component: dashboard,
  beforeLoad: async () => await requireAuth(),
})

function dashboard() {
  return (
      <h1>dashboard page</h1>
  )
}
