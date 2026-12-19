import type { StudioDomain } from './domain'

export interface CategoryData {
  name: string
  emoji: string
  subtitle: string
  order: number
  isActive: boolean
  domain?: StudioDomain
}

export interface Category extends CategoryData {
  id: string
}
