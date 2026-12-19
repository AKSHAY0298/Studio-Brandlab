import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { useUsers } from '@/hooks/useUsers'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { User } from 'lucide-react'
import type { User as UserType } from '@/types/user'
import { formatTs } from '@/utils/timestamp'

export default function UsersPage() {
  const navigate = useNavigate()
  const { users, loading, hasMore, page, load, goNext, goPrev } = useUsers()

  useEffect(() => { load() }, [load])

  const columns: ColumnDef<UserType>[] = [
    {
      id: 'avatar',
      header: '',
      cell: ({ row }) => (
        <div className="h-8 w-8 rounded-full bg-gradient-primary flex items-center justify-center overflow-hidden">
          {row.original.photoUrl ? (
            <img src={row.original.photoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <User className="h-4 w-4 text-white" />
          )}
        </div>
      ),
      size: 48,
    },
    {
      id: 'name',
      header: 'User',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-textPrimary">{row.original.displayName || '(no name)'}</p>
          <p className="text-xs text-textSecondary">{row.original.email}</p>
        </div>
      ),
    },
    {
      accessorKey: 'credits',
      header: 'Credits',
      cell: ({ row }) => <span className="font-medium text-accent">{row.original.credits}</span>,
    },
    {
      accessorKey: 'totalGenerations',
      header: 'Generations',
      cell: ({ row }) => <span className="text-textSecondary">{row.original.totalGenerations}</span>,
    },
    {
      accessorKey: 'totalCreditsPurchased',
      header: 'Purchased',
      cell: ({ row }) => <span className="text-textSecondary">{row.original.totalCreditsPurchased}</span>,
    },
    {
      id: 'joined',
      header: 'Joined',
      cell: ({ row }) => <span className="text-xs text-textSecondary">{formatTs(row.original.createdAt, 'dd MMM yyyy')}</span>,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => navigate(`/users/${row.original.uid}`)}>
          View
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-textPrimary">Users</h2>
          <p className="text-sm text-textSecondary mt-0.5">Page {page + 1}</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        hasMore={hasMore}
        hasPrev={page > 0}
        onNext={goNext}
        onPrev={goPrev}
        emptyMessage="No users found."
      />
    </div>
  )
}
