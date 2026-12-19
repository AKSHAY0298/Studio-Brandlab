import { useEffect, useRef, useState } from 'react'
import { useApiModels } from '@/hooks/useApiModels'
import { Icon } from '@/components/ui/Icon'

interface ChatModelDropdownProps {
  selectedId: string | null
  onChange: (id: string) => void
}

export const ChatModelDropdown = ({ selectedId, onChange }: ChatModelDropdownProps) => {
  const { data: models = [], isLoading } = useApiModels('t2t')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Auto-select first model once loaded if nothing selected
  useEffect(() => {
    if (!selectedId && models.length > 0) onChange(models[0].id)
  }, [models, selectedId, onChange])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  if (isLoading) return <div className="skeleton h-9 w-44 rounded-lg" />

  if (models.length === 0) {
    return (
      <span className="text-small text-muted">
        No text models configured yet. Add one in the admin panel.
      </span>
    )
  }

  const selected = models.find((m) => m.id === selectedId) ?? null

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-sm px-md py-sm rounded-lg hair bg-surface hover:bg-surface-low transition-colors text-small"
      >
        {selected && (
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: '#' + selected.colorHex }}
          />
        )}
        <span className="font-medium">{selected?.displayName ?? 'Select model'}</span>
        <Icon n="expand_more" cls="text-[18px] text-muted" />
      </button>

      {open && (
        <div className="absolute left-0 mt-xs z-20 w-64 bg-surface hair rounded-xl soft-shadow-sm p-base flex flex-col gap-[2px]">
          {models.map((m) => {
            const active = m.id === selectedId
            return (
              <button
                key={m.id}
                onClick={() => {
                  onChange(m.id)
                  setOpen(false)
                }}
                className={
                  'flex items-center gap-sm px-sm py-sm rounded-lg text-left transition-colors ' +
                  (active ? 'bg-accent-soft' : 'hover:bg-surface-low')
                }
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: '#' + m.colorHex }}
                />
                <span className="flex-1 min-w-0">
                  <span className="block font-medium text-small truncate">{m.displayName}</span>
                  <span className="block text-micro text-muted font-mono">
                    {m.credits} cr · {m.eta}
                  </span>
                </span>
                {active && <Icon n="check" cls="text-[16px] text-accent" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
