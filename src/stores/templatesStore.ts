import { create } from 'zustand'
import { apiFetch } from '@/lib/api'
import type { Template, TemplateRow } from '@/types/template'

const CLERK_JWT_TEMPLATE = import.meta.env.VITE_CLERK_JWT_TEMPLATE as
  | string
  | undefined

function toRow(tpl: Template): TemplateRow {
  return {
    id: tpl.id,
    name: tpl.name,
    updatedAt: new Date(tpl.updatedAt).toISOString().slice(0, 10),
  }
}

type TemplatesState = {
  templates: TemplateRow[]
  selectedTemplate: Template | null

  isListLoading: boolean
  isDetailLoading: boolean
  isCreating: boolean
  isSaving: boolean

  error: string | null

  loadTemplates: (opts: { getToken: (args?: any) => Promise<string | null>; isLoaded: boolean }) => Promise<void>
  loadTemplateById: (
    templateId: string,
    opts: { getToken: (args?: any) => Promise<string | null>; isLoaded: boolean },
  ) => Promise<Template | null>
  createTemplate: (
    body: { name: string; htmlContent: string; mergeFields: unknown },
    opts: { getToken: (args?: any) => Promise<string | null>; isLoaded: boolean },
  ) => Promise<Template>
  updateTemplate: (
    templateId: string,
    body: { name?: string; htmlContent?: string },
    opts: { getToken: (args?: any) => Promise<string | null>; isLoaded: boolean },
  ) => Promise<Template | null>
  deleteTemplate: (
    templateId: string,
    opts: { getToken: (args?: any) => Promise<string | null>; isLoaded: boolean },
  ) => Promise<void>
  renameTemplate: (
    templateId: string,
    nextName: string,
    opts: { getToken: (args?: any) => Promise<string | null>; isLoaded: boolean },
  ) => Promise<Template | null>
  clearError: () => void
}

async function getBackendToken(opts: {
  getToken: (args?: any) => Promise<string | null>
  isLoaded: boolean
}): Promise<string | null> {
  if (!opts.isLoaded) return null

  if (CLERK_JWT_TEMPLATE) {
    return await opts.getToken({ template: CLERK_JWT_TEMPLATE })
  }

  return await opts.getToken()
}

export const useTemplatesStore = create<TemplatesState>((set, get) => ({
  templates: [],
  selectedTemplate: null,

  isListLoading: false,
  isDetailLoading: false,
  isCreating: false,
  isSaving: false,

  error: null,

  clearError: () => set({ error: null }),

  loadTemplates: async (auth) => {
    set({ isListLoading: true, error: null })

    try {
      const token = await getBackendToken(auth)
      if (!token) throw new Error('Missing auth token')

      const list = await apiFetch<Template[]>('/templates', { token })
      set({ templates: list.map(toRow) })
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Failed to load templates' })
    } finally {
      set({ isListLoading: false })
    }
  },

  loadTemplateById: async (templateId, auth) => {
    set({ isDetailLoading: true, error: null })

    try {
      const token = await getBackendToken(auth)
      if (!token) throw new Error('Missing auth token')

      const tpl = await apiFetch<Template>(`/templates/${templateId}`, { token })
      set({ selectedTemplate: tpl })
      return tpl
    } catch (e) {
      set({
        selectedTemplate: null,
        error: e instanceof Error ? e.message : 'Failed to load template',
      })
      return null
    } finally {
      set({ isDetailLoading: false })
    }
  },

  createTemplate: async (body, auth) => {
    set({ isCreating: true, error: null })

    try {
      const token = await getBackendToken(auth)
      if (!token) throw new Error('Missing auth token')

      const created = await apiFetch<Template>('/templates', {
        method: 'POST',
        token,
        body: JSON.stringify(body),
      })

      set({ templates: [toRow(created), ...get().templates] })
      return created
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to create template'
      set({ error: message })
      throw e instanceof Error ? e : new Error(message)
    } finally {
      set({ isCreating: false })
    }
  },

  updateTemplate: async (templateId, body, auth) => {
    set({ isSaving: true, error: null })

    try {
      const token = await getBackendToken(auth)
      if (!token) throw new Error('Missing auth token')

      const updated = await apiFetch<Template | undefined>(`/templates/${templateId}`,
        {
          method: 'PATCH',
          token,
          body: JSON.stringify(body),
        },
      )

      if (updated) {
        set((state) => ({
          selectedTemplate:
            state.selectedTemplate?.id === updated.id ? updated : state.selectedTemplate,
          templates: state.templates.map((t) =>
            t.id === updated.id ? toRow(updated) : t,
          ),
        }))

        return updated
      }

      set((state) => ({
        selectedTemplate:
          state.selectedTemplate && state.selectedTemplate.id === templateId
            ? {
                ...state.selectedTemplate,
                ...(body.name !== undefined ? { name: body.name } : {}),
                ...(body.htmlContent !== undefined
                  ? { htmlContent: body.htmlContent }
                  : {}),
              }
            : state.selectedTemplate,
      }))

      return null
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Failed to save template' })
      return null
    } finally {
      set({ isSaving: false })
    }
  },

  deleteTemplate: async (templateId, auth) => {
    set({ error: null })

    try {
      const token = await getBackendToken(auth)
      if (!token) throw new Error('Missing auth token')

      await apiFetch(`/templates/${templateId}`, { method: 'DELETE', token })

      set((state) => ({
        templates: state.templates.filter((t) => t.id !== templateId),
        selectedTemplate:
          state.selectedTemplate?.id === templateId ? null : state.selectedTemplate,
      }))
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Failed to delete template' })
      throw e instanceof Error ? e : new Error('Failed to delete template')
    }
  },

  renameTemplate: async (templateId, nextName, auth) => {
    return await get().updateTemplate(templateId, { name: nextName }, auth)
  },
}))
