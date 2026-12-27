import { useEffect } from 'react'
import { lights } from '@/components/brand/lights'

type Variant = 'info' | 'success' | 'warning' | 'danger'

type AlertBadgeProps = {
  variant?: Variant
  title?: string
  message: string
  className?: string
}

const variantStyles: Record<Variant, string> = {
  info: 'bg-navy-100 text-navy-900 border-navy-200',
  success: 'bg-leaf-100 text-leaf-800 border-leaf-700/20',
  warning: 'bg-sun-100 text-sun-800 border-sun-200',
  danger: 'bg-clay-50 text-clay-800 border-clay-200',
}

export function AlertBadge({ variant = 'info', title, message, className = '' }: AlertBadgeProps) {
  // An error takes the light for a moment, wherever there are window lights on the page.
  useEffect(() => {
    if (variant === 'danger') lights.blackout()
  }, [variant, message])

  return (
    <div className={`rounded-xl border px-4 py-3 font-body ${variantStyles[variant]} ${className}`} role="alert">
      {title && <p className="font-semibold mb-0.5">{title}</p>}
      <p className="text-sm font-medium">{message}</p>
    </div>
  )
}
