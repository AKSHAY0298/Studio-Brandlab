import { Timestamp } from 'firebase/firestore'

export interface UserData {
  uid: string
  email: string
  displayName: string
  photoUrl: string | null
  credits: number
  totalCreditsPurchased: number
  totalCreditsSpent: number
  totalGenerations: number
  totalFavorites: number
  welcomeBonusClaimed: boolean
  deviceIds: string[]
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface User extends UserData {
  id: string
}
