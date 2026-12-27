import { type ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  loading?: boolean
  fullWidth?: boolean
}

const variants: Record<Variant, string> = {
  primary:
    'bg-current-600 text-white hover:bg-current-700 active:bg-current-800 disabled:bg-ink-200 disabled:text-ink-500',
  secondary:
    'bg-surface text-ink-900 border border-ink-300 hover:bg-ink-100 disabled:text-ink-400',
  danger: 'bg-clay-700 text-white hover:bg-clay-800 disabled:bg-ink-200 disabled:text-ink-500',
  ghost: 'bg-transparent text-current-700 hover:bg-current-50 disabled:text-ink-400',
}

const sizes: Record<Size, string> = {
  sm: 'h-10 px-4 text-sm rounded-lg',
  md: 'h-12 px-5 text-base rounded-xl',
  lg: 'h-14 px-6 text-lg rounded-xl',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth,
  className = '',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`
        inline-flex items-center justify-center font-body font-semibold transition-colors
        focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-current-600
        disabled:cursor-not-allowed
        ${variants[variant]} ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      disabled={disabled ?? loading}
      {...props}
    >
      {loading ? (
        <>
          <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
          One moment
        </>
      ) : (
        children
      )}
    </button>
  )
}
