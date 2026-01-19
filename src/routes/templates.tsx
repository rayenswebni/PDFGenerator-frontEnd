import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'
import * as React from 'react'
import { useAuth } from '@clerk/tanstack-react-start'
import type { TemplateRow } from '@/types/template'
import { useTemplatesStore } from '@/stores/templatesStore'

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export const Route = createFileRoute('/templates')({
  component: templates,
  beforeLoad: async () => await requireAuth(),
})

function templates() {
  const { getToken, isLoaded } = useAuth()
  const navigate = Route.useNavigate()
  const pathname = useRouterState({
    select: (s) => s.location.pathname,
  })

  const isEditorRoute = pathname.startsWith('/templates/') && pathname !== '/templates'

  const templates = useTemplatesStore((s) => s.templates)
  const isLoading = useTemplatesStore((s) => s.isListLoading)
  const error = useTemplatesStore((s) => s.error)
  const isCreating = useTemplatesStore((s) => s.isCreating)
  const loadTemplates = useTemplatesStore((s) => s.loadTemplates)
  const createTemplate = useTemplatesStore((s) => s.createTemplate)
  const deleteTemplate = useTemplatesStore((s) => s.deleteTemplate)
  const renameTemplate = useTemplatesStore((s) => s.renameTemplate)

  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])

  React.useEffect(() => {
    if (!isLoaded) return
    void loadTemplates({ getToken, isLoaded })
  }, [getToken, isLoaded, loadTemplates])

  const onCreateTemplate = React.useCallback(async () => {
    try {
      const created = await createTemplate(
        {
          name: 'Untitled template',
          htmlContent: '<p></p>',
          mergeFields: [],
        },
        { getToken, isLoaded },
      )

      await navigate({
        to: '/templates/$templateId',
        params: { templateId: created.id },
      })
    } catch {
      return
    }
  }, [createTemplate, getToken, isLoaded, navigate])

  const onDeleteTemplate = React.useCallback(
    async (id: string) => {
      const confirmed = window.confirm('Delete this template?')
      if (!confirmed) return
      try {
        await deleteTemplate(id, { getToken, isLoaded })
      } catch {
        return
      }
    },
    [deleteTemplate, getToken, isLoaded],
  )

  const onRenameTemplate = React.useCallback(
    async (id: string, currentName: string) => {
      const nextName = window.prompt('Template name', currentName)
      if (!nextName || nextName.trim() === currentName) return
      try {
        await renameTemplate(id, nextName.trim(), { getToken, isLoaded })
      } catch {
        return
      }
    },
    [getToken, isLoaded, renameTemplate],
  )

  const columns = React.useMemo<ColumnDef<TemplateRow>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => (
          <div className="font-medium">{row.getValue('name')}</div>
        ),
      },
      {
        accessorKey: 'updatedAt',
        header: 'Updated',
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const id = row.original.id
          const name = row.original.name

          return (
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  navigate({
                    to: '/templates/$templateId',
                    params: { templateId: id },
                  })
                }
              >
                Edit
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void onRenameTemplate(id, name)}
              >
                Rename
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void onDeleteTemplate(id)}
              >
                Delete
              </Button>
            </div>
          )
        },
      },
    ],
    [navigate, onDeleteTemplate, onRenameTemplate],
  )

  const table = useReactTable({
    data: templates,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {
      sorting,
      columnFilters,
    },
  })

  if (isEditorRoute) {
    return <Outlet />
  }

  return (
    <div className='m-10' >
      <div className="flex items-center justify-between gap-3 py-4">
        <Input
          placeholder="Search templates..."
          value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
          onChange={(event) =>
            table.getColumn('name')?.setFilterValue(event.target.value)
          }
          className="max-w-sm"
        />

        <Button
          type="button"
          onClick={() => void onCreateTemplate()}
          disabled={isCreating}
        >
          {isCreating ? 'Creating...' : 'New template'}
        </Button>
      </div>

      {error ? <div className="pb-3">{error}</div> : null}

      {isLoading ? (
        <div>Loading...</div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex items-center justify-end space-x-2 py-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          Next
        </Button>
      </div>
    </div>
  )
}
