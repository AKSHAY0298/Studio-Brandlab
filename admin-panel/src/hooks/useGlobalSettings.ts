import { useEffect } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { db } from '@/lib/firebase'
import { DEFAULT_SETTINGS, type GlobalSettings } from '@/types/settings'

const QK = ['settings', 'global'] as const

export function useGlobalSettings() {
  const qc = useQueryClient()

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'global'),
      (snap) => {
        if (!snap.exists()) {
          qc.setQueryData(QK, DEFAULT_SETTINGS)
          return
        }
        const data = snap.data() as Partial<GlobalSettings>
        qc.setQueryData(QK, { ...DEFAULT_SETTINGS, ...data })
      },
      (err) => console.error('settings/global snapshot error', err),
    )
    return unsub
  }, [qc])

  return useQuery<GlobalSettings>({
    queryKey: QK,
    queryFn: () => DEFAULT_SETTINGS,
    staleTime: Infinity,
  })
}

export function useUpdateGlobalSettings() {
  return useMutation({
    mutationFn: async (data: Partial<GlobalSettings>) => {
      await setDoc(doc(db, 'settings', 'global'), data, { merge: true })
    },
    onSuccess: () => toast.success('Settings updated'),
    onError: (e) => toast.error(`Failed: ${(e as Error).message}`),
  })
}
