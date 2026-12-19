import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { CreditPackage, CreditPackageData } from '@/types/creditPackage'

const schema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  credits: z.coerce.number().int().positive(),
  bonus: z.coerce.number().int().min(0),
  priceInr: z.coerce.number().positive(),
  badge: z.string().optional(),
  isPopular: z.boolean(),
  isBestValue: z.boolean(),
  order: z.coerce.number().int().min(0),
  isActive: z.boolean(),
})

type FormValues = z.infer<typeof schema>

interface CreditPackageFormProps {
  initial?: CreditPackage
  onSubmit: (data: CreditPackageData) => Promise<void>
  onCancel?: () => void
  loading?: boolean
}

export function CreditPackageForm({ initial, onSubmit, onCancel, loading }: CreditPackageFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? { ...initial }
      : { productId: '', credits: 100, bonus: 0, priceInr: 99, badge: '', isPopular: false, isBestValue: false, order: 0, isActive: true },
  })

  const [isPopular, isBestValue, isActive] = watch(['isPopular', 'isBestValue', 'isActive'])

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="productId">Product ID (Play Store SKU)</Label>
        <Input
          id="productId"
          placeholder="com.brandstudio.credits_100"
          {...register('productId')}
          disabled={!!initial}
        />
        {errors.productId && <p className="text-xs text-danger">{errors.productId.message}</p>}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="credits">Base Credits</Label>
          <Input id="credits" type="number" min={1} {...register('credits')} />
          {errors.credits && <p className="text-xs text-danger">{errors.credits.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bonus">Bonus Credits</Label>
          <Input id="bonus" type="number" min={0} {...register('bonus')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="priceInr">Price (INR)</Label>
          <Input id="priceInr" type="number" min={0} step="0.01" {...register('priceInr')} />
          {errors.priceInr && <p className="text-xs text-danger">{errors.priceInr.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="badge">Badge (optional)</Label>
          <Input id="badge" placeholder="Most Popular" {...register('badge')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="order">Order</Label>
          <Input id="order" type="number" min={0} {...register('order')} />
        </div>
      </div>

      <div className="flex flex-wrap gap-6">
        <div className="flex items-center gap-2">
          <Switch id="isPopular" checked={isPopular} onCheckedChange={(v) => setValue('isPopular', v)} />
          <Label htmlFor="isPopular">Is Popular</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="isBestValue" checked={isBestValue} onCheckedChange={(v) => setValue('isBestValue', v)} />
          <Label htmlFor="isBestValue">Best Value</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="isActive" checked={isActive} onCheckedChange={(v) => setValue('isActive', v)} />
          <Label htmlFor="isActive">Active</Label>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving…' : initial ? 'Save Changes' : 'Create Package'}
        </Button>
      </div>
    </form>
  )
}
