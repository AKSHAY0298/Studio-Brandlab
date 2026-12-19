import { useQuery } from '@tanstack/react-query'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { DEFAULT_SETTINGS, type GlobalSettings } from '@/types/settings'

export function useSettings() {
  return useQuery<GlobalSettings>({
    queryKey: ['settings', 'global'],
    queryFn: async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'global'))
        if (!snap.exists()) return DEFAULT_SETTINGS
        const data = snap.data() as Partial<GlobalSettings>
        return { ...DEFAULT_SETTINGS, ...data }
      } catch (err) {
        // Settings doc may not be readable yet (rules not deployed).
        // Fall back silently — defaults are safe.
        console.warn('settings/global read failed; using defaults', err)
        return DEFAULT_SETTINGS
      }
    },
    staleTime: 5 * 60_000,
  })
}
