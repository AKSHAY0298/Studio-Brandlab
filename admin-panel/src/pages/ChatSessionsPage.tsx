import { useCallback, useEffect, useState } from 'react'
import {
  collectionGroup,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  collection,
  doc,
  writeBatch,
  type DocumentSnapshot,
  type QueryConstraint,
} from 'firebase/firestore'
import { Trash2, MessageSquare } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { db } from '@/lib/firebase'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatTs } from '@/utils/timestamp'
import type { ChatSession } from '@/types/chat'

const PAGE_SIZE = 50

export default function ChatSessionsPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [page, setPage] = useState(0)
  const [cursors, setCursors] = useState<(DocumentSnapshot | null)[]>([null])
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null)
  const [deleting, setDeleting] = useState<ChatSession | null>(null)

  const fetchPage = useCallback(async (cursor: DocumentSnapshot | null) => {
    setLoading(true)
    const constraints: QueryConstraint[] = [orderBy('updatedAt', 'desc'), limit(PAGE_SIZE + 1)]
    if (cursor) constraints.push(startAfter(cursor))
    const q = query(collectionGroup(db, 'chatSessions'), ...constraints)
    const snap = await getDocs(q)
    const docs = snap.docs.slice(0, PAGE_SIZE).map((d) => ({
      id: d.id,
      userId: d.ref.parent.parent?.id ?? '',
      ...d.data(),
    } as ChatSession))
    setHasMore(snap.docs.length > PAGE_SIZE)
    setLastDoc(snap.docs[PAGE_SIZE - 1] ?? null)
    setSessions(docs)
    setLoading(false)
  }, [])

  useEffect(() => { fetchPage(null) }, [fetchPage])

  const goNext = async () => {
    if (!hasMore || !lastDoc) return
    const newPage = page + 1
    const newCursors = [...cursors]
    if (newCursors.length <= newPage) newCursors.push(lastDoc)
    setCursors(newCursors)
    setPage(newPage)
    await fetchPage(lastDoc)
  }

  const goPrev = async () => {
    if (page === 0) return
    const newPage = page - 1
    setPage(newPage)
    await fetchPage(cursors[newPage] ?? null)
  }

  const deleteMut = useMutation({
    mutationFn: async ({ userId, sessionId }: { userId: string; sessionId: string }) => {
      // Delete messages subcollection first
      const msgSnap = await getDocs(collection(db, 'users', userId, 'chatSessions', sessionId, 'messages'))
      const batch = writeBatch(db)
      msgSnap.docs.forEach((d) => batch.delete(d.ref))
      batch.delete(doc(db, 'users', userId, 'chatSessions', sessionId))
      await batch.commit()
    },
    onSuccess: () => {
      toast.success('Session deleted')
      setDeleting(null)
      fetchPage(cursors[page] ?? null)
    },
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })

  const columns: ColumnDef<ChatSession>[] = [
    {
      id: 'icon',
      header: '',
      size: 40,
      cell: () => <MessageSquare className="h-4 w-4 text-textSecondary" />,
    },
    {
      accessorKey: 'title',
      header: 'Title',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-textPrimary line-clamp-1">{row.original.title}</p>
          {row.original.lastMessage && (
            <p className="text-xs text-textSecondary line-clamp-1">{row.original.lastMessage}</p>
          )}
        </div>
      ),
    },
    {
      id: 'userId',
      header: 'User ID',
      cell: ({ row }) => <span className="text-xs text-textSecondary font-mono">{row.original.userId}</span>,
    },
    {
      accessorKey: 'messageCount',
      header: 'Messages',
      cell: ({ row }) => <span className="text-textSecondary">{row.original.messageCount}</span>,
    },
    {
      id: 'updatedAt',
      header: 'Last Active',
      cell: ({ row }) => <span className="text-xs text-textSecondary">{formatTs(row.original.updatedAt)}</span>,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <Button variant="ghost" size="icon" onClick={() => setDeleting(row.original)}>
          <Trash2 className="h-3.5 w-3.5 text-danger" />
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-textPrimary">Chat Sessions</h2>
        <p className="text-sm text-textSecondary mt-0.5">All users · Page {page + 1}</p>
      </div>

      <DataTable
        columns={columns}
        data={sessions}
        loading={loading}
        hasMore={hasMore}
        hasPrev={page > 0}
        onNext={goNext}
        onPrev={goPrev}
        emptyMessage="No chat sessions."
      />

      <Dialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Chat Session</DialogTitle></DialogHeader>
          <p className="text-sm text-textSecondary">
            Delete <strong className="text-textPrimary">{deleting?.title}</strong> and all its messages?
            This cannot be undone.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteMut.isPending}
              onClick={() => {
                if (!deleting) return
                deleteMut.mutate({ userId: deleting.userId, sessionId: deleting.id })
              }}
            >
              {deleteMut.isPending ? 'Deleting…' : 'Delete Session'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

