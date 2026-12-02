import { apiFetch } from '@/lib/api'
import type { Template, TemplateRow } from '@/types/template'

export const templatesQueryKeys = {
  list: () => ['templates', 'list'] as const,
  detail: (templateId: string) => ['templates', 'detail', templateId] as const,
}

export type ClerkAuth = {
  getToken: (args?: any) => Promise<string | null>
  isLoaded: boolean
}

export async function getBackendToken(opts: ClerkAuth): Promise<string | null> {
  if (!opts.isLoaded) return null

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
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')
  const list = await apiFetch<Template[]>('/templates', { token })
  return list.map(toTemplateRow)
}

export async function fetchTemplateById(
  templateId: string,
  auth: ClerkAuth,
): Promise<Template> {
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')
  return await apiFetch<Template>(`/templates/${templateId}`, { token })
}

export async function createTemplate(
  body: { name: string; htmlContent: string; mergeFields: unknown },
  auth: ClerkAuth,
): Promise<Template> {
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')
  return await apiFetch<Template>('/templates', {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  })
}

export async function updateTemplate(
  templateId: string,
  body: { name?: string; htmlContent?: string },
  auth: ClerkAuth,
): Promise<Template | undefined> {
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')
  return await apiFetch<Template | undefined>(`/templates/${templateId}`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify(body),
    },
  )
}

export async function deleteTemplate(
  templateId: string,
  auth: ClerkAuth,
): Promise<void> {
  const token = await getBackendToken(auth)
  if (!token) throw new Error('Missing auth token')
  await apiFetch(`/templates/${templateId}`, { method: 'DELETE', token })
}

export async function renameTemplate(
  templateId: string,
  nextName: string,
  auth: ClerkAuth,
): Promise<Template | undefined> {
  return await updateTemplate(templateId, { name: nextName }, auth)
}
