import { useEffect } from 'react'
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { db } from '@/lib/firebase'
import type { ApiModelConfig, ApiModelConfigData } from '@/types/apiModelConfig'

const QK = ['api_models'] as const

export function useApiModels() {
  const qc = useQueryClient()

  useEffect(() => {
    const q = query(collection(db, 'api_models'), orderBy('order', 'asc'))
    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ApiModelConfig))
        qc.setQueryData(QK, data)
      },
      (err) => console.error('api_models snapshot error', err),
    )
    return unsub
  }, [qc])

  return useQuery<ApiModelConfig[]>({
    queryKey: QK,
    queryFn: () => [],
    staleTime: Infinity,
  })
}

export function useCreateApiModel() {
  return useMutation({
    mutationFn: async (data: Omit<ApiModelConfigData, 'updatedAt'>) => {
      const ref = await addDoc(collection(db, 'api_models'), {
        ...data,
        updatedAt: serverTimestamp(),
      })
      return ref.id
    },
    onSuccess: () => toast.success('API model created'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

export function useUpdateApiModel() {
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string
      data: Partial<Omit<ApiModelConfigData, 'updatedAt'>>
    }) => {
      await updateDoc(doc(db, 'api_models', id), { ...data, updatedAt: serverTimestamp() })
    },
    onSuccess: () => toast.success('API model updated'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}

export function useDeleteApiModel() {
  return useMutation({
    mutationFn: async (id: string) => {
      await deleteDoc(doc(db, 'api_models', id))
    },
    onSuccess: () => toast.success('API model deleted'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}
