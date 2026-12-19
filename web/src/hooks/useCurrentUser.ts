import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { useAuth } from '@/hooks/useAuth'
import type { User } from '@/types/user'

export function useCurrentUser() {
  const { user: fbUser, loading: authLoading } = useAuth()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (authLoading) return
    if (!fbUser) {
      setUser(null)
      setLoading(false)
      return
    }
    const unsub = onSnapshot(
      doc(db, 'users', fbUser.uid),
      (snap) => {
        setUser(snap.exists() ? ({ id: snap.id, ...snap.data() } as User) : null)
        setLoading(false)
      },
      (err) => {
        console.error('users/{uid} snapshot error', err)
        setLoading(false)
      },
    )
    return unsub
  }, [fbUser, authLoading])

  return { user, loading: loading || authLoading }
}
