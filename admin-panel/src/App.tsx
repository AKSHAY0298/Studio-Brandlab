import { RouterProvider } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { router } from './router'
import { queryClient } from './lib/queryClient'
import { AdminAuthContext, useAdminAuthProvider } from './hooks/useAdminAuth'

function AuthWrapper({ children }: { children: React.ReactNode }) {
  const authState = useAdminAuthProvider()
  return <AdminAuthContext.Provider value={authState}>{children}</AdminAuthContext.Provider>
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthWrapper>
        <RouterProvider router={router} />
        <Toaster
          position="bottom-right"
          theme="dark"
          toastOptions={{
            style: {
              background: '#18142A',
              border: '1px solid #221C3A',
              color: '#FFFFFF',
            },
          }}
        />
      </AuthWrapper>
    </QueryClientProvider>
  )
}
