import type { ReactNode, MouseEventHandler } from 'react'

interface ChipProps {
  active?: boolean
  children: ReactNode
  onClick?: MouseEventHandler<HTMLButtonElement>
}

export const Chip = ({ active, children, onClick }: ChipProps) => (
  <button
    onClick={onClick}
    className={
      'px-md py-base rounded-full text-small font-medium transition-colors ' +
      (active
        ? 'bg-accent-soft text-accent border border-accent'
        : 'bg-surface hair text-muted hover:text-primary')
    }
  >
    {children}
  </button>
)
