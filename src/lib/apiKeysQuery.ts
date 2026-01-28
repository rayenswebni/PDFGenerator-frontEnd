import { apiFetch } from '@/lib/api'
import { getBackendToken, type ClerkAuth } from '@/lib/templatesQuery'

export const apiKeysQueryKeys = {
  me: () => ['api-keys', 'me'] as const,
}

export async function fetchMyApiKey(auth: ClerkAuth): Promise<string> {
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')

  const json = await apiFetch<{ apiKey: string }>('/api-keys/me', { token })
  return json.apiKey
}
