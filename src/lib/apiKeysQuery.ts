import { apiFetch } from '@/lib/api'
import { getBackendToken, type ClerkAuth } from '@/lib/templatesQuery'

export const apiKeysQueryKeys = {
  me: () => ['api-keys', 'me'] as const,
}

export async function fetchMyApiKey(auth: ClerkAuth): Promise<string> {
  // Get a backend auth token from Clerk, then call the backend to retrieve the current user's API key.
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')

  // GET /api-keys/me -> { apiKey: string }
  const json = await apiFetch<{ apiKey: string }>('/api-keys/me', { token })
  return json.apiKey
}
