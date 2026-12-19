import { useEffect, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Trash2, ExternalLink } from 'lucide-react'
import { useGenerations, useDeleteGeneration } from '@/hooks/useGenerations'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Generation } from '@/types/generation'
import { formatTs } from '@/utils/timestamp'

export default function GenerationsPage() {
  const { generations, loading, hasMore, page, load, goNext, goPrev } = useGenerations()
  const deleteMut = useDeleteGeneration()
  const [deleting, setDeleting] = useState<Generation | null>(null)

  useEffect(() => { load() }, [load])

  const columns: ColumnDef<Generation>[] = [
    {
      id: 'image',
      header: '',
      cell: ({ row }) => (
        <img
          src={row.original.thumbnailUrl || row.original.imageUrl}
          alt=""
          className="h-12 w-12 rounded-xl object-cover"
        />
      ),
      size: 64,
    },
    {
      id: 'prompt',
      header: 'Prompt',
      cell: ({ row }) => (
        <p className="text-sm text-textPrimary line-clamp-2 max-w-xs">{row.original.prompt}</p>
      ),
    },
    {
      accessorKey: 'model',
      header: 'Model',
      cell: ({ row }) => (
        <Badge variant="secondary" className="font-mono text-xs">{row.original.model}</Badge>
      ),
    },
    {
      accessorKey: 'aspectRatio',
      header: 'Ratio',
      cell: ({ row }) => <span className="text-textSecondary text-sm">{row.original.aspectRatio}</span>,
    },
    {
      id: 'user',
      header: 'User ID',
      cell: ({ row }) => (
        <span className="text-xs text-textSecondary font-mono">{row.original.userId}</span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      cell: ({ row }) => <span className="text-xs text-textSecondary">{formatTs(row.original.createdAt)}</span>,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex gap-1 justify-end">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => window.open(row.original.imageUrl, '_blank')}
          >
            <ExternalLink className="h-3.5 w-3.5 text-textSecondary" />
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
      <div>
        <h2 className="text-xl font-bold text-textPrimary">Generations</h2>
        <p className="text-sm text-textSecondary mt-0.5">All users · Page {page + 1}</p>
      </div>

      <DataTable
        columns={columns}
        data={generations}
        loading={loading}
        hasMore={hasMore}
        hasPrev={page > 0}
        onNext={goNext}
        onPrev={goPrev}
        emptyMessage="No generations found."
      />

      <Dialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Generation</DialogTitle></DialogHeader>
          <p className="text-sm text-textSecondary">
            This will permanently delete the Firestore document for this generation. The image in Storage will not be touched.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteMut.isPending}
              onClick={async () => {
                if (!deleting) return
                await deleteMut.mutateAsync({ uid: deleting.userId, genId: deleting.id })
                setDeleting(null)
                load()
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
