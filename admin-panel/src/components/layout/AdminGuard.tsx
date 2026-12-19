import { Navigate } from 'react-router-dom'
import { useAdminAuth } from '@/hooks/useAdminAuth'
import { Skeleton } from '@/components/ui/skeleton'

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading } = useAdminAuth()

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-bgDark">
        <div className="space-y-3 w-64">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-8 w-1/2" />
        </div>
      </div>
    )
  }

  if (!user || !isAdmin) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
