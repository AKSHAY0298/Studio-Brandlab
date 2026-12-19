import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import { usePrompts, useDeletePrompt, type PromptFilters } from '@/hooks/usePrompts'
import { useCategories } from '@/hooks/useCategories'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Prompt } from '@/types/prompt'
import { formatTs } from '@/utils/timestamp'

export default function PromptsPage() {
  const navigate = useNavigate()
  const { data: categories = [] } = useCategories()
  const [filters, setFilters] = useState<PromptFilters>({})
  const [deleting, setDeleting] = useState<Prompt | null>(null)
  const deleteMut = useDeletePrompt()

  const { prompts, loading, hasMore, page, goNext, goPrev, refetch } = usePrompts(filters)

  const categoryMap = Object.fromEntries(categories.map((c) => [c.id, `${c.emoji} ${c.name}`]))

  useEffect(() => {
    refetch()
  }, [])

  const columns: ColumnDef<Prompt>[] = [
    {
      id: 'image',
      header: '',
      cell: ({ row }) =>
        row.original.thumbnailUrl ? (
          <img
            src={row.original.thumbnailUrl}
            alt={row.original.title}
            className="h-10 w-10 rounded-xl object-cover"
          />
        ) : (
          <div className="h-10 w-10 rounded-xl bg-surfaceDark2" />
        ),
      size: 56,
    },
    {
      accessorKey: 'title',
      header: 'Title',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-textPrimary">{row.original.title}</p>
          <p className="text-xs text-textSecondary mt-0.5 line-clamp-1">{row.original.description}</p>
        </div>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      cell: ({ row }) => (
        <span className="text-sm text-textSecondary">{categoryMap[row.original.categoryId] ?? '—'}</span>
      ),
    },
    {
      accessorKey: 'useCount',
      header: 'Uses',
      cell: ({ row }) => <span className="text-textSecondary text-sm">{row.original.useCount}</span>,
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
      id: 'createdAt',
      header: 'Created',
      cell: ({ row }) => <span className="text-xs text-textSecondary">{formatTs(row.original.createdAt, 'dd MMM yyyy')}</span>,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-1 justify-end">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/prompts/${row.original.id}/edit`)}>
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
          <h2 className="text-xl font-bold text-textPrimary">Prompts</h2>
          <p className="text-sm text-textSecondary mt-0.5">Page {page + 1}</p>
        </div>
        <Button onClick={() => navigate('/prompts/new')}>
          <Plus className="h-4 w-4 mr-2" /> New Prompt
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-textSecondary" />
          <Input
            className="pl-9 w-56"
            placeholder="Search by title…"
            disabled
            title="Full-text search not available in Firestore without an index extension"
          />
        </div>

        <Select
          value={filters.categoryId ?? 'all'}
          onValueChange={(v) => setFilters((f) => ({ ...f, categoryId: v === 'all' ? undefined : v }))}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.emoji} {c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.isActive === undefined ? 'all' : filters.isActive ? 'active' : 'inactive'}
          onValueChange={(v) =>
            setFilters((f) => ({
              ...f,
              isActive: v === 'all' ? undefined : v === 'active',
            }))
          }
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={prompts}
        loading={loading}
        hasMore={hasMore}
        hasPrev={page > 0}
        onNext={goNext}
        onPrev={goPrev}
        emptyMessage="No prompts found."
      />

      {/* Delete confirm */}
      <Dialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Prompt</DialogTitle></DialogHeader>
          <p className="text-sm text-textSecondary">
            Delete <strong className="text-textPrimary">{deleting?.title}</strong>? This cannot be undone.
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
