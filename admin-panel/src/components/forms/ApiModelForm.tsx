import { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Plus, FileText, ChevronDown, ChevronUp, Wand2 } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { parseApiReadme, normalizeQualityLabel } from '@/utils/apiReadmeParser'
import type { ApiModelConfig, ApiModelConfigData, ModelType } from '@/types/apiModelConfig'
import { STUDIO_DOMAINS } from '@/types/domain'

const schema = z.object({
  displayName: z.string().min(1),
  groupName: z.string().min(1),
  subtitle: z.string().min(1),
  badge: z.string().min(1),
  colorHex: z.string().length(6, 'Must be 6 hex chars (no #)'),
  modelKey: z.string().min(1),
  createTaskUrl: z.string().url('Must be a valid URL'),
  pollUrl: z.string().url('Must be a valid URL'),
  apiKeyEnvVar: z.string().min(1),
  aspectRatios: z.array(z.string()).min(1, 'Add at least one aspect ratio'),
  hasQuality: z.boolean(),
  qualityOptions: z.array(z.string()),
  defaultQuality: z.string().optional(),
  hasNsfwChecker: z.boolean(),
  nsfwCheckerDefault: z.boolean(),
  creditsNum: z.coerce.number().int().min(0),
  credits: z.string().min(1),
  eta: z.string().min(1),
  isActive: z.boolean(),
  order: z.coerce.number().int().min(0),
  modelType: z.enum(['t2i', 'i2i', 'i2v', 't2t']),
  requiresImage: z.boolean(),
  imageInputField: z.string().optional(),
  domain: z.enum(['headshot', 'ad', 'ugc', 'chat']),
})

type FormValues = z.infer<typeof schema>

interface ApiModelFormProps {
  initial?: ApiModelConfig
  onSubmit: (data: Omit<ApiModelConfigData, 'updatedAt'>) => Promise<void>
  onCancel?: () => void
  loading?: boolean
}

function ChipInput({
  values,
  onChange,
  placeholder,
}: {
  values: string[]
  onChange: (v: string[]) => void
  placeholder?: string
}) {
  const [input, setInput] = useState('')

  const add = () => {
    const v = input.trim()
    if (!v || values.includes(v)) return
    onChange([...values, v])
    setInput('')
  }

  const remove = (i: number) => onChange(values.filter((_, idx) => idx !== i))

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
        />
        <Button type="button" variant="secondary" size="icon" onClick={add}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded-full bg-surfaceDark2 px-2.5 py-1 text-xs text-textPrimary"
            >
              {v}
              <button type="button" onClick={() => remove(i)}>
                <X className="h-3 w-3 text-textSecondary hover:text-danger" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function ApiModelForm({ initial, onSubmit, onCancel, loading }: ApiModelFormProps) {
  // Per-quality credit overrides — managed outside the zod schema since the keys are dynamic
  const [creditsByQuality, setCreditsByQuality] = useState<Record<string, number>>(
    initial?.creditsByQuality ?? {},
  )

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    getValues,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? {
          ...initial,
          modelType: initial.modelType as ModelType,
          domain: initial.domain ?? 'headshot',
          creditsNum: initial.creditsNum ?? 6,
        }
      : {
          displayName: '',
          groupName: '',
          subtitle: '',
          badge: 'Text to Image',
          colorHex: '6A4DFF',
          modelKey: '',
          createTaskUrl: 'https://',
          pollUrl: 'https://',
          apiKeyEnvVar: 'KIE_AI_API_KEY',
          aspectRatios: ['1:1'],
          hasQuality: false,
          qualityOptions: [],
          hasNsfwChecker: false,
          nsfwCheckerDefault: false,
          creditsNum: 6,
          credits: '6 cr',
          eta: '~20s',
          isActive: true,
          order: 0,
          modelType: 't2i',
          requiresImage: false,
          domain: 'headshot',
        },
  })

  const [colorHex, modelType, hasQuality, qualityOptions, creditsNum, isActive, requiresImage, hasNsfwChecker, nsfwCheckerDefault] = watch([
    'colorHex', 'modelType', 'hasQuality', 'qualityOptions', 'creditsNum', 'isActive', 'requiresImage', 'hasNsfwChecker', 'nsfwCheckerDefault',
  ])

  // Auto-sync credits display string when creditsNum changes
  useEffect(() => {
    if (creditsNum >= 0) setValue('credits', `${creditsNum} cr`)
  }, [creditsNum, setValue])

  // README import state
  const [importOpen, setImportOpen] = useState(!initial)
  const [readme, setReadme] = useState('')
  const [parseError, setParseError] = useState<string | null>(null)
  const [parsedFields, setParsedFields] = useState<string[]>([])

  const handleParse = () => {
    setParseError(null)
    setParsedFields([])
    const md = readme.trim()
    if (!md) {
      setParseError('Paste the README markdown first.')
      return
    }
    try {
      const { parsed, fieldsFound } = parseApiReadme(md)
      if (fieldsFound.length === 0) {
        setParseError('Could not extract any fields. Is this the expected format?')
        return
      }
      const current = getValues()
      reset({ ...current, ...parsed })
      if (parsed.creditsByQuality) setCreditsByQuality(parsed.creditsByQuality)
      setParsedFields(fieldsFound as string[])
    } catch (e) {
      setParseError((e as Error).message)
    }
  }

  const handleFormSubmit = (values: FormValues) => {
    return onSubmit({ ...values, creditsByQuality })
  }

  return (
    <div className="flex gap-6">
      <form onSubmit={handleSubmit(handleFormSubmit)} className="flex-1 space-y-4 min-w-0">
        {/* README import — only when creating */}
        {!initial && (
          <div className="rounded-xl border border-surfaceDark2 bg-surfaceDark/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setImportOpen((v) => !v)}
              className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left hover:bg-surfaceDark2/50 transition-colors"
            >
              <span className="flex items-center gap-2 text-sm font-medium text-textPrimary">
                <FileText className="h-4 w-4 text-primary" />
                Import from README
                <span className="text-xs text-textSecondary font-normal">
                  Paste the model's API doc and auto-fill most fields
                </span>
              </span>
              {importOpen ? (
                <ChevronUp className="h-4 w-4 text-textSecondary" />
              ) : (
                <ChevronDown className="h-4 w-4 text-textSecondary" />
              )}
            </button>
            {importOpen && (
              <div className="px-4 pb-4 space-y-3 border-t border-surfaceDark2">
                <textarea
                  value={readme}
                  onChange={(e) => setReadme(e.target.value)}
                  placeholder="Paste the API README markdown here…"
                  rows={6}
                  className="mt-3 w-full rounded-lg border border-surfaceDark2 bg-bgDark px-3 py-2 text-sm font-mono text-textPrimary placeholder:text-textSecondary focus:outline-none focus:border-primary resize-y"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-textSecondary">
                    {parsedFields.length > 0 && (
                      <span className="text-success">
                        Filled {parsedFields.length} field{parsedFields.length === 1 ? '' : 's'}:{' '}
                        <span className="font-mono">{parsedFields.join(', ')}</span>
                      </span>
                    )}
                    {parseError && <span className="text-danger">{parseError}</span>}
                  </div>
                  <Button
                    type="button"
                    onClick={handleParse}
                    disabled={!readme.trim()}
                    className="gap-2 shrink-0"
                  >
                    <Wand2 className="h-4 w-4" />
                    Parse &amp; fill
                  </Button>
                </div>
                <p className="text-xs text-textSecondary">
                  Auto-fills: displayName, subtitle, modelKey, URLs, aspectRatios, qualityOptions,
                  credits, creditsByQuality, NSFW flags, modelType, requiresImage, badge. You'll
                  still need to set: groupName, domain, colorHex, apiKeyEnvVar, eta, order.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Display Name</Label>
            <Input placeholder="5 Lite" {...register('displayName')} />
            {errors.displayName && <p className="text-xs text-danger">{errors.displayName.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Group Name</Label>
            <Input placeholder="5 Lite Text To Image" {...register('groupName')} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Subtitle</Label>
          <Input {...register('subtitle')} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Badge</Label>
            <Input placeholder="Text to Image" {...register('badge')} />
          </div>
          <div className="space-y-1.5">
            <Label>Color Hex (no #)</Label>
            <div className="flex gap-2">
              <Input placeholder="6A4DFF" maxLength={6} {...register('colorHex')} />
              <div
                className="h-10 w-10 rounded-xl shrink-0 border border-surfaceDark2"
                style={{ backgroundColor: `#${colorHex}` }}
              />
            </div>
            {errors.colorHex && <p className="text-xs text-danger">{errors.colorHex.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Model Key</Label>
          <Input placeholder="seedream/5-lite-text-to-image" {...register('modelKey')} />
        </div>

        <div className="space-y-1.5">
          <Label>Create Task URL</Label>
          <Input {...register('createTaskUrl')} />
          {errors.createTaskUrl && <p className="text-xs text-danger">{errors.createTaskUrl.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Poll URL</Label>
          <Input {...register('pollUrl')} />
          {errors.pollUrl && <p className="text-xs text-danger">{errors.pollUrl.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>API Key Env Var</Label>
          <Input placeholder="KIE_AI_API_KEY" {...register('apiKeyEnvVar')} />
        </div>

        <div className="space-y-1.5">
          <Label>Aspect Ratios</Label>
          <Controller
            name="aspectRatios"
            control={control}
            render={({ field }) => (
              <ChipInput values={field.value} onChange={field.onChange} placeholder="e.g. 1:1" />
            )}
          />
          {errors.aspectRatios && <p className="text-xs text-danger">{errors.aspectRatios.message}</p>}
        </div>

        <div className="flex items-center gap-2">
          <Switch id="hasQuality" checked={hasQuality} onCheckedChange={(v) => setValue('hasQuality', v)} />
          <Label htmlFor="hasQuality">Has Quality Options</Label>
        </div>

        {hasQuality && (
          <div className="space-y-3 pl-4 border-l-2 border-surfaceDark2">
            <div className="space-y-1.5">
              <Label>Quality Options</Label>
              <Controller
                name="qualityOptions"
                control={control}
                render={({ field }) => (
                  <ChipInput values={field.value} onChange={field.onChange} placeholder="e.g. high" />
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Default Quality</Label>
              <Input {...register('defaultQuality')} placeholder="high" />
            </div>

            {qualityOptions.length > 0 && (
              <div className="space-y-1.5">
                <Label>Credits per quality</Label>
                <div className="rounded-lg border border-surfaceDark2 divide-y divide-surfaceDark2 overflow-hidden">
                  {qualityOptions.map((opt) => (
                    <div key={opt} className="flex items-center gap-3 px-3 py-2">
                      <span className="font-mono text-xs text-textSecondary w-16 shrink-0">{opt}</span>
                      <span className="text-xs text-textPrimary flex-1">{normalizeQualityLabel(opt)}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Input
                          type="number"
                          min={0}
                          className="w-20 h-7 text-xs"
                          value={creditsByQuality[opt] ?? creditsNum ?? 6}
                          onChange={(e) =>
                            setCreditsByQuality((prev) => ({
                              ...prev,
                              [opt]: parseInt(e.target.value, 10) || 0,
                            }))
                          }
                        />
                        <span className="text-xs text-textSecondary">cr</span>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-textSecondary">
                  Defaults to the base credit value if not overridden.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Credits */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Base Credits</Label>
            <div className="flex items-center gap-2">
              <Input type="number" min={0} className="w-24" {...register('creditsNum')} />
              <span className="text-sm text-textSecondary">cr</span>
            </div>
            {errors.creditsNum && <p className="text-xs text-danger">{errors.creditsNum.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>
              Credits Display{' '}
              <span className="text-textSecondary font-normal text-xs">(auto)</span>
            </Label>
            <Input placeholder="6 cr" {...register('credits')} />
            {errors.credits && <p className="text-xs text-danger">{errors.credits.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>ETA</Label>
          <Input placeholder="~20s" {...register('eta')} />
        </div>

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
        </div>

        <div className="space-y-1.5">
          <Label>Model Type</Label>
          <Controller
            name="modelType"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="t2i">t2i — Text to Image</SelectItem>
                  <SelectItem value="i2i">i2i — Image to Image</SelectItem>
                  <SelectItem value="i2v">i2v — Image to Video</SelectItem>
                  <SelectItem value="t2t">t2t — Text to Text</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Order</Label>
          <Input type="number" min={0} {...register('order')} />
        </div>

        <div className="flex flex-wrap gap-6">
          {(
            [
              ['requiresImage', 'Requires Image', requiresImage],
              ['hasNsfwChecker', 'NSFW Checker', hasNsfwChecker],
              ['nsfwCheckerDefault', 'NSFW Default On', nsfwCheckerDefault],
              ['isActive', 'Active', isActive],
            ] as [keyof FormValues, string, boolean][]
          ).map(([key, label, checked]) => (
            <div key={key} className="flex items-center gap-2">
              <Switch
                id={key}
                checked={checked}
                onCheckedChange={(v) => setValue(key, v)}
              />
              <Label htmlFor={key}>{label}</Label>
            </div>
          ))}
        </div>

        {requiresImage && (
          <div className="space-y-1.5">
            <Label>
              Image Input Field{' '}
              <span className="text-textSecondary font-normal text-xs">
                (field name sent to the API, e.g. <code className="font-mono">face_image_url</code>)
              </span>
            </Label>
            <Input
              placeholder="face_image_url"
              {...register('imageInputField')}
            />
            <p className="text-xs text-textSecondary">
              Leave blank to send all common fields. Set this when the model requires a specific key.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving…' : initial ? 'Save Changes' : 'Create Model'}
          </Button>
        </div>
      </form>

      {/* Live preview card */}
      <div className="w-56 shrink-0 hidden lg:block">
        <p className="text-xs font-semibold text-textSecondary mb-3 uppercase tracking-wider">App Preview</p>
        <div
          className="rounded-2xl p-4 border-2 space-y-2"
          style={{ borderColor: `#${colorHex}20`, backgroundColor: `#${colorHex}10` }}
        >
          <div className="flex items-center justify-between">
            <Badge className="text-xs" style={{ backgroundColor: `#${colorHex}30`, color: `#${colorHex}` }}>
              {watch('badge') || 'Badge'}
            </Badge>
            <span className="text-xs text-textSecondary">{watch('credits') || '6 cr'}</span>
          </div>
          <div
            className="h-1.5 w-8 rounded-full"
            style={{ backgroundColor: `#${colorHex}` }}
          />
          <p className="text-sm font-bold text-textPrimary">{watch('displayName') || 'Model Name'}</p>
          <p className="text-xs text-textSecondary">{watch('subtitle') || 'Subtitle'}</p>
          <div className="flex items-center justify-between text-xs text-textSecondary mt-1">
            <span>{modelType?.toUpperCase()}</span>
            <span>{watch('eta') || '~20s'}</span>
          </div>
          {hasQuality && qualityOptions.length > 0 && (
            <div className="pt-1 border-t border-surfaceDark2/50 space-y-0.5">
              {qualityOptions.map((opt) => (
                <div key={opt} className="flex justify-between text-xs text-textSecondary">
                  <span>{normalizeQualityLabel(opt)}</span>
                  <span>{creditsByQuality[opt] ?? creditsNum ?? 6} cr</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
