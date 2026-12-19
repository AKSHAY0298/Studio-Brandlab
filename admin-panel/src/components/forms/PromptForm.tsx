import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ImageDropzone } from '@/components/upload/ImageDropzone'
import { useImageUpload } from '@/hooks/useImageUpload'
import type { Category } from '@/types/category'
import type { Prompt } from '@/types/prompt'

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().min(1, 'Description is required').max(400),
  prompt: z.string().min(1, 'Prompt text is required'),
  categoryId: z.string().min(1, 'Select a category'),
  tags: z.array(z.string()),
  isActive: z.boolean(),
})

type FormValues = z.infer<typeof schema>

interface PromptFormProps {
  initial?: Prompt
  categories: Category[]
  onSubmit: (data: FormValues & { imageUrl: string; thumbnailUrl: string }) => Promise<void>
  onCancel?: () => void
  loading?: boolean
}

export function PromptForm({ initial, categories, onSubmit, onCancel, loading }: PromptFormProps) {
  const [file, setFile] = useState<File | null>(null)
  const [tagInput, setTagInput] = useState('')
  const { upload, progress, uploading, error: uploadError, reset: resetUpload } = useImageUpload()

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? {
          title: initial.title,
          description: initial.description,
          prompt: initial.prompt,
          categoryId: initial.categoryId,
          tags: initial.tags,
          isActive: initial.isActive,
        }
      : { title: '', description: '', prompt: '', categoryId: '', tags: [], isActive: true },
  })

  const tags = watch('tags')
  const isActive = watch('isActive')

  const addTag = () => {
    const t = tagInput.trim()
    if (!t || tags.includes(t)) return
    setValue('tags', [...tags, t])
    setTagInput('')
  }

  const removeTag = (i: number) => setValue('tags', tags.filter((_, idx) => idx !== i))

  const handleFormSubmit = async (values: FormValues) => {
    let imageUrl = initial?.imageUrl ?? ''
    let thumbnailUrl = initial?.thumbnailUrl ?? ''

    if (file) {
      const result = await upload(file)
      imageUrl = result.imageUrl
      thumbnailUrl = result.thumbnailUrl
    } else if (!imageUrl) {
      // Must have an image for new prompts
      return
    }

    await onSubmit({ ...values, imageUrl, thumbnailUrl })
  }

  const needsImage = !initial && !file

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left column */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input placeholder="Cinematic Portrait" {...register('title')} />
            {errors.title && <p className="text-xs text-danger">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea rows={3} placeholder="Short description shown in the app" {...register('description')} />
            {errors.description && <p className="text-xs text-danger">{errors.description.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Prompt Text</Label>
            <Textarea rows={5} placeholder="The actual AI prompt sent to the model…" {...register('prompt')} />
            {errors.prompt && <p className="text-xs text-danger">{errors.prompt.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.emoji} {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.categoryId && <p className="text-xs text-danger">{errors.categoryId.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Tags</Label>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="portrait, dark, cinematic"
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
              />
              <Button type="button" variant="secondary" size="icon" onClick={addTag}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {tags.map((tag, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 rounded-full bg-surfaceDark2 px-2.5 py-1 text-xs text-textPrimary"
                  >
                    {tag}
                    <button type="button" onClick={() => removeTag(i)}>
                      <X className="h-3 w-3 text-textSecondary hover:text-danger" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Switch id="isActive" checked={isActive} onCheckedChange={(v) => setValue('isActive', v)} />
            <Label htmlFor="isActive">Active</Label>
          </div>
        </div>

        {/* Right column — image upload */}
        <div className="space-y-2">
          <Label>Cover Image</Label>
          <ImageDropzone
            onFile={(f) => setFile(f)}
            onClear={() => { setFile(null); resetUpload() }}
            progress={progress}
            uploading={uploading}
            error={uploadError}
            existingUrl={initial?.imageUrl}
          />
          {needsImage && <p className="text-xs text-danger">An image is required for new prompts.</p>}
          {initial?.thumbnailUrl && !file && (
            <div className="mt-2">
              <p className="text-xs text-textSecondary mb-1">Current thumbnail</p>
              <img src={initial.thumbnailUrl} alt="thumbnail" className="h-20 rounded-xl object-cover" />
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={loading || uploading}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={loading || uploading || needsImage}>
          {uploading ? 'Uploading…' : loading ? 'Saving…' : initial ? 'Save Changes' : 'Create Prompt'}
        </Button>
      </div>
    </form>
  )
}
