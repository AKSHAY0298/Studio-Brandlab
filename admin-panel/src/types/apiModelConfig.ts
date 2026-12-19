import { Timestamp } from 'firebase/firestore'
import type { StudioDomain } from './domain'

export type ModelType = 't2i' | 'i2i' | 'i2v' | 't2t'

export interface ApiModelConfigData {
  displayName: string
  groupName: string
  subtitle: string
  badge: string
  colorHex: string
  modelKey: string
  createTaskUrl: string
  pollUrl: string
  apiKeyEnvVar: string
  aspectRatios: string[]
  hasQuality: boolean
  qualityOptions: string[]
  defaultQuality?: string
  hasNsfwChecker: boolean
  nsfwCheckerDefault: boolean
  credits: string
  creditsNum?: number
  creditsByQuality?: Record<string, number>
  eta: string
  isActive: boolean
  order: number
  modelType: ModelType
  requiresImage: boolean
  imageInputField?: string
  domain?: StudioDomain
  updatedAt: Timestamp
}

export interface ApiModelConfig extends ApiModelConfigData {
  id: string
}
