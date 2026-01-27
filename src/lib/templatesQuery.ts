import { apiFetch } from '@/lib/api'
import type { MergeField, Template, TemplateRow } from '@/types/template'

export const templatesQueryKeys = {
  list: () => ['templates', 'list'] as const,
  detail: (templateId: string) => ['templates', 'detail', templateId] as const,
}

export type ClerkAuth = {
  getToken: (args?: any) => Promise<string | null>
  isLoaded: boolean
}

export async function getBackendToken(opts: ClerkAuth): Promise<string | null> {
  // Clerk auth is async; we only attempt to fetch a backend token after Clerk is loaded.
  if (!opts.isLoaded) return null

  // This token is then passed to `apiFetch`, which attaches it as an Authorization header.
  return await opts.getToken()
}

export function toTemplateRow(tpl: Template): TemplateRow {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return {
    id: tpl.id,
    name: tpl.name,
    createdAt: formatDate(tpl.createdAt),
    updatedAt: formatDate(tpl.updatedAt),
  }
}

export async function fetchTemplates(auth: ClerkAuth): Promise<TemplateRow[]> {
  // All template endpoints require an auth token.
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')

  // GET /templates -> returns full Template objects; we map them down for table display.
  const list = await apiFetch<Template[]>('/templates', { token })
  return list.map(toTemplateRow)
}

export async function fetchTemplateById(
  templateId: string,
  auth: ClerkAuth,
): Promise<Template> {
  // Fetch a single template including its htmlContent + mergeFields.
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')
  return await apiFetch<Template>(`/templates/${templateId}`, { token })
}

export async function createTemplate(
  body: { name: string; description?: string; htmlContent: string; mergeFields: MergeField[] },
  auth: ClerkAuth,
): Promise<Template> {
  // Creates a new template by posting the initial HTML content and merge-field definitions.
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')
  return await apiFetch<Template>('/templates', {
    method: 'POST',
    token,
    // apiFetch enforces JSON and sets Content-Type: application/json.
    body: JSON.stringify(body),
  })
}

export async function updateTemplate(
  templateId: string,
  body: { name?: string; description?: string; htmlContent?: string; mergeFields?: MergeField[] },
  auth: ClerkAuth,
): Promise<Template | undefined> {
  // Patch the template. This route is used by the editor to persist:
  // - the HTML content coming from TinyMCE
  // - the mergeFields array managed in the sidebar
  // - basic metadata (name/description)
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')
  return await apiFetch<Template | undefined>(`/templates/${templateId}`,
    {
      method: 'PATCH',
      token,
      // Only the fields present in `body` are sent.
      body: JSON.stringify(body),
    },
  )
}

export async function deleteTemplate(
  templateId: string,
  auth: ClerkAuth,
): Promise<void> {
  // Permanently remove a template.
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')
  await apiFetch(`/templates/${templateId}`, { method: 'DELETE', token })
}

export async function renameTemplate(
  templateId: string,
  nextName: string,
  auth: ClerkAuth,
): Promise<Template | undefined> {
  // Convenience wrapper around updateTemplate.
  return await updateTemplate(templateId, { name: nextName }, auth)
}
