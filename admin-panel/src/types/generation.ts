import { Timestamp } from 'firebase/firestore'

export interface GenerationData {
  userId: string
  prompt: string
  imageUrl: string
  thumbnailUrl: string
  model: string
  aspectRatio: string
  resolution?: string
  quality?: string
  referenceImageUrl?: string
  isFavorite: boolean
  chatSessionId?: string
  createdAt: Timestamp
}

export interface Generation extends GenerationData {
  id: string
}
