const API_URL =
  import.meta.env.VITE_API_URL ??
  import.meta.env.VITE_BACKEND_API_URL ??
  'http://localhost:3001'

export async function apiFetch<T>(
  path: string,
  opts: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = opts

  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  if (!res.ok) {
    const contentType = res.headers.get('content-type') ?? ''
    let message = ''

    if (contentType.includes('application/json')) {
      const json = (await res.json().catch(() => null)) as any
      message =
        (typeof json?.message === 'string' && json.message) ||
        (Array.isArray(json?.message) && json.message.join(', ')) ||
        (typeof json?.error === 'string' && json.error) ||
        ''
    } else {
      message = await res.text().catch(() => '')
    }

    throw new Error(message || `Request failed (${res.status})`)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return (await res.json()) as T
}
