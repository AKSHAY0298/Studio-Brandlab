import type { ReactNode } from 'react'

interface StaggerProps {
  children: ReactNode
  i?: number
}

export const Stagger = ({ children, i = 0 }: StaggerProps) => (
  <div className="fade-up" style={{ animationDelay: i * 55 + 'ms' }}>
    {children}
  </div>
)
