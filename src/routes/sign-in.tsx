import { createFileRoute } from '@tanstack/react-router'
import { SignIn } from '@clerk/tanstack-react-start'
import { redirectIfAuthenticated } from '@/lib/auth'

export const Route = createFileRoute('/sign-in')({
  component: SignInPage,
  beforeLoad: async () => await redirectIfAuthenticated(),
})

function SignInPage() {
  return (
    <div className="flex items-center justify-center h-screen bg-blue-50">
      <SignIn />
    </div>
  )
}