type Tone = 'good' | 'wait' | 'bad' | 'quiet'

const tones: Record<Tone, string> = {
  good: 'text-leaf-700',
  wait: 'text-sun-800',
  bad: 'text-clay-700',
  quiet: 'text-ink-500',
}
const dots: Record<Tone, string> = {
  good: 'bg-leaf-700',
  wait: 'bg-sun-500',
  bad: 'bg-clay-700',
  quiet: 'bg-ink-300',
}

/** Maps a backend status to a plain word and a tone. */
export function readStatus(status: string | undefined): { word: string; tone: Tone } {
  const s = (status ?? '').toLowerCase()
  if (s === 'completed' || s === 'success' || s === 'successful') return { word: 'Successful', tone: 'good' }
  if (s === 'active') return { word: 'Active', tone: 'good' }
  if (s.includes('pending') || s === 'processing') return { word: 'Pending', tone: 'wait' }
  if (s === 'failed') return { word: 'Failed', tone: 'bad' }
  if (!s) return { word: 'Unknown', tone: 'quiet' }
  return { word: s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' '), tone: 'quiet' }
}

/** Status is always a word and a colour, never a colour alone. */
export function StatusWord({ status, className = '' }: { status: string | undefined; className?: string }) {
  const { word, tone } = readStatus(status)
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${tones[tone]} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dots[tone]}`} aria-hidden="true" />
      {word}
    </span>
  )
}
