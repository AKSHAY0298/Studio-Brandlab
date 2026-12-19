import { useEffect } from 'react'
import { useApiModels } from '@/hooks/useApiModels'
import type { ModelType } from '@/types/apiModelConfig'

interface ModelPickerProps {
  modelType: ModelType | ModelType[]
  selectedId: string | null
  onChange: (id: string) => void
  label?: string
}

export const ModelPicker = ({
  modelType,
  selectedId,
  onChange,
  label = 'Model',
}: ModelPickerProps) => {
  const { data: models = [], isLoading } = useApiModels(modelType)

  // Auto-select first model once loaded if nothing selected
  useEffect(() => {
    if (!selectedId && models.length > 0) onChange(models[0].id)
  }, [models, selectedId, onChange])

  return (
    <div>
      <h2 className="text-h2 mb-md">{label}</h2>
      {isLoading ? (
        <div className="flex flex-wrap gap-sm">
          {[0, 1, 2].map((k) => (
            <div key={k} className="skeleton h-16 w-48 rounded-xl"></div>
          ))}
        </div>
      ) : models.length === 0 ? (
        <p className="text-small text-muted">
          No models configured yet. Add an API model in the admin panel.
        </p>
      ) : (
        <div className="flex flex-wrap gap-sm">
          {models.map((m) => {
            const active = selectedId === m.id
            return (
              <button
                key={m.id}
                onClick={() => onChange(m.id)}
                className={
                  'flex items-center gap-sm px-md py-sm rounded-xl text-left transition-all ' +
                  (active
                    ? 'border-2 border-accent bg-accent-soft'
                    : 'hair bg-surface hover:bg-surface-low')
                }
              >
                <span
                  className="w-2 h-10 rounded-full shrink-0"
                  style={{ backgroundColor: '#' + m.colorHex }}
                />
                <div className="leading-tight">
                  <div className="flex items-center gap-base">
                    <span className="font-medium text-small">{m.displayName}</span>
                    {m.badge && (
                      <span
                        className="text-micro uppercase font-medium px-base py-[2px] rounded"
                        style={{
                          color: '#' + m.colorHex,
                          backgroundColor: '#' + m.colorHex + '20',
                        }}
                      >
                        {m.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-micro text-muted font-mono mt-xs">
                    {m.credits} cr · {m.eta}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
