import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import * as React from 'react'
import { useApiKey } from '@/hooks/use-api-key'
import { DataTable } from '@/components/ui/data-table'
import type { ColumnDef } from '@tanstack/react-table'

export const Route = createFileRoute('/dashboard/statistics')({
  component: dashboard,
  beforeLoad: async () => await requireAuth(),
})

type TemplateRow = {
  id: string
  name: string
  category: string
  updatedAt: string
  status: 'draft' | 'active' | 'archived'
}

type TeamMember = {
  id: string
  name: string
  email: string
  role: 'owner' | 'admin' | 'member'
  status: 'active' | 'invited'
}

type InvoiceRow = {
  id: string
  date: string
  amount: string
  status: 'paid' | 'open' | 'void'
}

const templatesData: TemplateRow[] = [
  {
    id: 'tpl_001',
    name: 'Invoice (Classic)',
    category: 'Invoice',
    updatedAt: '2026-01-12',
    status: 'active',
  },
  {
    id: 'tpl_002',
    name: 'Receipt (Minimal)',
    category: 'Receipt',
    updatedAt: '2026-01-10',
    status: 'draft',
  },
  {
    id: 'tpl_003',
    name: 'Delivery Note',
    category: 'Logistics',
    updatedAt: '2025-12-28',
    status: 'archived',
  },
  {
    id: 'tpl_004',
    name: 'Quote (Modern)',
    category: 'Sales',
    updatedAt: '2025-12-20',
    status: 'active',
  },
]

const teamData: TeamMember[] = [
  {
    id: 'usr_001',
    name: 'Rayen Hub',
    email: 'rayen@example.com',
    role: 'owner',
    status: 'active',
  },
  {
    id: 'usr_002',
    name: 'Samira',
    email: 'samira@example.com',
    role: 'admin',
    status: 'active',
  },
  {
    id: 'usr_003',
    name: 'Omar',
    email: 'omar@example.com',
    role: 'member',
    status: 'invited',
  },
]

const invoicesData: InvoiceRow[] = [
  {
    id: 'inv_2026_001',
    date: '2026-01-05',
    amount: '$19.00',
    status: 'paid',
  },
  {
    id: 'inv_2025_012',
    date: '2025-12-05',
    amount: '$19.00',
    status: 'paid',
  },
  {
    id: 'inv_2025_011',
    date: '2025-11-05',
    amount: '$19.00',
    status: 'paid',
  },
]

function dashboard() {
  const [isApiKeyVisible, setIsApiKeyVisible] = React.useState(false)

  const apiKeyQuery = useApiKey()

  const templateColumns = React.useMemo<ColumnDef<TemplateRow>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'category',
        header: 'Category',
      },
      {
        accessorKey: 'updatedAt',
        header: 'Updated',
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.original.status
          const statusClassName =
            status === 'active'
              ? 'text-emerald-600'
              : status === 'draft'
                ? 'text-amber-600'
                : 'text-muted-foreground'

          return <span className={statusClassName}>{status}</span>
        },
      },
    ],
    [],
  )

  const teamColumns = React.useMemo<ColumnDef<TeamMember>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'email',
        header: 'Email',
      },
      {
        accessorKey: 'role',
        header: 'Role',
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.original.status
          const statusClassName = status === 'active' ? 'text-emerald-600' : 'text-amber-600'
          return <span className={statusClassName}>{status}</span>
        },
      },
    ],
    [],
  )

  const invoiceColumns = React.useMemo<ColumnDef<InvoiceRow>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Invoice',
        cell: ({ row }) => <span className="font-medium">{row.original.id}</span>,
      },
      {
        accessorKey: 'date',
        header: 'Date',
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.original.status
          const statusClassName =
            status === 'paid'
              ? 'text-emerald-600'
              : status === 'open'
                ? 'text-amber-600'
                : 'text-muted-foreground'
          return <span className={statusClassName}>{status}</span>
        },
      },
    ],
    [],
  )

  const apiKeyLabel = apiKeyQuery.isLoading
    ? 'Loading API key...'
    : apiKeyQuery.error
      ? 'Failed to load API key'
      : apiKeyQuery.data
        ? isApiKeyVisible
          ? apiKeyQuery.data
          : `${apiKeyQuery.data.slice(0, 4)}...${apiKeyQuery.data.slice(-4)}`
        : 'No API key'

  const lastModifiedTemplates = [...templatesData]
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .slice(0, 5)

  return (
    <div className="m-10 space-y-8 w-full">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            Quick overview of templates, team, and billing.
          </p>

          {/* API Key Section */}
          <div className="mt-3 flex items-center gap-2">
            <div className="text-sm text-muted-foreground">API Key:</div>
            <div className="text-sm font-medium">{apiKeyLabel}</div>
            {!!apiKeyQuery.data && !apiKeyQuery.isLoading && !apiKeyQuery.error ? (
              <button
                type="button"
                className="text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setIsApiKeyVisible((v) => !v)}
              >
                {isApiKeyVisible ? 'Hide' : 'Show'}
              </button>
            ) : null}
          </div>


        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline">
            <Link to="/dashboard/templates">View templates</Link>
          </Button>
          <Button onClick={() => console.log('Create template')}>New template</Button>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-md border p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Templates</h2>
              <p className="text-muted-foreground text-sm">Last modified templates</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/dashboard/templates">Open</Link>
            </Button>
          </div>

          <div className="mt-4">
            <DataTable<TemplateRow, unknown>
              columns={templateColumns}
              data={lastModifiedTemplates}
              searchPlaceholder="Search templates..."
              searchColumn="name"
              emptyMessage="No templates."
            />
          </div>
        </section>

        <section className="rounded-md border p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Team</h2>
              <p className="text-muted-foreground text-sm">
                Manage members and roles
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => console.log('Invite member')}
            >
              Invite
            </Button>
          </div>

          <div className="mt-4">
            <DataTable<TeamMember, unknown>
              columns={teamColumns}
              data={teamData}
              searchPlaceholder="Search team..."
              searchColumn="name"
              emptyMessage="No team members."
            />
          </div>
        </section>
      </div>

      <section className="rounded-md border p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Invoices &amp; subscription</h2>
            <p className="text-muted-foreground text-sm">
              Billing status and recent invoices
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => console.log('Manage billing')}>
              Manage billing
            </Button>
            <Button size="sm" onClick={() => console.log('Upgrade plan')}>
              Upgrade
            </Button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-md border p-4 lg:col-span-1">
            <div className="space-y-1">
              <div className="text-sm font-medium">Current plan</div>
              <div className="text-2xl font-semibold">Pro</div>
              <div className="text-muted-foreground text-sm">$19 / month</div>
            </div>
            <Separator className="my-4" />
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Next billing date</span>
                <span className="font-medium">2026-02-05</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Payment method</span>
                <span className="font-medium">Visa •••• 4242</span>
              </div>
            </div>
          </div>

          <div className="rounded-md border lg:col-span-2">
            <div className="p-4">
              <div className="text-sm font-medium">Recent invoices</div>
              <div className="text-muted-foreground text-sm">Last 3 invoices</div>
            </div>
            <Separator />
            <div className="p-4">
              <DataTable<InvoiceRow, unknown>
                columns={invoiceColumns}
                data={invoicesData}
                searchPlaceholder="Search invoices..."
                searchColumn="id"
                emptyMessage="No invoices."
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
