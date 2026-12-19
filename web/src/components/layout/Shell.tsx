import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'

export const Shell = ({ children }: { children: ReactNode }) => (
  <div className="min-h-screen bg-background">
    <Sidebar />
    {children}
  </div>
)
