import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shell } from '@/components/layout/Shell'
import { TopBar } from '@/components/layout/TopBar'
import { PrimaryBtn, GhostBtn } from '@/components/ui/Buttons'
import { Chip } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { Stagger } from '@/components/ui/Stagger'
import { ModelPicker } from '@/components/studio/ModelPicker'
import { PromptGallery } from '@/components/studio/PromptGallery'
import { useCategories } from '@/hooks/useCategories'
import type { Prompt } from '@/types/prompt'

const AnalyzeLines = () => {
  const lines = ['Looking at the product…', 'Detecting materials and shape…', 'Understanding the category…']
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % lines.length), 900)
    return () => clearInterval(t)
  }, [])
  return (
    <p className="mt-lg text-muted text-small fade-in" key={i}>
      {lines[i]}
    </p>
  )
}

const TypeOut = ({ text }: { text: string }) => {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (n < text.length) {
      const t = setTimeout(() => setN(n + 1), 14)
      return () => clearTimeout(t)
    }
  }, [n, text])
  return (
    <span>
      {text.slice(0, n)}
      <span className="opacity-50">▌</span>
    </span>
  )
}

type Answers = Record<string, string>

export const AdCreative = () => {
  const nav = useNavigate()
  const { data: categories = [] } = useCategories()
  const [stage, setStage] = useState(0) // 0 upload 1 analyze 2 interview 3 prompt 4 results
  const [qi, setQi] = useState(0)
  const [answers, setAnswers] = useState<Answers>({})
  const [modelId, setModelId] = useState<string | null>(null)
  const [templateId, setTemplateId] = useState<string | null>(null)

  const onTemplatePick = (p: Prompt) => {
    setTemplateId(p.id)
    setAnswers((a) => ({ ...a, what: a.what || p.title, mood: a.mood || p.title }))
  }

  const moodOpts =
    categories.length > 0
      ? categories.map((c) => `${c.emoji} ${c.name}`.trim())
      : ['Minimalist', 'Editorial', 'Premium dark', 'Vibrant', 'Lifestyle']

  const questions = [
    { k: 'what', q: 'What is this product, in one line?', type: 'text' as const },
    { k: 'who', q: 'Who is it for?', type: 'text' as const },
    { k: 'mood', q: 'Pick a mood for the shots.', type: 'chips' as const, opts: moodOpts },
    {
      k: 'model',
      q: 'Do you want a human model in frame?',
      type: 'binary' as const,
      opts: ['With a model', 'Product only'],
    },
  ]

  useEffect(() => {
    if (stage === 1) {
      const t = setTimeout(() => setStage(2), 2600)
      return () => clearTimeout(t)
    }
  }, [stage])
  useEffect(() => {
    if (stage === 3) {
      const t = setTimeout(() => setStage(4), 2400)
      return () => clearTimeout(t)
    }
  }, [stage])

  const set = (k: string, v: string) => setAnswers((a) => ({ ...a, [k]: v }))
  const next = () => {
    if (qi < questions.length - 1) setQi(qi + 1)
    else setStage(3)
  }
  const q = questions[qi]
  const steps = ['Upload', 'Analyze', 'Interview', 'Prompt', 'Results']

  return (
    <Shell>
      <main className="md:ml-[248px] min-h-screen relative z-10">
        <TopBar
          title="Ad Creative Studio"
          sub={'Step ' + (stage + 1) + ' of 5'}
          right={
            <div className="flex items-center gap-base">
              {steps.map((s, idx) => (
                <div
                  key={s}
                  className={
                    'h-1 w-8 rounded-full ' + (idx <= stage ? 'bg-accent' : 'bg-surface-low')
                  }
                ></div>
              ))}
            </div>
          }
        />
        <div className={'p-xl mx-auto ' + (stage === 0 ? 'max-w-[960px]' : 'max-w-[780px]')}>
          {stage === 0 && (
            <>
              <Stagger i={0}>
                <div className="text-center py-lg">
                  <h2 className="text-display">Let’s make some ads.</h2>
                  <p className="text-muted mt-sm">
                    Drop one clean photo of your product — that’s all we need.
                  </p>
                </div>
                <div className="rounded-xl border-2 border-dashed border-line p-xxl flex flex-col items-center text-center bg-surface">
                  <Icon n="add_photo_alternate" cls="text-[40px] text-muted" />
                  <p className="mt-sm font-medium">Drop 1–2 product photos</p>
                  <p className="text-small text-muted mt-xs">or import via URL</p>
                  <PrimaryBtn onClick={() => setStage(1)} cls="mt-lg">
                    Analyze product <Icon n="arrow_forward" cls="text-[18px]" />
                  </PrimaryBtn>
                </div>
              </Stagger>

              <Stagger i={1}>
                <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm mt-xl">
                  <ModelPicker
                    modelType={['i2i', 't2i']}
                    selectedId={modelId}
                    onChange={setModelId}
                  />
                </div>
              </Stagger>

              <Stagger i={2}>
                <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm mt-xl">
                  <div className="flex items-center justify-between mb-md">
                    <div>
                      <h2 className="text-h2">Or start from a template</h2>
                      <p className="text-small text-muted mt-xs">
                        Skip the interview — pick a proven ad style.
                      </p>
                    </div>
                  </div>
                  <PromptGallery
                    categoryId={null}
                    selectedId={templateId}
                    onSelect={onTemplatePick}
                    label=""
                    columns={4}
                    limit={8}
                  />
                  {templateId && (
                    <div className="mt-md flex justify-end">
                      <PrimaryBtn onClick={() => setStage(4)}>
                        Use this template <Icon n="arrow_forward" cls="text-[18px]" />
                      </PrimaryBtn>
                    </div>
                  )}
                </div>
              </Stagger>
            </>
          )}

          {stage === 1 && (
            <div className="fade-in flex flex-col items-center py-xxl">
              <div className="relative w-[260px] h-[320px] rounded-xl overflow-hidden ph2 soft-shadow">
                <div
                  className="absolute inset-x-0 h-1/3 bg-gradient-to-b from-accent/30 to-transparent"
                  style={{ animation: 'scan 1.8s linear infinite' }}
                ></div>
              </div>
              <AnalyzeLines />
            </div>
          )}

          {stage === 2 && (
            <div key={qi} className="fade-up py-lg">
              <div className="text-micro uppercase text-accent mb-sm">
                Question {qi + 1} / {questions.length}
              </div>
              <h2 className="text-display max-w-[520px] leading-tight">{q.q}</h2>
              <div className="mt-xl">
                {q.type === 'text' && (
                  <input
                    autoFocus
                    onChange={(e) => set(q.k, e.target.value)}
                    className="w-full bg-surface hair rounded-xl px-lg py-md text-body focus:border-accent focus:ring-2 focus:ring-accent-soft outline-none transition-all"
                    placeholder="Type your answer…"
                  />
                )}
                {q.type === 'chips' && (
                  <div className="flex flex-wrap gap-sm">
                    {q.opts!.map((o) => (
                      <Chip
                        key={o}
                        active={answers[q.k] === o}
                        onClick={() => set(q.k, o)}
                      >
                        {o}
                      </Chip>
                    ))}
                  </div>
                )}
                {q.type === 'binary' && (
                  <div className="grid grid-cols-2 gap-md">
                    {q.opts!.map((o) => (
                      <button
                        key={o}
                        onClick={() => set(q.k, o)}
                        className={
                          'rounded-xl p-lg text-left transition-all ' +
                          (answers[q.k] === o
                            ? 'border-2 border-accent bg-accent-soft'
                            : 'hair bg-surface hover:bg-surface-low')
                        }
                      >
                        <Icon n={o.includes('model') ? 'person' : 'inventory_2'} cls="text-accent" />
                        <div className="font-medium mt-sm">{o}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between mt-xxl">
                <button
                  onClick={() => (qi > 0 ? setQi(qi - 1) : setStage(0))}
                  className="text-small text-muted hover:text-primary inline-flex items-center gap-base"
                >
                  <Icon n="arrow_back" cls="text-[18px]" /> Back
                </button>
                <PrimaryBtn onClick={next}>
                  {qi < questions.length - 1 ? 'Next' : 'Build prompt'}{' '}
                  <Icon n="arrow_forward" cls="text-[18px]" />
                </PrimaryBtn>
              </div>
            </div>
          )}

          {stage === 3 && (
            <div className="fade-in py-xl">
              <div className="text-micro uppercase text-accent mb-sm">Assembling your prompt</div>
              <div className="bg-primary text-on-primary/90 rounded-xl p-lg font-mono text-small leading-relaxed soft-shadow">
                <TypeOut
                  text={`A ${answers.mood || 'premium'} product photograph of ${answers.what || 'the product'}, target audience: ${answers.who || 'modern buyers'}, ${answers.model === 'With a model' ? 'featuring a human model,' : 'product-only composition,'} studio lighting, sharp focus, brand-consistent palette, 8 variations.`}
                />
              </div>
              <div className="flex items-center gap-sm mt-md text-small text-muted">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-accent"
                  style={{ animation: 'pulseSoft 1s infinite' }}
                ></span>{' '}
                Generating 8 creatives…
              </div>
            </div>
          )}

          {stage === 4 && (
            <div className="fade-in py-md">
              <div className="flex items-center justify-between mb-lg">
                <p className="text-small text-muted">
                  {answers.mood || 'Premium'} · {answers.model || 'Product only'} · 8 creatives
                </p>
                <div className="flex gap-sm">
                  <GhostBtn
                    onClick={() => {
                      setStage(0)
                      setQi(0)
                      setAnswers({})
                    }}
                  >
                    Tweak answers
                  </GhostBtn>
                  <PrimaryBtn onClick={() => nav('/dashboard')}>Save to library</PrimaryBtn>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-md">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
                  <div key={k} className="fade-up" style={{ animationDelay: k * 70 + 'ms' }}>
                    <div className="relative group rounded-lg hair overflow-hidden ph2 aspect-[3/4]">
                      <div className="absolute inset-0 bg-primary/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-sm">
                        <button className="w-9 h-9 rounded-lg bg-surface flex items-center justify-center">
                          <Icon n="download" cls="text-[18px]" />
                        </button>
                        <button className="w-9 h-9 rounded-lg bg-surface flex items-center justify-center">
                          <Icon n="refresh" cls="text-[18px]" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </Shell>
  )
}
