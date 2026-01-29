import axios, { AxiosError, type AxiosRequestConfig } from 'axios'

const API_URL = import.meta.env.VITE_BACKEND_API_URL

// Shared axios client configured with the backend base URL.
// We also default to JSON requests/responses.
const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

function normalizeHeaders(headers?: HeadersInit): Record<string, string> {
  // `fetch` allows headers in multiple shapes; axios expects a plain object.
  if (!headers) return {}

  const out: Record<string, string> = {}

  if (headers instanceof Headers) {
    headers.forEach((value, key) => {
      out[key] = value
    })
    return out
  }

  if (Array.isArray(headers)) {
    for (const [key, value] of headers) {
      out[key] = value
    }
    return out
  }

  return { ...headers }
}

export async function apiFetch<T>(
  path: string,
  opts: RequestInit & { token?: string | null } = {},
): Promise<T> {
  // Preserve the existing `apiFetch(path, RequestInit)` call sites.
  // We translate the relevant parts of RequestInit into an Axios request.
  const { token, headers, ...rest } = opts
  const resolvedHeaders = normalizeHeaders(headers)

  const config: AxiosRequestConfig = {
    url: path,
    method: (rest.method ?? 'GET') as AxiosRequestConfig['method'],
    headers: {
      // Keep default JSON headers while still allowing callers to override.
      'Content-Type': 'application/json',
      ...resolvedHeaders,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    // `fetch` uses `body`; axios uses `data`.
    data: (rest as RequestInit).body,
  }

  try {
    const res = await apiClient.request<T>(config)

    // Match the old behavior: a 204 returns `undefined`.
    if (res.status === 204) return undefined as T

    return res.data
  } catch (err) {
    // Axios throws for non-2xx responses; we keep the same error-message extraction
    // logic as the previous fetch-based implementation.
    const axiosErr = err as AxiosError
    const status = axiosErr.response?.status
    const headers = axiosErr.response?.headers
    const contentType = String((headers as any)?.['content-type'] ?? '')
    const data = axiosErr.response?.data

    let message = ''

    if (contentType.includes('application/json') && data && typeof data === 'object') {
      const json = data as any
      message =
        (typeof json?.message === 'string' && json.message) ||
        (Array.isArray(json?.message) && json.message.join(', ')) ||
        (typeof json?.error === 'string' && json.error) ||
        ''
    } else if (typeof data === 'string') {
      message = data
    }

    throw new Error(message || axiosErr.message || `Request failed (${status ?? 'unknown'})`)
  }
}
