import { useAuth } from '@clerk/tanstack-react-start'
import { useQuery } from '@tanstack/react-query'
import { apiKeysQueryKeys, fetchMyApiKey } from '@/lib/apiKeysQuery'

export function useApiKey() {
  const { getToken, isLoaded } = useAuth()

  return useQuery({
    queryKey: apiKeysQueryKeys.me(),
    enabled: isLoaded,
    queryFn: async () => await fetchMyApiKey({ getToken, isLoaded }),
  })
}
