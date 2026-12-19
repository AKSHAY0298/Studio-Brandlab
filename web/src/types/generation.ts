import { Timestamp } from 'firebase/firestore'

export interface GenerationData {
  userId: string
  prompt: string
  imageUrl: string
  thumbnailUrl: string
  model: string
  aspectRatio: string
  quality?: string
  referenceImageUrl?: string
  isFavorite: boolean
  createdAt: Timestamp
}

export interface Generation extends GenerationData {
  id: string
}
