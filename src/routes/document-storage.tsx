import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'


export const Route = createFileRoute('/document-storage')({
  component: documentStorage,
  beforeLoad: async () => await requireAuth(),
})

function documentStorage() {
  return (
      <h1>documents page</h1>
  )
}
