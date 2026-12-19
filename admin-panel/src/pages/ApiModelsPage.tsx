import { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import {
  useApiModels,
  useCreateApiModel,
  useUpdateApiModel,
  useDeleteApiModel,
} from '@/hooks/useApiModels'
import { DataTable } from '@/components/tables/DataTable'
import { ApiModelForm } from '@/components/forms/ApiModelForm'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ApiModelConfig, ApiModelConfigData } from '@/types/apiModelConfig'
import { STUDIO_DOMAINS, type StudioDomain } from '@/types/domain'

type DomainFilter = StudioDomain | 'all'

const DOMAIN_LABEL: Record<StudioDomain, string> = {
  headshot: 'Headshots',
  ad: 'Ad Creatives',
  ugc: 'UGC',
  chat: 'Chat',
}

export default function ApiModelsPage() {
  const { data: models = [], isLoading } = useApiModels()
  const createMut = useCreateApiModel()
  const updateMut = useUpdateApiModel()
  const deleteMut = useDeleteApiModel()

  const [editing, setEditing] = useState<ApiModelConfig | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<ApiModelConfig | null>(null)
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('all')

  const filtered =
    domainFilter === 'all' ? models : models.filter((m) => m.domain === domainFilter)

  const columns: ColumnDef<ApiModelConfig>[] = [
    {
      accessorKey: 'order',
      header: 'Order',
      size: 60,
      cell: ({ row }) => <span className="text-textSecondary text-xs">{row.original.order}</span>,
    },
    {
      id: 'name',
      header: 'Model',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div
            className="h-8 w-1.5 rounded-full shrink-0"
            style={{ backgroundColor: `#${row.original.colorHex}` }}
          />
          <div>
            <p className="font-medium text-textPrimary">{row.original.displayName}</p>
            <p className="text-xs text-textSecondary font-mono">{row.original.modelKey}</p>
          </div>
        </div>
      ),
    },
    {
      id: 'domain',
      header: 'Domain',
      cell: ({ row }) => {
        const d = row.original.domain
        return d ? (
          <Badge variant="secondary" className="text-xs">
            {DOMAIN_LABEL[d]}
          </Badge>
        ) : (
          <span className="text-textSecondary text-xs">—</span>
        )
      },
    },
    {
      id: 'badge',
      header: 'Badge',
      cell: ({ row }) => (
        <Badge style={{ backgroundColor: `#${row.original.colorHex}20`, color: `#${row.original.colorHex}` }}>
          {row.original.badge}
        </Badge>
      ),
    },
    {
      accessorKey: 'modelType',
      header: 'Type',
      cell: ({ row }) => (
        <Badge variant="secondary" className="uppercase font-mono text-xs">{row.original.modelType}</Badge>
      ),
    },
    {
      accessorKey: 'credits',
      header: 'Credits',
      cell: ({ row }) => <span className="text-textSecondary text-sm">{row.original.credits}</span>,
    },
    {
      accessorKey: 'eta',
      header: 'ETA',
      cell: ({ row }) => <span className="text-textSecondary text-sm">{row.original.eta}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? 'success' : 'secondary'}>
          {row.original.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-1 justify-end">
          <Button variant="ghost" size="icon" onClick={() => setEditing(row.original)}>
            <Pencil className="h-3.5 w-3.5 text-textSecondary" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleting(row.original)}>
            <Trash2 className="h-3.5 w-3.5 text-danger" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-textPrimary">AI Models</h2>
          <p className="text-sm text-textSecondary mt-0.5">{models.length} configured</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Model
        </Button>
      </div>

      {/* Domain tab strip */}
      <div className="flex gap-1 border-b border-surfaceDark2 pb-0">
        {([{ value: 'all', label: 'All', emoji: '' }, ...STUDIO_DOMAINS] as { value: DomainFilter; label: string; emoji: string }[]).map((tab) => (
          <button
            key={tab.value}
            onClick={() => setDomainFilter(tab.value)}
            className={[
              'px-3 py-2 text-sm font-medium rounded-t-lg transition-colors border-b-2 -mb-px',
              domainFilter === tab.value
                ? 'border-primary text-textPrimary'
                : 'border-transparent text-textSecondary hover:text-textPrimary',
            ].join(' ')}
          >
            {tab.emoji && <span className="mr-1.5">{tab.emoji}</span>}
            {tab.label}
            <span className="ml-1.5 text-xs text-textSecondary">
              {tab.value === 'all'
                ? models.length
                : models.filter((m) => m.domain === tab.value).length}
            </span>
          </button>
        ))}
      </div>

      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage="No models configured yet." />

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>New AI Model</DialogTitle></DialogHeader>
          <ApiModelForm
            onSubmit={async (data: Omit<ApiModelConfigData, 'updatedAt'>) => {
              await createMut.mutateAsync(data)
              setCreating(false)
            }}
            onCancel={() => setCreating(false)}
            loading={createMut.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null) }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit AI Model</DialogTitle></DialogHeader>
          {editing && (
            <ApiModelForm
              initial={editing}
              onSubmit={async (data: Omit<ApiModelConfigData, 'updatedAt'>) => {
                await updateMut.mutateAsync({ id: editing.id, data })
                setEditing(null)
              }}
              onCancel={() => setEditing(null)}
              loading={updateMut.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete AI Model</DialogTitle></DialogHeader>
          <p className="text-sm text-textSecondary">
            Delete <strong className="text-textPrimary">{deleting?.displayName}</strong>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteMut.isPending}
              onClick={async () => {
                if (!deleting) return
                await deleteMut.mutateAsync(deleting.id)
                setDeleting(null)
              }}
            >
              {deleteMut.isPending ? 'Deleting…' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
