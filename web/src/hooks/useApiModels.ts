import { useQuery } from '@tanstack/react-query'
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { ApiModelConfig, ModelType } from '@/types/apiModelConfig'

export function useApiModels(modelType?: ModelType | ModelType[]) {
  const key = Array.isArray(modelType) ? modelType.join(',') : (modelType ?? 'all')
  return useQuery<ApiModelConfig[]>({
    queryKey: ['api_models', 'active', key],
    queryFn: async () => {
      const q = query(
        collection(db, 'api_models'),
        where('isActive', '==', true),
        orderBy('order', 'asc'),
      )
      const snap = await getDocs(q)
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ApiModelConfig)
      if (!modelType) return all
      const want = Array.isArray(modelType) ? modelType : [modelType]
      return all.filter((m) => want.includes(m.modelType))
    },
  })
}
