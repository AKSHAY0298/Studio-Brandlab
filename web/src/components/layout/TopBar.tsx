import type { ReactNode } from 'react'

interface TopBarProps {
  title: string
  sub?: string
  right?: ReactNode
}

export const TopBar = ({ title, sub, right }: TopBarProps) => (
  <header className="hair-b bg-background/80 backdrop-blur sticky top-0 z-40">
    <div className="px-xl py-lg flex items-end justify-between">
      <div>
        <h1 className="text-h1">{title}</h1>
        {sub && <p className="text-mono font-mono text-muted mt-xs">{sub}</p>}
      </div>
      <div className="flex items-center gap-sm">{right}</div>
    </div>
  </header>
)
