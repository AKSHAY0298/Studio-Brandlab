import { useState, useCallback } from 'react'
import {
  collectionGroup,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  doc,
  deleteDoc,
  type DocumentSnapshot,
  type QueryConstraint,
} from 'firebase/firestore'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { db } from '@/lib/firebase'
import type { Generation } from '@/types/generation'

const PAGE_SIZE = 50

export function useGenerations() {
  const [generations, setGenerations] = useState<Generation[]>([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null)
  const [page, setPage] = useState(0)
  const [cursors, setCursors] = useState<(DocumentSnapshot | null)[]>([null])

  const fetchPage = useCallback(async (cursor: DocumentSnapshot | null) => {
    setLoading(true)
    const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc'), limit(PAGE_SIZE + 1)]
    if (cursor) constraints.push(startAfter(cursor))

    const q = query(collectionGroup(db, 'generations'), ...constraints)
    const snap = await getDocs(q)

    const docs = snap.docs.slice(0, PAGE_SIZE).map((d) => ({
      id: d.id,
      userId: d.ref.parent.parent?.id ?? '',
      ...d.data(),
    } as Generation))

    setHasMore(snap.docs.length > PAGE_SIZE)
    setLastDoc(snap.docs[PAGE_SIZE - 1] ?? null)
    setGenerations(docs)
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

  return { generations, loading, hasMore, page, load, goNext, goPrev }
}

export function useDeleteGeneration() {
  return useMutation({
    mutationFn: async ({ uid, genId }: { uid: string; genId: string }) => {
      await deleteDoc(doc(db, 'users', uid, 'generations', genId))
    },
    onSuccess: () => toast.success('Generation deleted'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}
