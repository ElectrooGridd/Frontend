import { useState } from 'react'
import { groupDigits } from '@/lib/format'

type Props = {
  token: string
  /** Units bought, in kWh, shown in the corner when known. */
  units?: number
  size?: 'md' | 'lg'
  className?: string
}

/** The 20-digit token, set like a meter readout, with a copy button that confirms in place. */
export function TokenBlock({ token, units, size = 'md', className = '' }: Props) {
  const [copied, setCopied] = useState(false)

  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(token)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className={`rounded-2xl bg-navy-950 text-white px-5 py-5 sm:px-6 ${className}`}>
      <div className="flex items-center justify-between gap-4 text-xs font-semibold text-navy-300">
        <span>Your token</span>
        {units != null && <span className="text-sun-500 tnum">{units.toFixed(1)} kWh</span>}
      </div>
      <p
        className={`mt-3 font-display font-extrabold tnum tracking-wide text-sun-500 flex flex-wrap gap-x-3 gap-y-1 ${
          size === 'lg' ? 'text-3xl sm:text-4xl sm:gap-x-4' : 'text-2xl sm:text-3xl'
        }`}
      >
        {groupDigits(token)
          .split(' ')
          .map((g, i) => (
            <span key={i}>{g}</span>
          ))}
      </p>
      <button
        type="button"
        onClick={copy}
        className="mt-4 inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-white/10 text-sm font-semibold hover:bg-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
          {copied ? (
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          ) : (
            <>
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
            </>
          )}
        </svg>
        <span aria-live="polite">{copied ? 'Copied' : 'Copy token'}</span>
      </button>
    </div>
  )
}
