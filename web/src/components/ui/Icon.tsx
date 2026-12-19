interface IconProps {
  n: string
  fill?: boolean
  cls?: string
}

export const Icon = ({ n, fill, cls = '' }: IconProps) => (
  <span className={'material-symbols-outlined ' + (fill ? 'ms-fill ' : '') + cls}>{n}</span>
)
