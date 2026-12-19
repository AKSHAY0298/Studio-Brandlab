import { useEffect, useState } from 'react'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Generation } from '@/types/generation'

const HISTORY_LIMIT = 100

export function useGenerations(uid: string | null | undefined) {
  const [generations, setGenerations] = useState<Generation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!uid) {
      setGenerations([])
      setLoading(false)
      return
    }
    setLoading(true)
    const q = query(
      collection(db, 'users', uid, 'generations'),
      orderBy('createdAt', 'desc'),
      limit(HISTORY_LIMIT),
    )
    const unsub = onSnapshot(
      q,
      (snap) => {
        setGenerations(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Generation))
        setLoading(false)
      },
      (err) => {
        console.error('users/{uid}/generations snapshot error', err)
        setLoading(false)
      },
    )
    return unsub
  }, [uid])

  return { generations, loading }
}
