import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shell } from '@/components/layout/Shell'
import { TopBar } from '@/components/layout/TopBar'
import { PrimaryBtn } from '@/components/ui/Buttons'
import { Chip } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { Stagger } from '@/components/ui/Stagger'
import { ModelPicker } from '@/components/studio/ModelPicker'
import { PromptGallery } from '@/components/studio/PromptGallery'
import { useCategories } from '@/hooks/useCategories'

export const Ugc = () => {
  const nav = useNavigate()
  const { data: categories = [], isLoading: catLoading } = useCategories()
  const [modelId, setModelId] = useState<string | null>(null)
  const [toneId, setToneId] = useState<string | null>(null)
  const [promptId, setPromptId] = useState<string | null>(null)

  useEffect(() => {
    if (!toneId && categories.length > 0) setToneId(categories[0].id)
  }, [categories, toneId])

  useEffect(() => {
    setPromptId(null)
  }, [toneId])

  return (
    <Shell>
      <main className="md:ml-[248px] min-h-screen relative z-10">
        <TopBar
          title="UGC Video Studio"
          right={<PrimaryBtn onClick={() => nav('/dashboard')}>Generate video</PrimaryBtn>}
        />
        <div className="p-xl max-w-[1180px] mx-auto flex flex-col gap-xl">
          <Stagger i={0}>
            <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm">
              <ModelPicker modelType="i2v" selectedId={modelId} onChange={setModelId} />
            </div>
          </Stagger>

          <div className="grid lg:grid-cols-[360px_1fr] gap-lg">
            <Stagger i={1}>
              <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm flex flex-col gap-lg">
                <div>
                  <h2 className="text-h2 mb-md">Avatar</h2>
                  <div className="grid grid-cols-3 gap-sm">
                    {[0, 1, 2, 3, 4, 5].map((k) => (
                      <div
                        key={k}
                        className={
                          'aspect-[3/4] rounded-lg ' +
                          (k === 1 ? 'ph2 ring-2 ring-accent' : 'ph')
                        }
                      ></div>
                    ))}
                  </div>
                </div>
                <div>
                  <h2 className="text-h2 mb-md">Voice tone</h2>
                  {catLoading ? (
                    <div className="flex flex-wrap gap-sm">
                      {[0, 1, 2].map((k) => (
                        <div key={k} className="skeleton h-8 w-20 rounded-full"></div>
                      ))}
                    </div>
                  ) : categories.length === 0 ? (
                    <p className="text-small text-muted">
                      No tones configured yet. Add categories in the admin panel.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-sm">
                      {categories.map((c) => (
                        <Chip
                          key={c.id}
                          active={toneId === c.id}
                          onClick={() => setToneId(c.id)}
                        >
                          {c.emoji} {c.name}
                        </Chip>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Stagger>

            <Stagger i={2}>
              <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm flex flex-col">
                <h2 className="text-h2 mb-md">Script</h2>
                <textarea
                  rows={5}
                  placeholder="Write the line your avatar will deliver…"
                  className="bg-background hair rounded-xl p-md text-body focus:border-accent focus:ring-2 focus:ring-accent-soft outline-none transition-all resize-none"
                />
                <div className="mt-lg flex-1 rounded-xl ph3 aspect-video flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-surface/85 backdrop-blur hair flex items-center justify-center">
                    <Icon n="play_arrow" fill />
                  </div>
                </div>
              </div>
            </Stagger>
          </div>

          <Stagger i={3}>
            <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm">
              <PromptGallery
                categoryId={toneId}
                selectedId={promptId}
                onSelect={(p) => setPromptId(p.id)}
                label="Templates"
                columns={4}
                limit={8}
              />
            </div>
          </Stagger>
        </div>
      </main>
    </Shell>
  )
}
