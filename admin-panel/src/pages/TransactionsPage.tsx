import { useEffect, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { DataTable } from '@/components/tables/DataTable'
import { useTransactions, type TransactionFilters } from '@/hooks/useTransactions'
import type { CreditTransaction, TransactionType } from '@/types/creditTransaction'
import { formatTs } from '@/utils/timestamp'

const TYPE_BADGE: Record<TransactionType, 'success' | 'danger' | 'default' | 'warning' | 'secondary'> = {
  purchase: 'success',
  spend: 'danger',
  bonus: 'default',
  refund: 'warning',
  custom: 'secondary',
}

export default function TransactionsPage() {
  const [filters, setFilters] = useState<TransactionFilters>({ daysBack: 30 })
  const { transactions, loading, hasMore, page, load, goNext, goPrev } = useTransactions(filters)

  useEffect(() => { load() }, [load])

  const totalRevenue = transactions
    .filter((t) => t.type === 'purchase')
    .reduce((acc, t) => acc + (t.amount ?? 0), 0)

  const columns: ColumnDef<CreditTransaction>[] = [
    {
      id: 'type',
      header: 'Type',
      cell: ({ row }) => (
        <Badge variant={TYPE_BADGE[row.original.type] ?? 'secondary'}>{row.original.type}</Badge>
      ),
    },
    {
      id: 'userId',
      header: 'User ID',
      cell: ({ row }) => (
        <span className="text-xs font-mono text-textSecondary">{row.original.userId}</span>
      ),
    },
    {
      accessorKey: 'credits',
      header: 'Credits',
      cell: ({ row }) => (
        <span className={row.original.type === 'spend' ? 'text-danger font-medium' : 'text-success font-medium'}>
          {row.original.type === 'spend' ? '-' : '+'}{row.original.credits}
        </span>
      ),
    },
    {
      id: 'amount',
      header: 'Amount (₹)',
      cell: ({ row }) => (
        <span className="text-textSecondary">
          {row.original.amount != null ? `₹${row.original.amount}` : '—'}
        </span>
      ),
    },
    {
      id: 'gateway',
      header: 'Gateway',
      cell: ({ row }) => (
        <span className="text-xs text-textSecondary">{row.original.gateway ?? '—'}</span>
      ),
    },
    {
      id: 'product',
      header: 'Product / Note',
      cell: ({ row }) => (
        <span className="text-xs text-textSecondary max-w-[160px] line-clamp-1">
          {row.original.productId ?? row.original.note ?? row.original.modelUsed ?? '—'}
        </span>
      ),
    },
    {
      id: 'timestamp',
      header: 'Date',
      cell: ({ row }) => (
        <span className="text-xs text-textSecondary">{formatTs(row.original.timestamp)}</span>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-textPrimary">Transactions</h2>
          <p className="text-sm text-textSecondary mt-0.5">Revenue ledger · Page {page + 1}</p>
        </div>
      </div>

      {/* Summary card */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="py-4 px-5">
            <p className="text-xs text-textSecondary">Revenue (visible)</p>
            <p className="text-2xl font-bold text-success mt-1">₹{totalRevenue.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 px-5">
            <p className="text-xs text-textSecondary">Purchase txns</p>
            <p className="text-2xl font-bold text-textPrimary mt-1">
              {transactions.filter((t) => t.type === 'purchase').length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 px-5">
            <p className="text-xs text-textSecondary">Total shown</p>
            <p className="text-2xl font-bold text-textPrimary mt-1">{transactions.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Select
          value={filters.type ?? 'all'}
          onValueChange={(v) => setFilters((f) => ({ ...f, type: v === 'all' ? undefined : v as TransactionType }))}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="purchase">Purchase</SelectItem>
            <SelectItem value="spend">Spend</SelectItem>
            <SelectItem value="bonus">Bonus</SelectItem>
            <SelectItem value="refund">Refund</SelectItem>
            <SelectItem value="custom">Custom</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={String(filters.daysBack ?? 30)}
          onValueChange={(v) => setFilters((f) => ({ ...f, daysBack: Number(v) }))}
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
            <SelectItem value="365">Last year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={transactions}
        loading={loading}
        hasMore={hasMore}
        hasPrev={page > 0}
        onNext={goNext}
        onPrev={goPrev}
        emptyMessage="No transactions found."
      />
    </div>
  )
}
