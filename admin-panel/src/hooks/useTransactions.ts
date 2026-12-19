import { useState, useCallback } from 'react'
import {
  collectionGroup,
  query,
  orderBy,
  limit,
  startAfter,
  where,
  getDocs,
  type DocumentSnapshot,
  type QueryConstraint,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { CreditTransaction, TransactionType } from '@/types/creditTransaction'
import { daysAgoTimestamp } from '@/utils/timestamp'

const PAGE_SIZE = 50

export interface TransactionFilters {
  type?: TransactionType
  gateway?: string
  daysBack?: number
}

export function useTransactions(filters: TransactionFilters = {}) {
  const [transactions, setTransactions] = useState<CreditTransaction[]>([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null)
  const [page, setPage] = useState(0)
  const [cursors, setCursors] = useState<(DocumentSnapshot | null)[]>([null])

  const fetchPage = useCallback(
    async (cursor: DocumentSnapshot | null) => {
      setLoading(true)
      const constraints: QueryConstraint[] = [orderBy('timestamp', 'desc'), limit(PAGE_SIZE + 1)]

      if (filters.type) constraints.push(where('type', '==', filters.type))
      if (filters.gateway) constraints.push(where('gateway', '==', filters.gateway))
      if (filters.daysBack) constraints.push(where('timestamp', '>=', daysAgoTimestamp(filters.daysBack)))
      if (cursor) constraints.push(startAfter(cursor))

      const q = query(collectionGroup(db, 'transactions'), ...constraints)
      const snap = await getDocs(q)

      const docs = snap.docs.slice(0, PAGE_SIZE).map((d) => ({
        id: d.id,
        userId: d.ref.parent.parent?.id ?? '',
        ...d.data(),
      } as CreditTransaction))

      setHasMore(snap.docs.length > PAGE_SIZE)
      setLastDoc(snap.docs[PAGE_SIZE - 1] ?? null)
      setTransactions(docs)
      setLoading(false)
    },
    [filters.type, filters.gateway, filters.daysBack],
  )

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

  return { transactions, loading, hasMore, page, load, goNext, goPrev }
}
