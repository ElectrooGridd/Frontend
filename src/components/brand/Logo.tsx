/** The three shapes of the mark, in a 681 450 570 660 viewBox. */
export const MARK_VIEWBOX = { x: 681, y: 450, w: 570, h: 660 }
export const MARK_PATHS = [
  'M727 450H1205a46 46 0 0 1 46 46V605q0 18-13 32L935 585q-5 0-4 4l17 60-232 2a46 46 0 0 1-35-46V496a46 46 0 0 1 46-46Z',
  'M695 666l309 54q5 0 4-4l-17-59 225-2a46 46 0 0 1 35 45V810a46 46 0 0 1-46 46H727a46 46 0 0 1-46-46V700q0-20 14-34Z',
  'M769 894H1163a197 214 0 0 1-394 0Z',
]

type LogoProps = {
  /** Height of the mark in px. The wordmark scales with it. */
  size?: number
  /** Show the "Electro Grid" wordmark beside the mark. */
  wordmark?: boolean
  /** 'navy' on light grounds, 'light' on the navy band. */
  tone?: 'navy' | 'light'
  className?: string
}

/**
 * The Electro Grid mark, redrawn as SVG from public/images/logo.png so it
 * stays sharp at nav size and takes its colour from the text colour instead
 * of a CSS filter. Replace the paths with the official vector when available.
 */
export function Logo({ size = 28, wordmark = true, tone = 'navy', className = '' }: LogoProps) {
  const colour = tone === 'navy' ? 'text-navy-800' : 'text-white'
  return (
    <span className={`inline-flex items-center gap-2.5 ${colour} ${className}`}>
      <svg
        viewBox="681 450 570 660"
        height={size}
        width={(size * 570) / 660}
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        {MARK_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
      {wordmark && (
        <span
          className="font-display font-bold tracking-tight leading-none"
          style={{ fontSize: Math.round(size * 0.68) }}
        >
          Electro Grid
        </span>
      )}
      {!wordmark && <span className="sr-only">Electro Grid</span>}
    </span>
  )
}
