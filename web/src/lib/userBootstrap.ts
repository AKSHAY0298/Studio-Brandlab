import {
  collection,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore'
import type { User as FirebaseUser } from 'firebase/auth'
import { db } from './firebase'
import { DEFAULT_SETTINGS, type GlobalSettings } from '@/types/settings'

async function readSettings(): Promise<GlobalSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'global'))
    if (!snap.exists()) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<GlobalSettings>) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

/**
 * Ensure a users/{uid} document exists for the signed-in Firebase user.
 * On first creation, grants the welcome bonus credits configured in settings/global
 * and writes a 'bonus' transaction to users/{uid}/transactions.
 *
 * Idempotent — re-runs are no-ops once the user doc exists.
 */
export async function ensureUserDoc(fbUser: FirebaseUser): Promise<void> {
  const userRef = doc(db, 'users', fbUser.uid)
  const initialSnap = await getDoc(userRef)
  if (initialSnap.exists()) return

  const settings = await readSettings()
  const bonus = Math.max(0, settings.welcomeBonusCredits | 0)

  await runTransaction(db, async (txn) => {
    const userSnap = await txn.get(userRef)
    if (userSnap.exists()) return

    txn.set(userRef, {
      uid: fbUser.uid,
      email: fbUser.email ?? '',
      displayName: fbUser.displayName ?? (fbUser.email?.split('@')[0] ?? 'User'),
      photoUrl: fbUser.photoURL ?? null,
      credits: bonus,
      totalCreditsPurchased: 0,
      totalCreditsSpent: 0,
      totalGenerations: 0,
      totalFavorites: 0,
      welcomeBonusClaimed: bonus > 0,
      deviceIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    if (bonus > 0) {
      const txnRef = doc(collection(db, 'users', fbUser.uid, 'transactions'))
      txn.set(txnRef, {
        type: 'bonus',
        credits: bonus,
        note: 'Welcome bonus',
        timestamp: serverTimestamp(),
      })
    }
  })
}
