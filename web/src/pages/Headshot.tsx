import { useState, useEffect, useRef, useCallback } from 'react'
import { Shell } from '@/components/layout/Shell'
import { TopBar } from '@/components/layout/TopBar'
import { PrimaryBtn, GhostBtn } from '@/components/ui/Buttons'
import { Chip } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { Stagger } from '@/components/ui/Stagger'
import { PromptGallery } from '@/components/studio/PromptGallery'
import { useCategories } from '@/hooks/useCategories'
import { useApiModels } from '@/hooks/useApiModels'
import { uploadSubjectPhotos } from '@/lib/uploadSubjectPhotos'
import { generateHeadshot } from '@/lib/generateHeadshot'
import type { ApiModelConfig } from '@/types/apiModelConfig'
import type { Prompt } from '@/types/prompt'

// ─── constants ──────────────────────────────────────────────────────────────

const BACKGROUNDS = ['Pure Void', 'Soft Studio', 'Office', 'Natural', 'Gradient']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5 MB

const MOOD_QUOTES = [
  'Great photos capture more than light — they capture a feeling.',
  'Confidence is the best filter there is.',
  'A great headshot is a handshake before you even speak.',
  'Good lighting can turn an ordinary face into a memorable one.',
  'The best portraits happen when you stop posing and start feeling.',
  'A single frame can carry an entire first impression.',
  'Style is a way of saying who you are without having to speak.',
  'Every portrait is a small negotiation between light and mood.',
]

const randomMoodQuote = () => MOOD_QUOTES[Math.floor(Math.random() * MOOD_QUOTES.length)]

const QUALITY_LABELS: Record<string, string> = {
  low: 'Low', standard: 'Standard', medium: 'Medium', high: 'High',
  max: 'Max', ultra: 'Ultra', hd: 'HD',
  '1k': '1K · 1024px', '2k': '2K · 2048px', '4k': '4K · 4096px',
}
const qualLabel = (v: string) => QUALITY_LABELS[v.toLowerCase()] ?? v

// ─── sub-components ──────────────────────────────────────────────────────────

function ModelCard({
  model, active, onClick,
}: {
  model: ApiModelConfig; active: boolean; onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={
        'flex items-center gap-sm p-md rounded-xl text-left w-full transition-all ' +
        (active ? 'border-2 border-accent bg-accent-soft' : 'hair bg-surface hover:bg-surface-low')
      }
    >
      <div className="w-1 h-10 rounded-full shrink-0" style={{ backgroundColor: '#' + model.colorHex }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-base flex-wrap">
          <span className="font-medium text-small">{model.displayName}</span>
          {model.badge && (
            <span
              className="text-micro uppercase font-medium px-base py-[2px] rounded shrink-0"
              style={{ color: '#' + model.colorHex, backgroundColor: '#' + model.colorHex + '20' }}
            >
              {model.badge}
            </span>
          )}
        </div>
        {model.subtitle && <p className="text-micro text-muted mt-xs truncate">{model.subtitle}</p>}
        <p className="text-micro text-muted font-mono mt-xs">{model.credits} · {model.eta}</p>
      </div>
    </button>
  )
}

function SectionLabel({ n, title }: { n: number; title: string }) {
  return (
    <div className="flex items-center gap-sm mb-md">
      <span className="w-5 h-5 rounded-full bg-accent-soft text-accent text-micro font-bold flex items-center justify-center shrink-0">
        {n}
      </span>
      <h2 className="text-h2">{title}</h2>
    </div>
  )
}

function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="text-small text-muted hover:text-primary inline-flex items-center gap-base w-fit"
    >
      <Icon n="arrow_back" cls="text-[18px]" /> {label}
    </button>
  )
}

function SummaryStrip({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-sm text-micro text-muted bg-surface hair rounded-xl px-md py-sm">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-sm">
          {i > 0 && <span>·</span>}
          {item}
        </span>
      ))}
    </div>
  )
}

// ─── main page ───────────────────────────────────────────────────────────────

export const Headshot = () => {
  const { data: categories = [], isLoading: catLoading } = useCategories()
  const { data: models = [], isLoading: modelLoading } = useApiModels('i2i')

  // Step (three-stage flow within this single mounted component — no route change)
  type HeadshotStep = 'template' | 'model' | 'upload'
  const [step, setStep] = useState<HeadshotStep>('template')

  // Section 1 — Template
  const headshotCats = categories.some(c => c.domain)
    ? categories.filter(c => c.domain === 'headshot')
    : categories
  const [styleId, setStyleId] = useState<string | null>(null)
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null)
  const [bg, setBg] = useState<string>('Soft Studio')
  const [showBg, setShowBg] = useState(false)

  // Section 2 — Model
  const [modelId, setModelId] = useState<string | null>(null)
  const selectedModel: ApiModelConfig | undefined = models.find(m => m.id === modelId)

  // Section 3 — Aspect ratio + Quality
  const [aspectRatio, setAspectRatio] = useState<string | null>(null)
  const [quality, setQuality] = useState<string | null>(null)

  // Section 4 — Upload
  const [files, setFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [sizeWarning, setSizeWarning] = useState<string | null>(null)
  const [outputFormat, setOutputFormat] = useState<'jpg' | 'png'>('jpg')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Generation state
  const [genPhase, setGenPhase] = useState<'idle' | 'uploading' | 'generating'>('idle')
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 })
  const [resultUrls, setResultUrls] = useState<string[]>([])
  const [genError, setGenError] = useState<string | null>(null)
  const [moodQuote, setMoodQuote] = useState<string | null>(null)

  // ── effects ────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!styleId && headshotCats.length > 0) setStyleId(headshotCats[0].id)
  }, [headshotCats, styleId])

  useEffect(() => { setSelectedPrompt(null) }, [styleId])

  useEffect(() => {
    if (!modelId && models.length > 0) setModelId(models[0].id)
  }, [models, modelId])

  const prevModelRef = useRef<string | null>(null)
  useEffect(() => {
    if (!selectedModel || selectedModel.id === prevModelRef.current) return
    prevModelRef.current = selectedModel.id
    setAspectRatio(selectedModel.aspectRatios[0] ?? null)
    if (selectedModel.hasQuality) {
      const opts = selectedModel.qualityOptions ?? []
      const def = selectedModel.defaultQuality
      setQuality(def && opts.includes(def) ? def : opts[0] ?? null)
    } else {
      setQuality(null)
    }
  }, [selectedModel])

  // file previews lifecycle
  useEffect(() => {
    const urls = files.map(f => URL.createObjectURL(f))
    setPreviews(urls)
    return () => urls.forEach(u => URL.revokeObjectURL(u))
  }, [files])

  // ── file handling ──────────────────────────────────────────────────────────

  const addFiles = useCallback((incoming: File[]) => {
    const typed = incoming.filter(f => f.type === 'image/jpeg' || f.type === 'image/png')
    const tooBig = typed.filter(f => f.size > MAX_FILE_SIZE)
    const ok = typed.filter(f => f.size <= MAX_FILE_SIZE)
    setSizeWarning(tooBig.length > 0
      ? `${tooBig.length} file${tooBig.length > 1 ? 's' : ''} exceeded 5 MB and were skipped.`
      : null)
    if (ok.length > 0) setFiles(prev => [...prev, ...ok])
  }, [])

  const removeFile = (idx: number) => setFiles(prev => prev.filter((_, i) => i !== idx))

  // ── generation ─────────────────────────────────────────────────────────────

  const needsUpload = selectedModel?.requiresImage ?? true
  const creditCost = (() => {
    if (!selectedModel) return null
    if (quality && selectedModel.creditsByQuality?.[quality]) return selectedModel.creditsByQuality[quality]
    return selectedModel.creditsNum ?? null
  })()
  const canGenerate = !!modelId && !!selectedPrompt && (!needsUpload || files.length > 0) && genPhase === 'idle'
  const canContinueTemplate = !catLoading && !!selectedPrompt
  const canContinueModel = !!modelId && !modelLoading

  const styleName = headshotCats.find(c => c.id === styleId)?.name ?? '—'
  const modelSummaryItems = [`Style: ${styleName}`]
  const uploadSummaryItems = [
    `Style: ${styleName}`,
    `Model: ${selectedModel?.displayName ?? '—'}`,
    ...(aspectRatio ? [aspectRatio] : []),
    ...(selectedModel?.hasQuality && quality ? [qualLabel(quality)] : []),
    `Format: ${outputFormat.toUpperCase()}`,
  ]

  const handleGenerate = async () => {
    if (!selectedModel || !selectedPrompt || !canGenerate) return
    setGenError(null)
    setResultUrls([])
    setMoodQuote(randomMoodQuote())

    try {
      // Step 1: upload subject photos
      let imageUrls: string[] = []
      if (files.length > 0) {
        setGenPhase('uploading')
        setUploadProgress({ done: 0, total: files.length })
        imageUrls = await uploadSubjectPhotos(files, (done, total) =>
          setUploadProgress({ done, total }),
        )
      }

      // Step 2: call Cloud Function
      setGenPhase('generating')
      const result = await generateHeadshot({
        modelId: selectedModel.id,
        imageUrls,
        promptText: selectedPrompt.prompt,
        aspectRatio: aspectRatio ?? undefined,
        quality: quality ?? undefined,
        outputFormat,
        // Needed for dev-direct mode (ignored by Cloud Function in prod)
        createTaskUrl: selectedModel.createTaskUrl,
        pollUrl: selectedModel.pollUrl,
        modelKey: selectedModel.modelKey,
        imageInputField: selectedModel.imageInputField,
      })
      setResultUrls(result.imageUrls)
    } catch (err) {
      const msg = (err as { message?: string }).message ?? 'Generation failed.'
      setGenError(msg)
    } finally {
      setGenPhase('idle')
      setUploadProgress({ done: 0, total: 0 })
    }
  }

  const genBtnLabel = (() => {
    if (genPhase === 'uploading') {
      const { done, total } = uploadProgress
      return `Uploading ${done}/${total}…`
    }
    if (genPhase === 'generating') return 'Generating…'
    return creditCost != null ? `Generate · ${creditCost} cr` : 'Generate'
  })()

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <Shell>
      <main className="md:ml-[248px] min-h-screen relative z-10">
        <TopBar
          title="Headshot Studio"
          sub={
            step === 'template' ? 'Pick your style'
            : step === 'model' ? 'Choose your engine'
            : 'Add your photos'
          }
          right={
            step === 'template' ? (
              <PrimaryBtn disabled={!canContinueTemplate} onClick={() => setStep('model')}>
                Continue
                <Icon n="arrow_forward" cls="text-[18px]" />
              </PrimaryBtn>
            ) : step === 'model' ? (
              <PrimaryBtn disabled={!canContinueModel} onClick={() => setStep('upload')}>
                Continue
                <Icon n="arrow_forward" cls="text-[18px]" />
              </PrimaryBtn>
            ) : (
              <PrimaryBtn disabled={!canGenerate} onClick={handleGenerate}>
                <Icon n="auto_awesome" cls="text-[18px]" />
                {genBtnLabel}
              </PrimaryBtn>
            )
          }
        />

        <div className="p-xl max-w-[960px] mx-auto flex flex-col gap-xl">

          {step === 'template' && (
            <Stagger i={0}>
              <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm">
                <SectionLabel n={1} title="Template" />

                {catLoading ? (
                  <div className="flex flex-wrap gap-sm">
                    {[0, 1, 2, 3].map(k => <div key={k} className="skeleton h-8 w-24 rounded-full" />)}
                  </div>
                ) : headshotCats.length === 0 ? (
                  <p className="text-small text-muted">No styles configured. Add categories in the admin panel.</p>
                ) : (
                  <div className="flex flex-wrap gap-sm">
                    {headshotCats.map(c => (
                      <Chip key={c.id} active={styleId === c.id} onClick={() => setStyleId(c.id)}>
                        {c.emoji && <span className="mr-xs">{c.emoji}</span>}{c.name}
                      </Chip>
                    ))}
                  </div>
                )}

                {/* Background (collapsible) */}
                <div className="mt-md">
                  <button
                    onClick={() => setShowBg(v => !v)}
                    className="flex items-center gap-xs text-small text-muted hover:text-primary transition-colors"
                  >
                    <Icon n={showBg ? 'expand_less' : 'expand_more'} cls="text-[18px]" />
                    Background
                  </button>
                  {showBg && (
                    <div className="flex flex-wrap gap-sm mt-sm">
                      {BACKGROUNDS.map(b => (
                        <Chip key={b} active={bg === b} onClick={() => setBg(b)}>{b}</Chip>
                      ))}
                    </div>
                  )}
                </div>

                {/* Template gallery */}
                <div className="mt-lg">
                  <PromptGallery
                    categoryId={styleId}
                    selectedId={selectedPrompt?.id ?? null}
                    onSelect={p => setSelectedPrompt(p)}
                    label="Templates"
                    columns={4}
                    limit={12}
                  />
                  {!selectedPrompt && (
                    <p className="text-micro text-muted mt-sm">Select a template to continue.</p>
                  )}
                </div>
              </div>
            </Stagger>
          )}

          {step === 'model' && (
            <>
              <BackLink label="Back to Template" onClick={() => setStep('template')} />
              <SummaryStrip items={modelSummaryItems} />

              {/* ── Section 1: Model ── */}
              <Stagger i={0}>
                <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm">
                  <SectionLabel n={1} title="AI Model" />

                  {modelLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                      {[0, 1].map(k => <div key={k} className="skeleton h-16 rounded-xl" />)}
                    </div>
                  ) : models.length === 0 ? (
                    <p className="text-small text-muted">No headshot models configured yet. Add an i2i model in the admin panel.</p>
                  ) : models.length <= 4 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                      {models.map(m => (
                        <ModelCard
                          key={m.id}
                          model={m}
                          active={modelId === m.id}
                          onClick={() => setModelId(m.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-sm">
                      <select
                        value={modelId ?? ''}
                        onChange={e => setModelId(e.target.value)}
                        className="w-full bg-surface hair rounded-xl px-md py-sm text-small focus:outline-none focus:ring-2 focus:ring-accent-soft"
                      >
                        {models.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.displayName} — {m.credits} · {m.eta}
                          </option>
                        ))}
                      </select>
                      {selectedModel?.subtitle && (
                        <p className="text-micro text-muted">{selectedModel.subtitle}</p>
                      )}
                    </div>
                  )}
                </div>
              </Stagger>

              {/* ── Section 2: Settings ── */}
              {selectedModel && (
                <Stagger i={1}>
                  <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm">
                    <SectionLabel n={2} title="Settings" />

                    {selectedModel.aspectRatios.length > 0 && (
                      <div className="mb-md">
                        <p className="text-small font-medium mb-sm">Aspect Ratio</p>
                        <div className="flex flex-wrap gap-sm">
                          {selectedModel.aspectRatios.map(ar => (
                            <Chip key={ar} active={aspectRatio === ar} onClick={() => setAspectRatio(ar)}>
                              {ar}
                            </Chip>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedModel.hasQuality && (selectedModel.qualityOptions ?? []).length > 0 && (
                      <div className="mb-md">
                        <p className="text-small font-medium mb-sm">Quality</p>
                        <div className="flex flex-wrap gap-sm">
                          {(selectedModel.qualityOptions ?? []).map(q => {
                            const cr = selectedModel.creditsByQuality?.[q] ?? selectedModel.creditsNum
                            return (
                              <button
                                key={q}
                                onClick={() => setQuality(q)}
                                className={
                                  'px-md py-base rounded-full text-small font-medium transition-colors flex items-center gap-xs ' +
                                  (quality === q
                                    ? 'bg-accent-soft text-accent border border-accent'
                                    : 'bg-surface hair text-muted hover:text-primary')
                                }
                              >
                                {qualLabel(q)}
                                {cr != null && (
                                  <span className={
                                    'text-micro font-mono ' +
                                    (quality === q ? 'text-accent/70' : 'text-muted')
                                  }>
                                    {cr} cr
                                  </span>
                                )}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {/* Output format */}
                    <div className={
                      (selectedModel.aspectRatios.length > 0 || selectedModel.hasQuality) ? 'pt-md hair-t' : ''
                    }>
                      <p className="text-small font-medium mb-sm">Output Format</p>
                      <div className="flex gap-sm">
                        <Chip active={outputFormat === 'jpg'} onClick={() => setOutputFormat('jpg')}>JPG</Chip>
                        <Chip active={outputFormat === 'png'} onClick={() => setOutputFormat('png')}>PNG</Chip>
                      </div>
                    </div>
                  </div>
                </Stagger>
              )}
            </>
          )}

          {step === 'upload' && (
            <>
              <BackLink label="Back to Model & Settings" onClick={() => setStep('model')} />
              <SummaryStrip items={uploadSummaryItems} />

              {/* ── Results panel ── */}
              {(resultUrls.length > 0 || genError) && (
                <div className={
                  'rounded-xl p-lg hair soft-shadow-sm ' +
                  (genError ? 'bg-danger/5 border-danger/30' : 'bg-surface')
                }>
                  {genError ? (
                    <div className="flex items-start gap-sm">
                      <Icon n="error" cls="text-danger text-[20px] shrink-0 mt-xs" />
                      <div>
                        <p className="font-medium text-small">Generation failed</p>
                        <p className="text-micro text-muted mt-xs">{genError}</p>
                      </div>
                      <button onClick={() => setGenError(null)} className="ml-auto text-muted hover:text-primary">
                        <Icon n="close" cls="text-[18px]" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between mb-md">
                        <h2 className="text-h2 flex items-center gap-sm">
                          <Icon n="auto_awesome" cls="text-accent text-[20px]" />
                          Results
                        </h2>
                        <div className="flex gap-sm">
                          <GhostBtn onClick={() => setResultUrls([])}>Clear</GhostBtn>
                          <PrimaryBtn disabled={!canGenerate} onClick={handleGenerate}>
                            Regenerate
                          </PrimaryBtn>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-sm">
                        {resultUrls.map((url, i) => (
                          <div key={i} className="relative group rounded-lg hair overflow-hidden aspect-square">
                            <img src={url} alt={`Result ${i + 1}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-primary/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-sm">
                              <a
                                href={url}
                                download={`headshot-${i + 1}.${outputFormat}`}
                                target="_blank"
                                rel="noreferrer"
                                className="w-9 h-9 rounded-lg bg-surface flex items-center justify-center hover:bg-surface-low"
                                onClick={e => e.stopPropagation()}
                              >
                                <Icon n="download" cls="text-[18px]" />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ── Section: Subject Photos ── */}
              {selectedModel && (
                <Stagger i={0}>
                  <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm">
                    <SectionLabel n={1} title="Subject Photos" />

                    {needsUpload ? (
                      <>
                        <p className="text-small text-muted mb-md">
                          Upload 5–15 photos of one subject. Varied angles and lighting give the best results.
                          <span className="ml-xs text-micro font-mono text-subtle">
                            Max 5 MB · JPEG or PNG
                          </span>
                        </p>

                        {/* Drop zone */}
                        <div
                          onDragOver={e => { e.preventDefault(); setDragging(true) }}
                          onDragLeave={() => setDragging(false)}
                          onDrop={e => {
                            e.preventDefault()
                            setDragging(false)
                            addFiles(Array.from(e.dataTransfer.files))
                          }}
                          onClick={() => fileInputRef.current?.click()}
                          className={
                            'rounded-xl border-2 border-dashed p-xl flex flex-col items-center text-center cursor-pointer transition-colors ' +
                            (dragging
                              ? 'border-accent bg-accent-soft'
                              : 'border-line hover:border-accent/50 hover:bg-surface-low')
                          }
                        >
                          <Icon n="add_photo_alternate" cls="text-[36px] text-muted" />
                          <p className="mt-sm font-medium text-small">
                            Drop photos here or click to browse
                          </p>
                        </div>

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png"
                          multiple
                          className="hidden"
                          onChange={e => { if (e.target.files) addFiles(Array.from(e.target.files)) }}
                        />

                        {sizeWarning && (
                          <p className="text-micro text-danger mt-sm flex items-center gap-xs">
                            <Icon n="warning" cls="text-[16px]" /> {sizeWarning}
                          </p>
                        )}

                        {/* File previews */}
                        {files.length > 0 && (
                          <div className="mt-md">
                            <div className="flex items-center justify-between mb-sm">
                              <p className="text-small text-muted">
                                {files.length} photo{files.length > 1 ? 's' : ''} selected
                              </p>
                              <button
                                onClick={() => { setFiles([]); setSizeWarning(null) }}
                                className="text-micro text-danger hover:opacity-70"
                              >
                                Clear all
                              </button>
                            </div>
                            <div className="grid grid-cols-5 sm:grid-cols-8 gap-sm">
                              {previews.map((src, i) => (
                                <div
                                  key={i}
                                  className="relative group aspect-square rounded-lg overflow-hidden hair"
                                >
                                  <img src={src} alt={files[i].name} className="w-full h-full object-cover" />
                                  <button
                                    onClick={e => { e.stopPropagation(); removeFile(i) }}
                                    className="absolute inset-0 bg-primary/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                                  >
                                    <Icon n="close" cls="text-on-primary text-[18px]" />
                                  </button>
                                </div>
                              ))}
                              <button
                                onClick={() => fileInputRef.current?.click()}
                                className="aspect-square rounded-lg hair bg-surface hover:bg-surface-low flex items-center justify-center text-muted transition-colors"
                              >
                                <Icon n="add" cls="text-[24px]" />
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-small text-muted">
                        This model generates without an input photo.
                      </p>
                    )}
                  </div>
                </Stagger>
              )}
            </>
          )}

        </div>
      </main>

      {/* ── Generation overlay ── */}
      {(genPhase === 'uploading' || genPhase === 'generating') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Blurred backdrop */}
          <div className="absolute inset-0 bg-primary/60 backdrop-blur-md" />

          {/* Animated glow orbs */}
          <div className="absolute top-1/4 left-1/4 w-[480px] h-[480px] rounded-full bg-accent/20 blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-[360px] h-[360px] rounded-full bg-accent/15 blur-3xl animate-pulse [animation-delay:900ms]" />
          <div className="absolute top-2/3 left-1/2 w-[280px] h-[280px] rounded-full bg-accent/10 blur-3xl animate-pulse [animation-delay:400ms]" />

          {/* Card */}
          <div className="relative z-10 max-w-[400px] w-full mx-4 rounded-2xl bg-surface/85 backdrop-blur-xl shadow-2xl overflow-hidden hair">
            {/* Animated gradient bar */}
            <div className="h-[3px] bg-gradient-to-r from-transparent via-accent to-transparent animate-pulse" />

            <div className="p-xl text-center">
              {/* Spinning icon */}
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent-soft mb-lg">
                <Icon n="auto_awesome" cls="text-[32px] text-accent animate-spin [animation-duration:3s]" />
              </div>

              {/* Phase title */}
              <h3 className="text-h1 font-bold mb-xs">
                {genPhase === 'uploading' ? 'Uploading Photos' : 'Generating Headshot'}
              </h3>

              {/* Subtitle */}
              <p className="text-small text-muted mb-lg">
                {genPhase === 'uploading'
                  ? `${uploadProgress.done} of ${uploadProgress.total} photos uploaded…`
                  : 'Crafting your perfect headshot, hang tight…'}
              </p>

              {/* Mood quote — shown during generating instead of the raw prompt */}
              {moodQuote && genPhase === 'generating' && (
                <div className="rounded-xl p-md bg-accent-soft text-left">
                  <p className="text-small text-accent font-medium leading-relaxed italic">
                    "{moodQuote}"
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}
