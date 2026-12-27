import { type InputHTMLAttributes, forwardRef, useId } from 'react'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className = '', id, ...props }, ref) => {
    const auto = useId()
    const inputId = id ?? auto
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-semibold text-ink-900 mb-2">{label}</label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`
            w-full h-14 px-4 rounded-xl border bg-surface font-body text-base
            text-ink-950 placeholder:text-ink-400 transition-colors
            focus:outline-none focus:ring-2
            disabled:bg-ink-100 disabled:cursor-not-allowed
            ${error ? 'border-clay-700 focus:ring-clay-700/25' : 'border-ink-300 focus:border-current-600 focus:ring-current-600/25'}
            ${className}
          `}
          {...props}
        />
        {error && <p className="mt-1.5 text-sm font-medium text-clay-700">{error}</p>}
        {hint && !error && <p className="mt-1.5 text-sm text-ink-500">{hint}</p>}
      </div>
    )
  }
)
Input.displayName = 'Input'
