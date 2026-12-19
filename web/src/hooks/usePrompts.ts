import { useQuery } from '@tanstack/react-query'
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  type QueryConstraint,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Prompt } from '@/types/prompt'

const DEFAULT_LIMIT = 24

export interface UsePromptsOptions {
  categoryId?: string | null
  limit?: number
}

export function usePrompts({ categoryId, limit: lim = DEFAULT_LIMIT }: UsePromptsOptions = {}) {
  return useQuery<Prompt[]>({
    queryKey: ['prompts', 'active', categoryId ?? 'all', lim],
    queryFn: async () => {
      const constraints: QueryConstraint[] = [where('isActive', '==', true)]
      if (categoryId) constraints.push(where('categoryId', '==', categoryId))
      constraints.push(orderBy('useCount', 'desc'))
      constraints.push(limit(lim))
      const q = query(collection(db, 'prompts'), ...constraints)
      const snap = await getDocs(q)
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Prompt)
    },
  })
}
