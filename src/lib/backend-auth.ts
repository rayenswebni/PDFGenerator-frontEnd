export type ClerkAuth = {
  getToken: (args?: any) => Promise<string | null>
  isLoaded: boolean
}

export async function getBackendToken(opts: ClerkAuth): Promise<string | null> {
  if (!opts.isLoaded) return null
  return await opts.getToken()
}
