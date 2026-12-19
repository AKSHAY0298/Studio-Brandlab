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
} from 'firebase/firestore'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { db } from '@/lib/firebase'
import type { CreditPackage, CreditPackageData } from '@/types/creditPackage'

const QK = ['credit_packages'] as const

export function useCreditPackages() {
  const qc = useQueryClient()

  useEffect(() => {
    const q = query(collection(db, 'credit_packages'), orderBy('order', 'asc'))
    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as CreditPackage))
        qc.setQueryData(QK, data)
      },
      (err) => console.error('credit_packages snapshot error', err),
    )
    return unsub
  }, [qc])

  return useQuery<CreditPackage[]>({
    queryKey: QK,
    queryFn: () => [],
    staleTime: Infinity,
  })
}

export function useCreateCreditPackage() {
  return useMutation({
    mutationFn: async (data: CreditPackageData) => {
      // Doc ID = productId by convention
      await setDoc(doc(db, 'credit_packages', data.productId), data)
    },
    onSuccess: () => toast.success('Credit package created'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

export function useUpdateCreditPackage() {
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CreditPackageData> }) => {
      await updateDoc(doc(db, 'credit_packages', id), data)
    },
    onSuccess: () => toast.success('Credit package updated'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

export function useDeleteCreditPackage() {
  return useMutation({
    mutationFn: async (id: string) => {
      await deleteDoc(doc(db, 'credit_packages', id))
    },
    onSuccess: () => toast.success('Credit package deleted'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}
