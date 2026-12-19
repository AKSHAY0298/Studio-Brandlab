import { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import {
  useCreditPackages,
  useCreateCreditPackage,
  useUpdateCreditPackage,
  useDeleteCreditPackage,
} from '@/hooks/useCreditPackages'
import { DataTable } from '@/components/tables/DataTable'
import { CreditPackageForm } from '@/components/forms/CreditPackageForm'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { CreditPackage, CreditPackageData } from '@/types/creditPackage'

export default function CreditPackagesPage() {
  const { data: packages = [], isLoading } = useCreditPackages()
  const createMut = useCreateCreditPackage()
  const updateMut = useUpdateCreditPackage()
  const deleteMut = useDeleteCreditPackage()

  const [editing, setEditing] = useState<CreditPackage | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<CreditPackage | null>(null)

  const columns: ColumnDef<CreditPackage>[] = [
    {
      accessorKey: 'order',
      header: 'Order',
      size: 60,
      cell: ({ row }) => <span className="text-textSecondary text-xs">{row.original.order}</span>,
    },
    {
      id: 'product',
      header: 'Product ID',
      cell: ({ row }) => (
        <div>
          <p className="font-mono text-sm text-textPrimary">{row.original.productId}</p>
          {row.original.badge && (
            <span className="text-xs text-warning">{row.original.badge}</span>
          )}
        </div>
      ),
    },
    {
      id: 'credits',
      header: 'Credits',
      cell: ({ row }) => (
        <div>
          <span className="font-semibold text-textPrimary">
            {row.original.credits + row.original.bonus}
          </span>
          {row.original.bonus > 0 && (
            <span className="text-xs text-success ml-1">(+{row.original.bonus} bonus)</span>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'priceInr',
      header: 'Price',
      cell: ({ row }) => (
        <div>
          <span className="font-medium text-textPrimary">₹{row.original.priceInr}</span>
          <p className="text-xs text-textSecondary">
            ₹{(row.original.priceInr / (row.original.credits + row.original.bonus)).toFixed(2)}/cr
          </p>
        </div>
      ),
    },
    {
      id: 'flags',
      header: 'Flags',
      cell: ({ row }) => (
        <div className="flex gap-1 flex-wrap">
          {row.original.isPopular && <Badge variant="default">Popular</Badge>}
          {row.original.isBestValue && <Badge variant="accent">Best Value</Badge>}
        </div>
      ),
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
          <h2 className="text-xl font-bold text-textPrimary">Credit Packages</h2>
          <p className="text-sm text-textSecondary mt-0.5">{packages.length} packages</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Package
        </Button>
      </div>

      <DataTable columns={columns} data={packages} loading={isLoading} emptyMessage="No packages yet." />

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>New Credit Package</DialogTitle></DialogHeader>
          <CreditPackageForm
            onSubmit={async (data: CreditPackageData) => {
              await createMut.mutateAsync(data)
              setCreating(false)
            }}
            onCancel={() => setCreating(false)}
            loading={createMut.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null) }}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Edit Package</DialogTitle></DialogHeader>
          {editing && (
            <CreditPackageForm
              initial={editing}
              onSubmit={async (data: CreditPackageData) => {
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
          <DialogHeader><DialogTitle>Delete Package</DialogTitle></DialogHeader>
          <p className="text-sm text-textSecondary">
            Delete <strong className="text-textPrimary">{deleting?.productId}</strong>? This cannot be undone.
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
