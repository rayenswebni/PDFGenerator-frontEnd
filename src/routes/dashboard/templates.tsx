import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'
import * as React from 'react'
import { useAuth } from '@clerk/tanstack-react-start'
import type { TemplateRow } from '@/types/template'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Template } from '@/types/template'
import {
  createTemplate,
  deleteTemplate,
  fetchTemplates,
  renameTemplate,
  templatesQueryKeys,
  toTemplateRow,
} from '@/lib/templatesQuery'

import { useSidebar } from '@/components/ui/sidebar'

import {
  type ColumnDef,
} from '@tanstack/react-table'

import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export const Route = createFileRoute('/dashboard/templates')({
  component: templates,
  beforeLoad: async () => await requireAuth(),
})

function templates() {
  const { getToken, isLoaded } = useAuth()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()
  const { isMobile, setOpen, setOpenMobile } = useSidebar()
  const pathname = useRouterState({
    select: (s) => s.location.pathname,
  })

  const [isCreateDialogOpen, setIsCreateDialogOpen] = React.useState(false)
  const [createName, setCreateName] = React.useState('')
  const [createNameError, setCreateNameError] = React.useState<string | null>(null)

  const isEditorRoute =
    pathname.startsWith('/dashboard/templates/') && pathname !== '/dashboard/templates'

  const templatesQuery = useQuery({
    queryKey: templatesQueryKeys.list(),
    enabled: isLoaded,
    queryFn: async () => await fetchTemplates({ getToken, isLoaded }),
  })

  const createMutation = useMutation({
    mutationFn: async (body: {
      name: string
      htmlContent: string
      mergeFields: unknown
    }) => {
      return await createTemplate(body, { getToken, isLoaded })
    },
    onSuccess: (created) => {
      queryClient.setQueryData<TemplateRow[]>(templatesQueryKeys.list(), (prev) => {
        const next = prev ?? []
        return [toTemplateRow(created), ...next]
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (templateId: string) => {
      await deleteTemplate(templateId, { getToken, isLoaded })
      return templateId
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData<TemplateRow[]>(templatesQueryKeys.list(), (prev) =>
        (prev ?? []).filter((t) => t.id !== deletedId),
      )
      queryClient.removeQueries({ queryKey: templatesQueryKeys.detail(deletedId) })
    },
  })

  const renameMutation = useMutation({
    mutationFn: async (vars: { templateId: string; nextName: string }) => {
      const updated = await renameTemplate(vars.templateId, vars.nextName, { getToken, isLoaded })
      return { templateId: vars.templateId, updated }
    },
    onSuccess: ({ templateId, updated }) => {
      if (updated) {
        queryClient.setQueryData<TemplateRow[]>(templatesQueryKeys.list(), (prev) =>
          (prev ?? []).map((t) => (t.id === updated.id ? toTemplateRow(updated) : t)),
        )
        queryClient.setQueryData<Template>(templatesQueryKeys.detail(templateId), updated)
      } else {
        queryClient.invalidateQueries({ queryKey: templatesQueryKeys.list() })
        queryClient.invalidateQueries({ queryKey: templatesQueryKeys.detail(templateId) })
      }
    },
  })

  const templates = templatesQuery.data ?? []
  const isLoading = templatesQuery.isLoading
  const error = templatesQuery.error instanceof Error ? templatesQuery.error.message : null
  const isCreating = createMutation.isPending

  const validateCreateName = React.useCallback(
    (raw: string) => {
      const trimmed = raw.trim()
      if (!trimmed) return 'Template name is required.'

      const existingNames = new Set(templates.map((t) => t.name.trim().toLowerCase()))
      if (existingNames.has(trimmed.toLowerCase())) {
        return 'Template name must be different from all other names.'
      }

      return null
    },
    [templates],
  )

  const onCreateTemplate = React.useCallback(async () => {
    try {
      const nextNameError = validateCreateName(createName)
      if (nextNameError) {
        setCreateNameError(nextNameError)
        return
      }

      const nextName = createName.trim()

      const created = await createMutation.mutateAsync({
        name: nextName,
        htmlContent: '<p></p>',
        mergeFields: [],
      })

      await navigate({
        to: '/dashboard/templates/$templateId',
        params: { templateId: created.id },
      })

      if (isMobile) {
        setOpenMobile(false)
      } else {
        setOpen(false)
      }

      setIsCreateDialogOpen(false)
      setCreateName('')
      setCreateNameError(null)
    } catch {
      return
    }
  }, [createMutation, createName, isMobile, navigate, setOpen, setOpenMobile, validateCreateName])

  const onDeleteTemplate = React.useCallback(
    async (id: string) => {
      const confirmed = window.confirm('Delete this template?')
      if (!confirmed) return
      try {
        await deleteMutation.mutateAsync(id)
      } catch {
        return
      }
    },
    [deleteMutation],
  )

  const onRenameTemplate = React.useCallback(
    async (id: string, currentName: string) => {
      const nextName = window.prompt('Template name', currentName)
      if (!nextName || nextName.trim() === currentName) return
      try {
        await renameMutation.mutateAsync({ templateId: id, nextName: nextName.trim() })
      } catch {
        return
      }
    },
    [renameMutation],
  )

  const columns = React.useMemo<ColumnDef<TemplateRow>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => {
          const id = row.original.id
          return (
            <Button
              variant="link"
              className="h-auto p-0 font-medium text-left justify-start"
              onClick={() =>
                navigate({
                  to: '/dashboard/templates/$templateId',
                  params: { templateId: id },
                })
              }
            >
              {row.getValue('name')}
            </Button>
          )
        },
      },
      {
        accessorKey: 'createdAt',
        header: 'Created',
      },
      {
        accessorKey: 'updatedAt',
        header: 'Updated',
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const id = row.original.id
          const name = row.original.name

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <span className="sr-only">Open menu</span>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() => void onRenameTemplate(id, name)}
                >
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => void onDeleteTemplate(id)}
                  className="text-destructive"
                >
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    [navigate, onDeleteTemplate, onRenameTemplate],
  )

  if (isEditorRoute) {
    return <Outlet />
  }

  return (
    <div className='m-10 w-full'>
      <div className="flex items-center justify-end gap-3 py-4 w-full">
        <Dialog
          open={isCreateDialogOpen}
          onOpenChange={(open) => {
            setIsCreateDialogOpen(open)
            if (!open) {
              setCreateName('')
              setCreateNameError(null)
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New template</DialogTitle>
              <DialogDescription>Choose a unique template name.</DialogDescription>
            </DialogHeader>

            <div className="grid gap-2">
              <Input
                autoFocus
                value={createName}
                onChange={(e) => {
                  setCreateName(e.target.value)
                  if (createNameError) setCreateNameError(null)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void onCreateTemplate()
                  }
                }}
                placeholder="Template name"
              />
              {createNameError ? (
                <p className="text-sm text-destructive">{createNameError}</p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsCreateDialogOpen(false)}
                disabled={isCreating}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void onCreateTemplate()}
                disabled={isCreating}
              >
                {isCreating ? 'Creating...' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Button
          type="button"
          onClick={() => setIsCreateDialogOpen(true)}
        >
          New template
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={templates}
        searchPlaceholder="Search templates..."
        searchColumn="name"
        isLoading={isLoading}
        error={error}
        emptyMessage="No templates found."
      />
    </div>
  )
}
