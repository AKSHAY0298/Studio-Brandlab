import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signOut as firebaseSignOut, type User as FirebaseUser } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'

export interface AdminAuthState {
  user: FirebaseUser | null
  isAdmin: boolean
  loading: boolean
}

export const AdminAuthContext = createContext<AdminAuthState & { signOut: () => Promise<void> }>({
  user: null,
  isAdmin: false,
  loading: true,
  signOut: async () => {},
})

export function useAdminAuth() {
  return useContext(AdminAuthContext)
}

export function useAdminAuthProvider(): AdminAuthState & { signOut: () => Promise<void> } {
  const [state, setState] = useState<AdminAuthState>({
    user: null,
    isAdmin: false,
    loading: true,
  })

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ user: null, isAdmin: false, loading: false })
        return
      }

      const adminDoc = await getDoc(doc(db, 'adminpanel', user.uid))
      if (!adminDoc.exists()) {
        await firebaseSignOut(auth)
        setState({ user: null, isAdmin: false, loading: false })
        return
      }

      setState({ user, isAdmin: true, loading: false })
    })
    return unsub
  }, [])

  const signOut = async () => {
    await firebaseSignOut(auth)
    setState({ user: null, isAdmin: false, loading: false })
  }

  return { ...state, signOut }
}
