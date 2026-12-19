export interface CreditPackageData {
  productId: string
  credits: number
  bonus: number
  priceInr: number
  badge?: string
  isPopular: boolean
  isBestValue: boolean
  order: number
  isActive: boolean
}

export interface CreditPackage extends CreditPackageData {
  id: string
}
