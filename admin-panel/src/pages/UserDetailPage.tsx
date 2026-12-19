import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ChevronLeft, User, CreditCard, Image, Clock } from 'lucide-react'
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { db } from '@/lib/firebase'
import { useUser, useAdjustCredits } from '@/hooks/useUsers'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatTs } from '@/utils/timestamp'
import type { CreditTransaction } from '@/types/creditTransaction'
import type { Generation } from '@/types/generation'

const adjustSchema = z.object({
  amount: z.coerce.number().int().refine((n) => n !== 0, 'Amount cannot be zero'),
  note: z.string().min(1, 'Note is required'),
})
type AdjustValues = z.infer<typeof adjustSchema>

export default function UserDetailPage() {
  const { uid } = useParams<{ uid: string }>()
  const navigate = useNavigate()
  const { user, loading, refetch } = useUser(uid)
  const adjustMut = useAdjustCredits()
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [transactions, setTransactions] = useState<CreditTransaction[]>([])
  const [generations, setGenerations] = useState<Generation[]>([])
  const [txnLoading, setTxnLoading] = useState(true)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<AdjustValues>({
    resolver: zodResolver(adjustSchema),
    defaultValues: { amount: 0, note: '' },
  })

  useEffect(() => {
    if (uid) {
      refetch()
      loadSubcollections(uid)
    }
  }, [uid])

  const loadSubcollections = async (userId: string) => {
    setTxnLoading(true)
    const [txnSnap, genSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', userId, 'transactions'), orderBy('timestamp', 'desc'), limit(20))),
      getDocs(query(collection(db, 'users', userId, 'generations'), orderBy('createdAt', 'desc'), limit(12))),
    ])
    setTransactions(txnSnap.docs.map((d) => ({ id: d.id, userId, ...d.data() } as CreditTransaction)))
    setGenerations(genSnap.docs.map((d) => ({ id: d.id, userId, ...d.data() } as Generation)))
    setTxnLoading(false)
  }

  const onAdjust = async (values: AdjustValues) => {
    if (!uid) return
    await adjustMut.mutateAsync({ uid, amount: values.amount, note: values.note })
    setAdjustOpen(false)
    reset()
    await refetch()
    if (uid) loadSubcollections(uid)
  }

  if (loading) {
    return (
      <div className="space-y-4 max-w-4xl">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="text-center py-20">
        <p className="text-textSecondary">User not found.</p>
        <Button variant="ghost" className="mt-4" onClick={() => navigate('/users')}>Back to users</Button>
      </div>
    )
  }

  const txnTypeBadge = (type: string) => {
    const map: Record<string, 'success' | 'danger' | 'default' | 'warning' | 'secondary' | 'accent'> = {
      purchase: 'success',
      spend: 'danger',
      bonus: 'accent',
      refund: 'warning',
      custom: 'secondary',
    }
    return <Badge variant={map[type] ?? 'secondary'}>{type}</Badge>
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/users')}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-xl font-bold text-textPrimary">{user.displayName || user.email}</h2>
      </div>

      {/* Profile card */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-5">
            <div className="h-16 w-16 rounded-2xl bg-gradient-primary flex items-center justify-center overflow-hidden shrink-0">
              {user.photoUrl ? (
                <img src={user.photoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <User className="h-8 w-8 text-white" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-lg font-semibold text-textPrimary">{user.displayName || '(no name)'}</p>
              <p className="text-sm text-textSecondary">{user.email}</p>
              <p className="text-xs text-textSecondary mt-1">UID: {user.uid}</p>
              <p className="text-xs text-textSecondary">Joined: {formatTs(user.createdAt)}</p>
            </div>
            <Button onClick={() => setAdjustOpen(true)}>
              <CreditCard className="h-4 w-4 mr-2" /> Adjust Credits
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
            {[
              { label: 'Balance', value: user.credits, color: 'text-accent' },
              { label: 'Purchased', value: user.totalCreditsPurchased, color: 'text-success' },
              { label: 'Spent', value: user.totalCreditsSpent, color: 'text-danger' },
              { label: 'Generations', value: user.totalGenerations, color: 'text-primary' },
            ].map(({ label, value, color }) => (
              <div key={label} className="rounded-xl bg-surfaceDark2 p-3 text-center">
                <p className={`text-xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-textSecondary mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Generations preview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Image className="h-4 w-4" /> Recent Generations
          </CardTitle>
        </CardHeader>
        <CardContent>
          {txnLoading ? (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-xl" />)}
            </div>
          ) : generations.length === 0 ? (
            <p className="text-sm text-textSecondary">No generations yet.</p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {generations.map((g) => (
                <img
                  key={g.id}
                  src={g.thumbnailUrl || g.imageUrl}
                  alt=""
                  className="aspect-square w-full rounded-xl object-cover"
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transaction ledger */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4" /> Transaction Ledger (last 20)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {txnLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-textSecondary">No transactions.</p>
          ) : (
            <div className="space-y-1.5">
              {transactions.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-xl bg-surfaceDark2 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    {txnTypeBadge(t.type)}
                    <span className="text-sm text-textSecondary">{t.note ?? t.productId ?? t.modelUsed ?? '—'}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className={t.type === 'spend' ? 'text-danger' : 'text-success'}>
                      {t.type === 'spend' ? '-' : '+'}{t.credits}
                    </span>
                    <span className="text-xs text-textSecondary">{formatTs(t.timestamp, 'dd MMM, HH:mm')}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Credit adjustment dialog */}
      <Dialog open={adjustOpen} onOpenChange={(open) => { setAdjustOpen(open); if (!open) reset() }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adjust Credits</DialogTitle></DialogHeader>
          <p className="text-sm text-textSecondary">
            Current balance: <strong className="text-accent">{user.credits}</strong>
          </p>
          <form onSubmit={handleSubmit(onAdjust)} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount (positive = add, negative = deduct)</Label>
              <Input id="amount" type="number" placeholder="e.g. 50 or -20" {...register('amount')} />
              {errors.amount && <p className="text-xs text-danger">{errors.amount.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note">Note (required for audit trail)</Label>
              <Textarea id="note" rows={2} placeholder="Reason for adjustment…" {...register('note')} />
              {errors.note && <p className="text-xs text-danger">{errors.note.message}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setAdjustOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={adjustMut.isPending}>
                {adjustMut.isPending ? 'Saving…' : 'Apply Adjustment'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
