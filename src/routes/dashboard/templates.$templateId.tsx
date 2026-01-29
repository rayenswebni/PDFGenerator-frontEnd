import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'
import * as React from 'react'
import { useAuth } from '@clerk/tanstack-react-start'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TinymceEditor } from '@/components/Editor/Editor'
import { TemplateRightSidebar } from '@/components/TemplateRightSidebar'
import type { Template, MergeField } from '@/types/template'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchTemplateById, templatesQueryKeys, updateTemplate } from '@/lib/templatesQuery'
import { Save, FileText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/dashboard/templates/$templateId')({
  component: TemplateEditor,
  beforeLoad: async () => await requireAuth(),
})

function TemplateEditor() {
  const { templateId } = Route.useParams()
  const { getToken, isLoaded } = useAuth()
  const queryClient = useQueryClient()

  // Query for the template being edited (includes htmlContent + mergeFields).
  const templateQuery = useQuery({
    queryKey: templatesQueryKeys.detail(templateId),
    enabled: isLoaded,
    queryFn: async () => await fetchTemplateById(templateId, { getToken, isLoaded }),
  })

  // Mutation used by the Save button and Ctrl+S from the editor.
  // We patch the template with the latest local state.
  const updateMutation = useMutation({
    mutationFn: async (body: Partial<Template>) => {
      return await updateTemplate(templateId, body, { getToken, isLoaded })
    },
    onSuccess: (updated) => {
      // Keep the detail cache in sync and refresh the list view.
      if (updated) {
        queryClient.setQueryData<Template>(templatesQueryKeys.detail(templateId), updated)
        queryClient.invalidateQueries({ queryKey: templatesQueryKeys.list() })
      }
      setLastSavedAt(new Date())
    },
  })

  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)
  const [name, setName] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [htmlContent, setHtmlContent] = React.useState('')
  const [mergeFields, setMergeFields] = React.useState<MergeField[]>([])
  const [isRightSidebarOpen, setIsRightSidebarOpen] = React.useState(true)

  React.useEffect(() => {
    // Hydrate local editable state when the template loads/changes.
    // This lets the user edit without directly mutating query cache objects.
    const tpl = templateQuery.data
    if (!tpl) return
    setName(tpl.name ?? '')
    setDescription(tpl.description ?? '')
    setHtmlContent(tpl.htmlContent ?? '')
    setMergeFields((tpl.mergeFields as MergeField[]) ?? [])
  }, [templateQuery.data, templateId])

  const onSave = React.useCallback(async () => {
    try {
      // Persist the full editor state:
      // - `htmlContent` comes from TinyMCE
      // - `mergeFields` comes from the MergeFieldsManager (right sidebar)
      await updateMutation.mutateAsync({ 
        name, 
        description,
        htmlContent,
        mergeFields
      })
    } catch {
      return
    }
  }, [htmlContent, name, description, mergeFields, updateMutation])

  const template = templateQuery.data
  const isLoading = templateQuery.isLoading
  const isSaving = updateMutation.isPending
  const error = templateQuery.error instanceof Error ? templateQuery.error.message : null

  if (isLoading) {
    return <div className="m-10">Loading...</div>
  }

  if (error) {
    return <div className="m-10 text-destructive">{error}</div>
  }

  if (!template) {
    return <div className="m-10">Template not found.</div>
  }

  return (
    <div className="container mx-auto p-6 space-y-6 max-w-7xl w-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <Label htmlFor="template-name" className="text-sm font-medium">
            Template Name
          </Label>
          <Input 
            id="template-name"
            value={name} 
            onChange={(e) => setName(e.target.value)}
            className="text-lg font-semibold"
            placeholder="My Template"
          />
          <div className="flex gap-2">
            <Badge variant="secondary">v{template.version}</Badge>
            {mergeFields.length > 0 && (
              <Badge variant="outline">
                {mergeFields.length} field{mergeFields.length !== 1 ? 's' : ''}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 pt-6">
          {lastSavedAt && (
            <div className="text-sm text-muted-foreground">
              Saved {lastSavedAt.toLocaleTimeString()}
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsRightSidebarOpen((v) => !v)}
          >
            {isRightSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          </Button>
          <Button onClick={() => void onSave()} disabled={isSaving}>
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save Template'}
          </Button>
        </div>
      </div>

      <div
        className={cn(
          'grid grid-cols-1 gap-6',
          isRightSidebarOpen && 'lg:grid-cols-[1fr_380px]',
        )}
      >
        <div className="space-y-4">
          {mergeFields.length > 0 && (
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm font-medium mb-2">Available Fields:</p>
              <div className="flex flex-wrap gap-2">
                {mergeFields.map((field) => (
                  <Badge key={field.name} variant="outline">
                    {field.label} 
                    <code className="ml-1 text-xs">{`{{${field.name}}}`}</code>
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Click "Insert Field" button in editor toolbar to add these fields
              </p>
            </div>
          )}

          <div className="flex items-center gap-2 w-full">
            <FileText className="h-4 w-4" />
            <h2 className="text-sm font-medium">Template Editor</h2>
          </div>

          <TinymceEditor
            value={htmlContent}
            onChange={setHtmlContent}
            // The editor uses this list to:
            // - build the "Insert Field" menu
            // - auto-convert typed {{field_name}} tokens into placeholders
            mergeFields={mergeFields}
            onMergeFieldsChange={setMergeFields}
            initOverrides={{
              save_onsavecallback: () => {
                // TinyMCE's built-in Save command triggers this callback.
                void onSave()
              },
            }}
          />
        </div>

        {isRightSidebarOpen && (
          <aside className="h-[calc(100vh-8rem)] lg:sticky lg:top-6">
            <TemplateRightSidebar
              className="h-full"
              description={description}
              onDescriptionChange={setDescription}
              mergeFields={mergeFields}
              // Sidebar edits merge fields via a controlled component pattern:
              // MergeFieldsManager -> onMergeFieldsChange -> setMergeFields
              onMergeFieldsChange={setMergeFields}
              onClose={() => setIsRightSidebarOpen(false)}
            />
          </aside>
        )}
      </div>
    </div>
  )
}