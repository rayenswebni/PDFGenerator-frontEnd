import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'
import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/ui/data-table'
import type { ColumnDef } from '@tanstack/react-table'
import { useApiKey } from '@/hooks/use-api-key'
import type { PdfLog } from '@/types/pdf-log'
import { downloadBlob } from '@/lib/download'
import { formatDateTime } from '@/lib/date'

export const Route = createFileRoute('/dashboard/PdfLogs')({
  component: RouteComponent,
  beforeLoad: async () => await requireAuth(),
})

function RouteComponent() {
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null)

  const apiKeyQuery = useApiKey()

  const pdfLogsQuery = useQuery({
    queryKey: ['pdf', 'logs', apiKeyQuery.data ?? null],
    enabled: !!apiKeyQuery.data,
    queryFn: async () => {
      return await apiFetch<unknown[]>('/pdf', {
        headers: {
          'x-api-key': apiKeyQuery.data as string,
        },
      })
    },
  })

  async function downloadPdf(odfLogId: string) {
    if (!apiKeyQuery.data) return

    setDownloadingId(odfLogId)
    try {
      const baseUrl = import.meta.env.VITE_BACKEND_API_URL as string | undefined
      if (!baseUrl) throw new Error('Missing VITE_BACKEND_API_URL')

      const res = await fetch(`${baseUrl}/pdf/${odfLogId}/download`, {
        method: 'GET',
        headers: {
          'x-api-key': apiKeyQuery.data,
          accept: '*/*',
        },
      })

      if (!res.ok) throw new Error(`Download failed (${res.status})`)

      const blob = await res.blob()
      downloadBlob(blob, `pdf-${odfLogId}.pdf`)
    } finally {
      setDownloadingId(null)
    }
  }

  const isLoading = apiKeyQuery.isLoading || pdfLogsQuery.isLoading
  const errorMessage =
    (apiKeyQuery.error instanceof Error && apiKeyQuery.error.message) ||
    (pdfLogsQuery.error instanceof Error && pdfLogsQuery.error.message) ||
    null

  const logs: PdfLog[] = React.useMemo(() => {
    const list = pdfLogsQuery.data ?? []

    return list.map((row) => {
      const r = row as any
      const odflogid = String(r?.odflogid ?? r?.odfLogId ?? r?.id ?? '')
      const createdAt = String(r?.createdAt ?? r?.created_at ?? r?.created ?? r?.timestamp ?? '')
      const status = String(r?.status ?? r?.state ?? '')

      return {
        odflogid,
        createdAt: createdAt || undefined,
        status: status || undefined,
        raw: row,
      }
    })
  }, [pdfLogsQuery.data])

  const columns = React.useMemo<ColumnDef<PdfLog>[]>(
    () => [
      {
        accessorKey: 'odflogid',
        header: 'Log ID',
        cell: ({ row }) => <span className="font-medium">{row.original.odflogid || '-'}</span>,
      },
      {
        accessorKey: 'createdAt',
        header: 'Created',
        cell: ({ row }) => {
          const value = row.original.createdAt
          if (!value) return '-'
          const parsed = Date.parse(value)
          return Number.isNaN(parsed) ? value : formatDateTime(value)
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => row.original.status || '-',
      },
      {
        id: 'actions',
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => {
          const id = row.original.odflogid
          return (
            <div className="text-right">
              <Button size="sm" onClick={() => downloadPdf(id)} disabled={!id || downloadingId === id}>
                {downloadingId === id ? 'Downloading...' : 'Download'}
              </Button>
            </div>
          )
        },
      },
    ],
    [downloadingId, downloadPdf],
  )

  return (
    <div className="m-10 space-y-4 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">PDF Logs</h1>
          <p className="text-muted-foreground text-sm">All generated PDFs with download access.</p>
        </div>
        <Button
          variant="outline"
          onClick={() => pdfLogsQuery.refetch()}
          disabled={!apiKeyQuery.data || pdfLogsQuery.isFetching}
        >
          Refresh
        </Button>
      </div>

      <DataTable<PdfLog, unknown>
        columns={columns}
        data={logs}
        isLoading={isLoading}
        error={errorMessage}
        emptyMessage="No logs found."
        searchPlaceholder="Search logs..."
        searchColumn="odflogid"
      />
    </div>
  )
}
