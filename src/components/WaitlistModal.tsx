import { useEffect, useState } from 'react'
import { waitlistService } from '@/services/waitlistService'
import { Events, trackEvent } from '@/services/analytics'

const DISCOS = [
  'Ikeja Electric (IKEDC)',
  'Eko Electricity (EKEDC)',
  'Abuja Disco (AEDC)',
  'Ibadan Disco (IBEDC)',
  'Port Harcourt Disco (PHED)',
  'Enugu Disco (EEDC)',
  'Kano Disco (KEDCO)',
  'Jos Disco (JED)',
  'Kaduna Disco (KAEDCO)',
  'Benin Disco (BEDC)',
  'Yola Disco (YEDC)',
]

type Props = {
  open: boolean
  onClose: () => void
  source?: string
  prefillMeter?: string
  prefillDisco?: string
}

export function WaitlistModal({ open, onClose, source, prefillMeter, prefillDisco }: Props) {
  const [email, setEmail] = useState('')
  const [disco, setDisco] = useState(prefillDisco ?? '')
  const [meter, setMeter] = useState(prefillMeter ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!open) return
    setDone(false)
    setError('')
    setEmail('')
    setDisco(prefillDisco ?? '')
    setMeter(prefillMeter ?? '')
  }, [open, prefillDisco, prefillMeter])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const trimmed = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid email')
      return
    }
    setLoading(true)
    try {
      await waitlistService.submit({
        email: trimmed,
        disco: disco || undefined,
        meterNumber: meter.trim() || undefined,
        source,
      })
      trackEvent(Events.JoinWaitlist, { source: source ?? 'landing', disco: disco || '' })
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 animate-fade-in font-body"
      role="dialog"
      aria-modal="true"
      aria-labelledby="waitlist-title"
    >
      <div className="absolute inset-0 bg-navy-950/60" onClick={onClose} aria-hidden />
      <div className="relative bg-surface rounded-t-3xl sm:rounded-3xl shadow-raised w-full sm:max-w-md max-h-[92vh] overflow-auto border border-ink-200 eg-enter">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 w-11 h-11 rounded-full hover:bg-ink-100 flex items-center justify-center text-ink-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-current-600"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {done ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-current-100 flex items-center justify-center text-current-700">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <h2 className="font-display text-2xl font-bold text-ink-950 mb-2">You're on the list.</h2>
            <p className="text-ink-700 mb-6 leading-relaxed">
              We'll email you the moment ElectroGrid goes live with your DISCO, and about nothing else.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="h-12 px-6 rounded-xl bg-current-600 hover:bg-current-700 text-white font-semibold transition-colors"
            >
              Got it
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-7 sm:p-8">
            <h2 id="waitlist-title" className="font-display text-2xl font-bold text-ink-950 mb-1.5 tracking-tight pr-10">
              Join the waitlist
            </h2>
            <p className="text-ink-700 mb-6 leading-relaxed">
              We're onboarding DISCOs one by one. Drop your email and we'll let you know the moment recharge goes live for your provider.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-ink-900 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoFocus
                  required
                  disabled={loading}
                  className="w-full h-12 px-4 rounded-xl border border-ink-300 bg-surface text-ink-950 text-base placeholder:text-ink-400 focus:outline-none focus:border-current-600 focus:ring-2 focus:ring-current-600/25 transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink-900 mb-1.5">
                  Your DISCO <span className="text-ink-500 font-normal">(optional)</span>
                </label>
                <select
                  value={disco}
                  onChange={(e) => setDisco(e.target.value)}
                  disabled={loading}
                  className="w-full h-12 px-4 rounded-xl border border-ink-300 bg-surface text-ink-950 text-base focus:outline-none focus:border-current-600 focus:ring-2 focus:ring-current-600/25 transition-colors"
                >
                  <option value="">Pick your provider</option>
                  {DISCOS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <p className="mt-1.5 text-sm text-ink-500">Helps us prioritise which DISCO to onboard first.</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink-900 mb-1.5">
                  Meter number <span className="text-ink-500 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={meter}
                  onChange={(e) => setMeter(e.target.value.replace(/[^0-9\s]/g, ''))}
                  placeholder="e.g. 45201234567"
                  disabled={loading}
                  className="w-full h-12 px-4 rounded-xl border border-ink-300 bg-surface text-ink-950 text-base placeholder:text-ink-400 focus:outline-none focus:border-current-600 focus:ring-2 focus:ring-current-600/25 transition-colors"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-clay-50 border border-clay-200 text-clay-800">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-current-600 hover:bg-current-700 active:bg-current-800 text-white font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Adding you…
                  </span>
                ) : (
                  'Join the waitlist'
                )}
              </button>

              <p className="text-sm text-ink-500 text-center leading-relaxed">
                We'll only email you about the launch. No marketing spam.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
