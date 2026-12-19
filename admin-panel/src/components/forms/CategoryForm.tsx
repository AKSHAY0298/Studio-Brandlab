import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Category, CategoryData } from '@/types/category'
import { STUDIO_DOMAINS } from '@/types/domain'

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(80),
  emoji: z.string().max(10).optional().default(''),
  subtitle: z.string().min(1, 'Subtitle is required').max(120),
  order: z.coerce.number().int().min(0),
  isActive: z.boolean(),
  domain: z.enum(['headshot', 'ad', 'ugc', 'chat']),
})

type FormValues = z.infer<typeof schema>

interface CategoryFormProps {
  initial?: Category
  onSubmit: (data: CategoryData) => Promise<void>
  onCancel?: () => void
  loading?: boolean
}

export function CategoryForm({ initial, onSubmit, onCancel, loading }: CategoryFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? {
          name: initial.name,
          emoji: initial.emoji ?? '',
          subtitle: initial.subtitle,
          order: initial.order,
          isActive: initial.isActive,
          domain: initial.domain ?? 'headshot',
        }
      : { name: '', emoji: '', subtitle: '', order: 0, isActive: true, domain: 'headshot' },
  })

  const isActive = watch('isActive')

  const handleFormSubmit = async (values: FormValues) => {
    await onSubmit({ ...values, emoji: values.emoji ?? '' })
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Domain</Label>
        <Controller
          name="domain"
          control={control}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STUDIO_DOMAINS.map((d) => (
                  <SelectItem key={d.value} value={d.value}>
                    {d.emoji} {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.domain && <p className="text-xs text-danger">{errors.domain.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" placeholder="Portraits" {...register('name')} />
          {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="emoji">
            Emoji <span className="text-textSecondary font-normal">(optional)</span>
          </Label>
          <Input id="emoji" placeholder="🎨" {...register('emoji')} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="subtitle">Subtitle</Label>
        <Input id="subtitle" placeholder="Cinematic & moody" {...register('subtitle')} />
        {errors.subtitle && <p className="text-xs text-danger">{errors.subtitle.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="order">Order</Label>
        <Input id="order" type="number" min={0} {...register('order')} />
        {errors.order && <p className="text-xs text-danger">{errors.order.message}</p>}
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="isActive"
          checked={isActive}
          onCheckedChange={(v) => setValue('isActive', v)}
        />
        <Label htmlFor="isActive">Active</Label>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving…' : initial ? 'Save Changes' : 'Create Category'}
        </Button>
      </div>
    </form>
  )
}
