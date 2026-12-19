import { Timestamp } from 'firebase/firestore'

export type TransactionType = 'purchase' | 'spend' | 'bonus' | 'refund' | 'custom'

export interface CreditTransactionData {
  type: TransactionType
  credits: number
  amount?: number
  currency?: string
  productId?: string
  paymentId?: string
  gateway?: string
  modelUsed?: string
  note?: string
  timestamp: Timestamp
}

export interface CreditTransaction extends CreditTransactionData {
  id: string
  userId: string
}
