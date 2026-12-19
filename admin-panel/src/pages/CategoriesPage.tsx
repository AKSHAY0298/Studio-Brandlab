import { useState } from 'react'
import { Plus, Pencil, Trash2, Sparkles } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory, useSeedDemoCategories } from '@/hooks/useCategories'
import { DataTable } from '@/components/tables/DataTable'
import { CategoryForm } from '@/components/forms/CategoryForm'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Category, CategoryData } from '@/types/category'
import { STUDIO_DOMAINS, type StudioDomain } from '@/types/domain'

type DomainFilter = StudioDomain | 'all'

const DOMAIN_LABEL: Record<StudioDomain, string> = {
  headshot: 'Headshots',
  ad: 'Ad Creatives',
  ugc: 'UGC',
  chat: 'Chat',
}

export default function CategoriesPage() {
  const { data: categories = [], isLoading } = useCategories()
  const createMut = useCreateCategory()
  const updateMut = useUpdateCategory()
  const deleteMut = useDeleteCategory()
  const seedMut = useSeedDemoCategories()

  const [editing, setEditing] = useState<Category | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('all')

  const filtered =
    domainFilter === 'all' ? categories : categories.filter((c) => c.domain === domainFilter)

  const columns: ColumnDef<Category>[] = [
    {
      accessorKey: 'order',
      header: 'Order',
      cell: ({ row }) => <span className="text-textSecondary text-xs">{row.original.order}</span>,
      size: 60,
    },
    {
      id: 'name',
      header: 'Category',
      cell: ({ row }) => (
        <span className="font-medium text-textPrimary">
          {row.original.emoji} {row.original.name}
        </span>
      ),
    },
    {
      id: 'domain',
      header: 'Domain',
      cell: ({ row }) => {
        const d = row.original.domain
        return d ? (
          <Badge variant="secondary" className="text-xs capitalize">
            {DOMAIN_LABEL[d]}
          </Badge>
        ) : (
          <span className="text-textSecondary text-xs">—</span>
        )
      },
    },
    {
      accessorKey: 'subtitle',
      header: 'Subtitle',
      cell: ({ row }) => <span className="text-textSecondary text-sm">{row.original.subtitle}</span>,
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
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleting(row.original)}
            disabled={deleteMut.isPending}
          >
            <Trash2 className="h-3.5 w-3.5 text-danger" />
          </Button>
        </div>
      ),
    },
  ]

  const handleCreate = async (data: CategoryData) => {
    await createMut.mutateAsync(data)
    setCreating(false)
  }

  const handleUpdate = async (data: CategoryData) => {
    if (!editing) return
    await updateMut.mutateAsync({ id: editing.id, data })
    setEditing(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-textPrimary">Categories</h2>
          <p className="text-sm text-textSecondary mt-0.5">{categories.length} total</p>
        </div>
        <div className="flex items-center gap-2">
          {!isLoading && categories.length === 0 && (
            <Button
              variant="secondary"
              disabled={seedMut.isPending}
              onClick={() => seedMut.mutate(categories.map((c) => c.id))}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {seedMut.isPending ? 'Adding…' : 'Load demo categories'}
            </Button>
          )}
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4 mr-2" /> New Category
          </Button>
        </div>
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
                ? categories.length
                : categories.filter((c) => c.domain === tab.value).length}
            </span>
          </button>
        ))}
      </div>

      <DataTable columns={columns} data={filtered} loading={isLoading} emptyMessage="No categories yet." />

      {/* Create dialog */}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Category</DialogTitle>
          </DialogHeader>
          <CategoryForm
            onSubmit={handleCreate}
            onCancel={() => setCreating(false)}
            loading={createMut.isPending}
          />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
          </DialogHeader>
          {editing && (
            <CategoryForm
              initial={editing}
              onSubmit={handleUpdate}
              onCancel={() => setEditing(null)}
              loading={updateMut.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirm dialog */}
      <Dialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-textSecondary">
            Are you sure you want to delete <strong className="text-textPrimary">{deleting?.emoji} {deleting?.name}</strong>?
            This cannot be undone.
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
