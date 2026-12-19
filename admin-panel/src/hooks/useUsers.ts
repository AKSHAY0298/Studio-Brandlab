import { useState, useCallback } from 'react'
import {
  collection,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  doc,
  getDoc,
  runTransaction,
  increment,
  serverTimestamp,
  type DocumentSnapshot,
  type QueryConstraint,
} from 'firebase/firestore'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { db } from '@/lib/firebase'
import type { User } from '@/types/user'
import type { TransactionType } from '@/types/creditTransaction'

const PAGE_SIZE = 50

export function useUsers() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null)
  const [page, setPage] = useState(0)
  const [cursors, setCursors] = useState<(DocumentSnapshot | null)[]>([null])

  const fetchPage = useCallback(async (cursor: DocumentSnapshot | null) => {
    setLoading(true)
    const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc'), limit(PAGE_SIZE + 1)]
    if (cursor) constraints.push(startAfter(cursor))

    const q = query(collection(db, 'users'), ...constraints)
    const snap = await getDocs(q)
    const docs = snap.docs.slice(0, PAGE_SIZE).map((d) => ({ id: d.id, ...d.data() } as User))
    setHasMore(snap.docs.length > PAGE_SIZE)
    setLastDoc(snap.docs[PAGE_SIZE - 1] ?? null)
    setUsers(docs)
    setLoading(false)
  }, [])

  const load = useCallback(() => {
    setPage(0)
    setCursors([null])
    fetchPage(null)
  }, [fetchPage])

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

  return { users, loading, hasMore, page, load, goNext, goPrev }
}

export function useUser(uid: string | undefined) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(false)

  const fetch = useCallback(async () => {
    if (!uid) return
    setLoading(true)
    const snap = await getDoc(doc(db, 'users', uid))
    setUser(snap.exists() ? ({ id: snap.id, ...snap.data() } as User) : null)
    setLoading(false)
  }, [uid])

  return { user, loading, refetch: fetch }
}

export function useAdjustCredits() {
  return useMutation({
    mutationFn: async ({
      uid,
      amount,
      note,
    }: {
      uid: string
      amount: number
      note: string
    }) => {
      await runTransaction(db, async (txn) => {
        const userRef = doc(db, 'users', uid)
        const userSnap = await txn.get(userRef)
        if (!userSnap.exists()) throw new Error('User not found')

        txn.update(userRef, { credits: increment(amount), updatedAt: serverTimestamp() })

        const txnType: TransactionType = 'custom'
        const txnRef = doc(collection(db, 'users', uid, 'transactions'))
        txn.set(txnRef, {
          type: txnType,
          credits: Math.abs(amount),
          note,
          timestamp: serverTimestamp(),
        })
      })
    },
    onSuccess: () => toast.success('Credits adjusted and ledger updated'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

