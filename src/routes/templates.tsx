
import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'

export const Route = createFileRoute('/templates')({
  component: templates,
  beforeLoad: async () => await requireAuth(),
})

function templates() {
  return (
      <h1>templates page</h1>

  )
}
