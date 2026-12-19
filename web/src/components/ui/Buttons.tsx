import type { ReactNode, MouseEventHandler } from 'react'

interface BtnProps {
  children: ReactNode
  onClick?: MouseEventHandler<HTMLButtonElement>
  cls?: string
  disabled?: boolean
}

export const PrimaryBtn = ({ children, onClick, cls = '', disabled }: BtnProps) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={
      'px-lg py-sm rounded-xl bg-primary text-on-primary text-small font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-base disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:opacity-50 ' +
      cls
    }
  >
    {children}
  </button>
)

export const GhostBtn = ({ children, onClick, cls = '' }: BtnProps) => (
  <button
    onClick={onClick}
    className={
      'px-lg py-sm rounded-xl bg-surface hair text-primary text-small font-medium hover:bg-surface-low transition-colors inline-flex items-center gap-base ' +
      cls
    }
  >
    {children}
  </button>
)
