import { useEffect, useState, useCallback } from 'react'
import {
  collection,
  query,
  orderBy,
  limit,
  startAfter,
  where,
  onSnapshot,
  getDocs,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  type QueryConstraint,
  type DocumentSnapshot,
} from 'firebase/firestore'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { db } from '@/lib/firebase'
import type { Prompt, PromptData } from '@/types/prompt'

const PAGE_SIZE = 50

export interface PromptFilters {
  categoryId?: string
  isActive?: boolean
  search?: string
}

export function usePrompts(filters: PromptFilters = {}) {
  const [prompts, setPrompts] = useState<Prompt[]>([])
  const [loading, setLoading] = useState(true)
  const [hasMore, setHasMore] = useState(false)
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null)
  const [page, setPage] = useState(0)
  const [cursors, setCursors] = useState<(DocumentSnapshot | null)[]>([null])

  const fetchPage = useCallback(
    async (cursor: DocumentSnapshot | null) => {
      setLoading(true)
      const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc'), limit(PAGE_SIZE + 1)]

      if (filters.categoryId) constraints.push(where('categoryId', '==', filters.categoryId))
      if (filters.isActive !== undefined) constraints.push(where('isActive', '==', filters.isActive))
      if (cursor) constraints.push(startAfter(cursor))

      const q = query(collection(db, 'prompts'), ...constraints)
      const snap = await getDocs(q)

      const docs = snap.docs.slice(0, PAGE_SIZE).map((d) => ({ id: d.id, ...d.data() } as Prompt))
      setHasMore(snap.docs.length > PAGE_SIZE)
      setLastDoc(snap.docs[PAGE_SIZE - 1] ?? null)
      setPrompts(docs)
      setLoading(false)
    },
    [filters.categoryId, filters.isActive],
  )

  useEffect(() => {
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

  return { prompts, loading, hasMore, page, goNext, goPrev, refetch: () => fetchPage(cursors[page] ?? null) }
}

export function usePromptRealtime(id: string) {
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    const unsub = onSnapshot(doc(db, 'prompts', id), (snap) => {
      setPrompt(snap.exists() ? ({ id: snap.id, ...snap.data() } as Prompt) : null)
      setLoading(false)
    })
    return unsub
  }, [id])

  return { prompt, loading }
}

export function useCreatePrompt() {
  return useMutation({
    mutationFn: async (data: Omit<PromptData, 'createdAt' | 'updatedAt' | 'viewCount' | 'likeCount' | 'useCount'>) => {
      const ref = await addDoc(collection(db, 'prompts'), {
        ...data,
        viewCount: 0,
        likeCount: 0,
        useCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      return ref.id
    },
    onSuccess: () => toast.success('Prompt created'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

export function useUpdatePrompt() {
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<PromptData> }) => {
      await updateDoc(doc(db, 'prompts', id), { ...data, updatedAt: serverTimestamp() })
    },
    onSuccess: () => toast.success('Prompt updated'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

export function useDeletePrompt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await deleteDoc(doc(db, 'prompts', id))
    },
    onSuccess: () => {
      toast.success('Prompt deleted')
      qc.invalidateQueries({ queryKey: ['prompts'] })
    },
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}
