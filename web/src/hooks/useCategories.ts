import { useQuery } from '@tanstack/react-query'
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Category } from '@/types/category'

export function useCategories() {
  return useQuery<Category[]>({
    queryKey: ['categories', 'active'],
    queryFn: async () => {
      const q = query(
        collection(db, 'categories'),
        where('isActive', '==', true),
        orderBy('order', 'asc'),
      )
      const snap = await getDocs(q)
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Category)
    },
  })
}
