import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'
import * as React from 'react'
import { useAuth } from '@clerk/tanstack-react-start'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TinymceEditor } from '@/components/Editor/Editor'
import type { Template } from '@/types/template'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchTemplateById, templatesQueryKeys, updateTemplate } from '@/lib/templatesQuery'

export const Route = createFileRoute('/dashboard/templates/$templateId')({
  component: TemplateEditor,
  beforeLoad: async () => await requireAuth(),
})

function TemplateEditor() {
  const { templateId } = Route.useParams()
  const { getToken, isLoaded } = useAuth()

  const queryClient = useQueryClient()

  const templateQuery = useQuery({
    queryKey: templatesQueryKeys.detail(templateId),
    enabled: isLoaded,
    queryFn: async () => await fetchTemplateById(templateId, { getToken, isLoaded }),
  })

  const updateMutation = useMutation({
    mutationFn: async (body: { name?: string; htmlContent?: string }) => {
      return await updateTemplate(templateId, body, { getToken, isLoaded })
    },
    onSuccess: (updated) => {
      if (updated) {
        queryClient.setQueryData<Template>(templatesQueryKeys.detail(templateId), updated)
        queryClient.invalidateQueries({ queryKey: templatesQueryKeys.list() })
      } else {
        queryClient.invalidateQueries({ queryKey: templatesQueryKeys.detail(templateId) })
        queryClient.invalidateQueries({ queryKey: templatesQueryKeys.list() })
      }
    },
  })

  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)

  const [name, setName] = React.useState('')
  const [htmlContent, setHtmlContent] = React.useState('')

  React.useEffect(() => {
    const tpl = templateQuery.data
    if (!tpl) return
    setName(tpl.name ?? '')
    setHtmlContent(tpl.htmlContent ?? '')
  }, [templateQuery.data, templateId])

  const onSave = React.useCallback(async () => {
    try {
      await updateMutation.mutateAsync({ name, htmlContent })
      setLastSavedAt(new Date())
    } catch {
      return
    }
  }, [htmlContent, name, updateMutation])

  const template = templateQuery.data
  const isLoading = templateQuery.isLoading
  const isSaving = updateMutation.isPending
  const error = templateQuery.error instanceof Error ? templateQuery.error.message : null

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
    <div className="m-10 space-y-4 w-full">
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
