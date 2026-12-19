import { Timestamp } from 'firebase/firestore'

export interface PromptData {
  title: string
  description: string
  prompt: string
  categoryId: string
  imageUrl: string
  thumbnailUrl: string
  tags: string[]
  viewCount: number
  likeCount: number
  useCount: number
  isActive: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Prompt extends PromptData {
  id: string
}
