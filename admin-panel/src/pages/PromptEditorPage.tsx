import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { usePromptRealtime, useCreatePrompt, useUpdatePrompt } from '@/hooks/usePrompts'
import { useCategories } from '@/hooks/useCategories'
import { PromptForm } from '@/components/forms/PromptForm'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { PromptData } from '@/types/prompt'

export default function PromptEditorPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const isEdit = !!id

  const { prompt, loading: promptLoading } = usePromptRealtime(id ?? '')
  const { data: categories = [], isLoading: catLoading } = useCategories()
  const createMut = useCreatePrompt()
  const updateMut = useUpdatePrompt()

  useEffect(() => {
    if (isEdit && !promptLoading && !prompt) {
      navigate('/prompts', { replace: true })
    }
  }, [isEdit, promptLoading, prompt, navigate])

  const handleSubmit = async (
    data: Omit<PromptData, 'createdAt' | 'updatedAt' | 'viewCount' | 'likeCount' | 'useCount'>,
  ) => {
    if (isEdit && id) {
      await updateMut.mutateAsync({ id, data })
    } else {
      await createMut.mutateAsync(data)
    }
    navigate('/prompts')
  }

  const loading = (isEdit && promptLoading) || catLoading

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/prompts')}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div>
          <h2 className="text-xl font-bold text-textPrimary">
            {isEdit ? 'Edit Prompt' : 'New Prompt'}
          </h2>
          {isEdit && prompt && (
            <p className="text-sm text-textSecondary mt-0.5">{prompt.title}</p>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <PromptForm
          initial={prompt ?? undefined}
          categories={categories}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/prompts')}
          loading={createMut.isPending || updateMut.isPending}
        />
      )}
    </div>
  )
}
