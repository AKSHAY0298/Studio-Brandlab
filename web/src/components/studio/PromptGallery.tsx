import { usePrompts } from '@/hooks/usePrompts'
import type { Prompt } from '@/types/prompt'

interface PromptGalleryProps {
  categoryId: string | null
  selectedId: string | null
  onSelect: (prompt: Prompt) => void
  label?: string
  columns?: 2 | 3 | 4
  limit?: number
}

const PLACEHOLDERS = ['ph', 'ph2', 'ph3']

export const PromptGallery = ({
  categoryId,
  selectedId,
  onSelect,
  label = 'Templates',
  columns = 3,
  limit = 12,
}: PromptGalleryProps) => {
  const { data: prompts = [], isLoading } = usePrompts({ categoryId, limit })

  const gridCls =
    columns === 2
      ? 'grid grid-cols-2 gap-sm'
      : columns === 4
        ? 'grid grid-cols-2 md:grid-cols-4 gap-sm'
        : 'grid grid-cols-2 md:grid-cols-3 gap-sm'

  return (
    <div>
      {label && (
        <div className="flex items-center justify-between mb-md">
          <h2 className="text-h2">{label}</h2>
          {!isLoading && prompts.length > 0 && (
            <span className="text-micro font-mono text-subtle">{prompts.length}</span>
          )}
        </div>
      )}
      {isLoading ? (
        <div className={gridCls}>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <div key={k} className="skeleton aspect-[3/4] rounded-lg"></div>
          ))}
        </div>
      ) : prompts.length === 0 ? (
        <div className="hair rounded-xl bg-background p-lg text-center">
          <p className="text-small text-muted">
            {categoryId
              ? 'No templates in this category yet.'
              : 'No templates available yet.'}
          </p>
          <p className="text-micro text-subtle mt-xs">
            Add prompts in the admin panel to see them here.
          </p>
        </div>
      ) : (
        <div className={gridCls}>
          {prompts.map((p, i) => {
            const active = selectedId === p.id
            return (
              <button
                key={p.id}
                onClick={() => onSelect(p)}
                className={
                  'group relative rounded-lg overflow-hidden text-left transition-all ' +
                  (active ? 'ring-2 ring-accent' : 'hair hover:shadow-sm')
                }
              >
                <div className={'relative aspect-[3/4] ' + PLACEHOLDERS[i % PLACEHOLDERS.length]}>
                  {p.thumbnailUrl && (
                    <img
                      src={p.thumbnailUrl}
                      alt={p.title}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary/85 via-primary/30 to-transparent p-sm">
                    <div className="text-on-primary text-small font-medium leading-tight line-clamp-2">
                      {p.title}
                    </div>
                    {p.description && (
                      <div className="text-on-primary/70 text-micro mt-xs line-clamp-1">
                        {p.description}
                      </div>
                    )}
                  </div>
                  {active && (
                    <div className="absolute top-sm right-sm w-6 h-6 rounded-full bg-accent text-on-primary flex items-center justify-center">
                      <span className="material-symbols-outlined ms-fill text-[16px]">check</span>
                    </div>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
