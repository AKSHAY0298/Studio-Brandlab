import { useState } from 'react'
import { httpsCallable } from 'firebase/functions'
import { Shell } from '@/components/layout/Shell'
import { PrimaryBtn } from '@/components/ui/Buttons'
import { Icon } from '@/components/ui/Icon'
import { ChatModelDropdown } from '@/components/studio/ChatModelDropdown'
import { functions } from '@/lib/firebase'

interface Msg {
  r: 'me' | 'ai'
  t: string
}

type ChatRole = 'user' | 'assistant'

const chatCompletion = httpsCallable<
  { modelId: string; messages: { role: ChatRole; content: string }[] },
  { reply: string }
>(functions, 'chatCompletion')

export const Chat = () => {
  const [msgs, setMsgs] = useState<Msg[]>([
    { r: 'ai', t: "Welcome back. Describe the asset you want and I'll generate it." },
  ])
  const [v, setV] = useState('')
  const [modelId, setModelId] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const send = async () => {
    const text = v.trim()
    if (!text || sending) return
    if (!modelId) return

    const next: Msg[] = [...msgs, { r: 'me', t: text }]
    setMsgs(next)
    setV('')
    setSending(true)

    try {
      const history = next.map((m) => ({
        role: (m.r === 'me' ? 'user' : 'assistant') as ChatRole,
        content: m.t,
      }))
      const res = await chatCompletion({ modelId, messages: history })
      setMsgs((m) => [...m, { r: 'ai', t: res.data.reply }])
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Something went wrong.'
      setMsgs((m) => [...m, { r: 'ai', t: `Error: ${detail}` }])
    } finally {
      setSending(false)
    }
  }

  return (
    <Shell>
      <main className="md:ml-[248px] min-h-screen relative z-10 flex">
        <section className="flex-1 flex flex-col hair-r">
          <div className="hair-b px-xl py-lg flex items-center justify-between gap-md">
            <h2 className="text-h2">New session</h2>
            <ChatModelDropdown selectedId={modelId} onChange={setModelId} />
          </div>
          <div className="flex-1 overflow-y-auto p-xl flex flex-col gap-xl">
            {msgs.map((m, i) => (
              <div
                key={i}
                className={'flex gap-md max-w-[640px] ' + (m.r === 'me' ? 'ml-auto flex-row-reverse' : '')}
              >
                <div
                  className={
                    'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ' +
                    (m.r === 'me' ? 'ph2' : 'bg-primary text-on-primary')
                  }
                >
                  {m.r === 'me' ? null : <Icon n="smart_toy" cls="text-[18px]" />}
                </div>
                <p className={'text-body ' + (m.r === 'me' ? 'text-right' : '')}>{m.t}</p>
              </div>
            ))}
            {sending && (
              <div className="flex gap-md max-w-[640px]">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-primary text-on-primary">
                  <Icon n="smart_toy" cls="text-[18px]" />
                </div>
                <p className="text-body text-muted">Thinking…</p>
              </div>
            )}
          </div>
          <div className="p-xl hair-t">
            <div className="bg-surface hair rounded-xl p-base flex items-end gap-sm focus-within:border-accent transition-colors">
              <textarea
                value={v}
                onChange={(e) => setV(e.target.value)}
                rows={1}
                placeholder="Message BrandStudio…"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    void send()
                  }
                }}
                className="flex-1 bg-transparent outline-none resize-none text-body p-sm"
              />
              <PrimaryBtn onClick={() => void send()} disabled={sending || !modelId || !v.trim()}>
                <Icon n={sending ? 'hourglass_empty' : 'arrow_upward'} cls="text-[18px]" />
              </PrimaryBtn>
            </div>
          </div>
        </section>
        <section className="w-[300px] hidden xl:block p-lg">
          <div className="text-micro uppercase text-muted mb-md">Generated this session</div>
          <div className="grid grid-cols-2 gap-sm">
            {(msgs.length > 2 ? [0, 1, 2, 3] : []).map((k) => (
              <div
                key={k}
                className="aspect-square rounded-lg ph2 fade-up"
                style={{ animationDelay: k * 60 + 'ms' }}
              ></div>
            ))}
            {msgs.length <= 2 && (
              <p className="col-span-2 text-small text-subtle">Assets will appear here.</p>
            )}
          </div>
        </section>
      </main>
    </Shell>
  )
}
