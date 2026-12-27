import { type HTMLAttributes } from 'react'

type CardProps = HTMLAttributes<HTMLDivElement> & {
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const paddingMap = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
}

/** A quiet surface. Prefer rows with hairlines; reach for this only when one thing needs setting apart. */
export function Card({ padding = 'md', className = '', children, ...props }: CardProps) {
  return (
    <div className={`bg-surface rounded-2xl border border-ink-200 ${paddingMap[padding]} ${className}`} {...props}>
      {children}
    </div>
  )
}
