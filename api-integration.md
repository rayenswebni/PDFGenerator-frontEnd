# Frontend Integration Guide (TanStack Start + Clerk) – PDF Generator API

This document is for frontend developers who currently use mock data and need to integrate with the real NestJS backend.

## 1) Requirements

- Backend running locally:
  - API: `http://localhost:3001`
  - Postgres: via `docker compose up -d`
- Frontend running locally:
  - TanStack Start on `http://localhost:3000`
- Clerk authentication installed and working on the frontend.

## 2) Backend expectations (important)

### Auth header

All protected endpoints require:

- `Authorization: Bearer <CLERK_SESSION_TOKEN>`

The backend extracts the authenticated user id from the JWT payload:

- `request.user.sub` → stored as `Template.clerkUserId`

So the frontend does **not** send `clerkUserId` in request bodies.

### CORS

Backend CORS is enabled for `FRONTEND_URL` (defaults to `http://localhost:3000`).

## 3) Configure API base URL in the frontend

Use an env var (recommended):

- `VITE_API_URL=http://localhost:3001` (if your setup uses Vite-style env)
- or `API_URL=http://localhost:3001`

Then reference it in one place (API client module).

## 4) Minimal API client (client-side) with Clerk token

Create a small helper (example filename: `src/lib/api.ts`).

### Example (fetch)

```ts
// src/lib/api.ts

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

export async function apiFetch<T>(
  path: string,
  opts: RequestInit & { token?: string } = {},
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
    const text = await res.text().catch(() => '')
    throw new Error(text || `Request failed (${res.status})`)
  }

  // If backend returns empty body for some routes, guard accordingly.
  return (await res.json()) as T
}
```

### Getting token from Clerk

How you get a token depends on your Clerk integration, but the key idea is:

- call `getToken()` (client side)
- pass it to `apiFetch` as `token`

Pseudo-example:

```ts
const token = await getToken()
const templates = await apiFetch('/templates', { token })
```

## 5) Templates CRUD – how to replace mock data

### Endpoints

- `GET /templates` – list templates for current user
- `GET /templates/:id` – get one template
- `POST /templates` – create template
- `PATCH /templates/:id` – update template
- `DELETE /templates/:id` – delete template

### Request/response type (frontend)

Recommended minimal TS type for UI usage:

```ts
export type Template = {
  id: string
  clerkUserId: string
  name: string
  description?: string | null
  htmlContent: string
  cssContent?: string | null
  mergeFields: unknown
  pageSize: string
  orientation: string
  margins?: unknown
  isPublic: boolean
  slug?: string | null
  version: number
  createdAt: string
  updatedAt: string
}
```

### List templates (replace mock list)

```ts
const token = await getToken()
const templates = await apiFetch<Template[]>('/templates', { token })
```

### Create template

```ts
const token = await getToken()
const created = await apiFetch<Template>('/templates', {
  method: 'POST',
  token,
  body: JSON.stringify({
    name: 'Invoice',
    htmlContent: '<h1>Invoice</h1>',
    mergeFields: [],
  }),
})
```

### Update template

```ts
const token = await getToken()
const updated = await apiFetch<Template>(`/templates/${id}`, {
  method: 'PATCH',
  token,
  body: JSON.stringify({
    name: 'Invoice v2',
  }),
})
```

### Delete template

```ts
const token = await getToken()
await apiFetch(`/templates/${id}`, {
  method: 'DELETE',
  token,
})
```

## 6) Where to call the API in TanStack Start

A good pattern is:

- **Read data** in route `loader` (so pages have data on navigation)
- **Write data** via route `action` (create/update/delete), then invalidate/refetch

If your architecture keeps auth/token access on the client only, you can:

- fetch in components after mount
- or fetch in a dedicated data layer/hook

### Suggested UI-level approach

- Keep a `useTemplates()` hook that:
  - gets the Clerk token
  - calls `GET /templates`
  - stores state in TanStack Query (if you use it)

## 7) Common errors & how to debug

- `401 Unauthorized`
  - missing `Authorization` header
  - expired token
  - wrong token (not a Clerk session JWT)
- `404 Not Found`
  - template id doesn’t exist
  - OR exists but belongs to another user (scoped by `clerkUserId`)
- CORS error in browser console
  - confirm backend is running and CORS is enabled
  - confirm frontend origin is exactly `http://localhost:3000`

## 8) Developer checklist

- Backend up: `docker compose up -d` + `pnpm -s start:dev`
- Frontend uses API base url `http://localhost:3001`
- Every protected request includes `Authorization: Bearer <token>`
- Remove all mock template lists and replace with `GET /templates`
- Use `POST/PATCH/DELETE` to keep UI in sync
