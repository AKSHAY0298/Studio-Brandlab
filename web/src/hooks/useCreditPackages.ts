import { useQuery } from '@tanstack/react-query'
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { CreditPackage } from '@/types/creditPackage'

export function useCreditPackages() {
  return useQuery<CreditPackage[]>({
    queryKey: ['credit_packages', 'active'],
    queryFn: async () => {
      const q = query(
        collection(db, 'credit_packages'),
        where('isActive', '==', true),
        orderBy('order', 'asc'),
      )
      const snap = await getDocs(q)
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as CreditPackage)
    },
  })
}
