import { useEffect } from 'react'
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { db } from '@/lib/firebase'
import type { Category, CategoryData } from '@/types/category'
import { slugify } from '@/utils/image'

const QK = ['categories'] as const

export function useCategories() {
  const qc = useQueryClient()

  useEffect(() => {
    const q = query(collection(db, 'categories'), orderBy('order', 'asc'))
    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Category))
        qc.setQueryData(QK, data)
      },
      (err) => console.error('categories snapshot error', err),
    )
    return unsub
  }, [qc])

  return useQuery<Category[]>({
    queryKey: QK,
    queryFn: () => [],
    staleTime: Infinity,
  })
}

export function useCreateCategory() {
  return useMutation({
    mutationFn: async (data: CategoryData) => {
      const id = slugify(data.name) || `cat-${Date.now()}`
      await setDoc(doc(db, 'categories', id), data)
      return id
    },
    onSuccess: () => toast.success('Category created'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

export function useUpdateCategory() {
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CategoryData> }) => {
      await updateDoc(doc(db, 'categories', id), data)
    },
    onSuccess: () => toast.success('Category updated'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

export function useDeleteCategory() {
  return useMutation({
    mutationFn: async (id: string) => {
      await deleteDoc(doc(db, 'categories', id))
    },
    onSuccess: () => toast.success('Category deleted'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

const DEMO_CATEGORIES: Omit<CategoryData, 'isActive'>[] = [
  { name: 'Professional', emoji: '💼', subtitle: 'Corporate & LinkedIn ready', order: 0 },
  { name: 'Creative', emoji: '🎨', subtitle: 'Bold, artistic styles', order: 1 },
  { name: 'Lifestyle', emoji: '🌿', subtitle: 'Natural & candid', order: 2 },
  { name: 'Cinematic', emoji: '🎬', subtitle: 'Moody, film-like lighting', order: 3 },
  { name: 'E-commerce', emoji: '🛍️', subtitle: 'Clean, product-ready shots', order: 4 },
  { name: 'Social', emoji: '📱', subtitle: 'Optimized for feeds', order: 5 },
]

export function useSeedDemoCategories() {
  return useMutation({
    // Pass the ids that already exist so we never clobber existing categories.
    mutationFn: async (existingIds: string[]) => {
      const batch = writeBatch(db)
      let count = 0
      for (const c of DEMO_CATEGORIES) {
        const id = slugify(c.name)
        if (existingIds.includes(id)) continue
        batch.set(doc(db, 'categories', id), { ...c, isActive: true })
        count++
      }
      if (count > 0) await batch.commit()
      return count
    },
    onSuccess: (count) =>
      toast.success(count > 0 ? `Added ${count} demo categories` : 'Demo categories already exist'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

