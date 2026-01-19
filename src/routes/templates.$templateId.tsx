import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'
import * as React from 'react'
import { useAuth } from '@clerk/tanstack-react-start'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TinymceEditor } from '@/components/Editor/Editor'
import { useTemplatesStore } from '@/stores/templatesStore'

export const Route = createFileRoute('/templates/$templateId')({
  component: TemplateEditor,
  beforeLoad: async () => await requireAuth(),
})

function TemplateEditor() {
  const { templateId } = Route.useParams()
  const { getToken, isLoaded } = useAuth()

  const template = useTemplatesStore((s) => s.selectedTemplate)
  const isLoading = useTemplatesStore((s) => s.isDetailLoading)
  const isSaving = useTemplatesStore((s) => s.isSaving)
  const error = useTemplatesStore((s) => s.error)
  const loadTemplateById = useTemplatesStore((s) => s.loadTemplateById)
  const updateTemplate = useTemplatesStore((s) => s.updateTemplate)

  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)

  const [name, setName] = React.useState('')
  const [htmlContent, setHtmlContent] = React.useState('')

  React.useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const tpl = await loadTemplateById(templateId, { getToken, isLoaded })

        if (cancelled) return

        if (!tpl) return

        setName(tpl.name ?? '')
        setHtmlContent(tpl.htmlContent ?? '')
      } catch {
        return
      }
    }

    if (isLoaded) {
      load()
    }

    return () => {
      cancelled = true
    }
  }, [getToken, isLoaded, loadTemplateById, templateId])

  const onSave = React.useCallback(async () => {
    try {
      await updateTemplate(
        templateId,
        {
          name,
          htmlContent,
        },
        { getToken, isLoaded },
      )
      setLastSavedAt(new Date())
    } catch {
      return
    }
  }, [getToken, htmlContent, isLoaded, name, templateId, updateTemplate])

  if (isLoading) {
    return <div className="m-10">Loading...</div>
  }

  if (error) {
    return <div className="m-10">{error}</div>
  }

  if (!template) {
    return <div className="m-10">Template not found.</div>
  }

  return (
    <div className="m-10 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex items-center gap-3">
          {lastSavedAt ? (
            <div className="text-sm opacity-70">
              Saved {lastSavedAt.toLocaleTimeString()}
            </div>
          ) : null}
          <Button type="button" onClick={() => void onSave()} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>

      <TinymceEditor
        value={htmlContent}
        onChange={setHtmlContent}
        initOverrides={{
          save_onsavecallback: () => {
            void onSave()
          },
        }}
      />
    </div>
  )
}
