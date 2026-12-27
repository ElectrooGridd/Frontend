import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { SEO } from '@/components/SEO'
import { ScrollIndicator } from '@/components/ScrollIndicator'
import { WaitlistModal } from '@/components/WaitlistModal'
import { Logo } from '@/components/brand/Logo'
import { Bolt } from '@/components/brand/Bolt'
import { LightsCanvas } from '@/components/brand/LightsCanvas'
import { lights } from '@/components/brand/lights'
import { Events, trackEvent } from '@/services/analytics'
import { quickRechargeService, type QuickVerifyResponse } from '@/services/quickRechargeService'
import { Reveal } from './Reveal'

const DISCOS = ['IKEDC', 'EKEDC', 'AEDC', 'IBEDC', 'PHED', 'EEDC', 'KEDCO', 'JED', 'KAEDCO', 'BEDC', 'YEDC']

const STEPS = [
  { t: 'Verify your meter', d: 'Enter your meter number. We confirm the customer name with your DISCO.' },
  { t: 'Top up', d: 'Pay securely with card, bank, USSD or transfer, and get your token in seconds.' },
  { t: 'Track your usage', d: 'See your balance, recharge history and weekly usage in one dashboard.' },
]

const FAQS = [
  {
    q: 'How long does it take to get my token?',
    a: 'Most tokens arrive within 30 seconds of a successful payment. If your DISCO is experiencing delays, your purchase is queued and delivered as soon as their system confirms.',
  },
  {
    q: 'Is my payment secure?',
    a: 'Payments are processed by Paystack, a PCI-DSS Level 1 certified provider. We never see or store your card details.',
  },
  {
    q: 'Which DISCOs are supported?',
    a: 'We are onboarding all 11 Nigerian DISCOs: Ikeja (IKEDC), Eko (EKEDC), Abuja (AEDC), Ibadan (IBEDC), Port Harcourt (PHED), Enugu (EEDC), Kano (KEDCO), Jos (JED), Kaduna, Benin and Yola. Verify your meter and we will email you when yours is live.',
  },
  {
    q: 'What if I entered the wrong meter number?',
    a: 'We verify every meter against your DISCO before you pay. You will see the registered customer name and can cancel if anything looks wrong.',
  },
]

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

/** 45201234567 -> "4520 1234 567", the way it is printed on a meter card. */
const grouped = (digits: string) => digits.replace(/(\d{4})(?=\d)/g, '$1 ')

export function GetStarted() {
  const [meterNumber, setMeterNumber] = useState('')
  const [meterDetails, setMeterDetails] = useState<QuickVerifyResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [waitlistOpen, setWaitlistOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    trackEvent(Events.LandingPageView, { variant: 'campaign_get_started' })
  }, [])

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    trackEvent(Events.ClickVerifyMeter, { source: 'campaign_lp' })
    const num = meterNumber.replace(/\s/g, '')
    if (num.length < 6) {
      lights.blackout()
      setError('That looks too short. Enter the full number printed on your meter.')
      return
    }
    setLoading(true)
    try {
      const res = await quickRechargeService.verifyMeter(num)
      setMeterDetails(res)
      lights.surge()
      trackEvent(Events.MeterVerificationSuccess, {
        source: 'campaign_lp',
        disco: res.disco_name ?? '',
      })
    } catch (err) {
      lights.blackout()
      setError(err instanceof Error ? err.message : 'We could not check that meter. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const startOver = () => {
    setMeterDetails(null)
    setMeterNumber('')
    setError('')
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }

  const backToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 500)
  }

  return (
    <>
      <SEO
        title="Get Started – Recharge Your Prepaid Meter in Seconds"
        description="Verify your meter and buy DISCO electricity tokens in under a minute. Supports IKEDC, EKEDC, AEDC, IBEDC, PHED, EEDC, KEDCO, JED and more."
        path="/get-started"
      />
      <div className="min-h-screen bg-canvas text-ink-900 font-body overflow-x-hidden">
        <ScrollIndicator />

        {/* ───────────── HERO: the whole screen is the meter keypad ───────────── */}
        <section className="relative bg-navy-950 text-white">
          <LightsCanvas
            originX={0.3}
            originY={0.62}
            density={0.24}
            className="absolute inset-0 h-full w-full [mask-image:linear-gradient(to_bottom,black_0%,rgb(0_0_0/0.22)_22%,rgb(0_0_0/0.22)_70%,black_100%)]"
          />

          <header className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between">
            <Link to="/" aria-label="Electro Grid home" className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500">
              <Logo size={28} tone="light" />
            </Link>
            <button
              type="button"
              onClick={() => setWaitlistOpen(true)}
              className="inline-flex items-center justify-center h-10 px-4 rounded-lg bg-white text-navy-950 text-sm font-bold hover:bg-sun-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500"
            >
              Join waitlist
            </button>
          </header>

          <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 pt-12 pb-24 sm:pt-20 sm:pb-36">
            <p className="eg-rise inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-sm font-semibold text-navy-100" style={d(0)}>
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full rounded-full bg-current-300 opacity-70 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-current-300" />
              </span>
              Rolling out DISCO by DISCO
            </p>

            {!meterDetails ? (
              <form onSubmit={handleVerify} noValidate>
                <h1 className="eg-rise mt-7 font-display font-extrabold tracking-tight leading-[0.95] text-4xl sm:text-6xl max-w-3xl [text-wrap:balance]" style={d(90)}>
                  <label htmlFor="gs-meter">
                    Start with your <span className="eg-switch-on">meter number.</span>
                  </label>
                </h1>

                <div className="eg-rise mt-10 sm:mt-14" style={d(220)}>
                  <input
                    ref={inputRef}
                    id="gs-meter"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    autoFocus
                    value={grouped(meterNumber)}
                    onChange={(e) => {
                      setMeterNumber(e.target.value.replace(/[^0-9]/g, '').slice(0, 13))
                      setError('')
                      lights.spark()
                    }}
                    placeholder="0000 0000 000"
                    disabled={loading}
                    aria-invalid={error ? true : undefined}
                    aria-describedby="gs-meter-help"
                    className={`w-full bg-transparent border-0 border-b-4 pb-3 font-display font-extrabold tnum tracking-tight leading-none text-[clamp(2.4rem,10.5vw,8rem)] text-white caret-sun-500 placeholder:text-white/[0.13] transition-colors focus:outline-none focus:ring-0 disabled:opacity-60 ${
                      error ? 'border-clay-700' : 'border-white/20 focus:border-sun-500'
                    }`}
                  />
                  <p id="gs-meter-help" role={error ? 'alert' : undefined} className={`mt-4 text-base sm:text-lg ${error ? 'font-semibold text-sun-500' : 'text-navy-200'}`}>
                    {error || 'Nothing is charged at this step. We only look up the name on the meter.'}
                  </p>
                </div>

                <div className="eg-rise mt-9 flex flex-wrap items-center gap-x-6 gap-y-4" style={d(330)}>
                  <button
                    type="submit"
                    disabled={loading}
                    className="group inline-flex items-center justify-center gap-3 h-16 px-9 rounded-2xl bg-sun-500 text-navy-950 font-display font-extrabold text-xl transition-transform duration-300 hover:-translate-y-1 active:translate-y-0 disabled:opacity-70 disabled:hover:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-offset-navy-950 focus-visible:ring-sun-500"
                  >
                    {loading ? (
                      <>
                        <span className="h-5 w-5 rounded-full border-[3px] border-navy-950/30 border-t-navy-950 animate-spin" />
                        Checking with your DISCO
                      </>
                    ) : (
                      <>
                        Verify meter
                        <Bolt className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125" />
                      </>
                    )}
                  </button>
                  <p className="text-sm text-navy-300 max-w-xs">
                    By continuing you agree to ElectroGrid's Terms and Privacy Policy.
                  </p>
                </div>
              </form>
            ) : (
              <div aria-live="polite">
                <p className="eg-rise mt-7 font-display text-2xl sm:text-3xl font-bold text-navy-100" style={d(0)}>
                  This meter belongs to
                </p>
                <h1 className="eg-rise mt-3 font-display font-extrabold tracking-tight leading-[0.92] text-[clamp(2.6rem,9vw,7.5rem)] text-sun-500 [text-wrap:balance] [text-shadow:0_0_50px_oklch(0.78_0.15_80/0.45)]" style={d(120)}>
                  {meterDetails.customer_name}
                </h1>
                <dl className="eg-rise mt-9 flex flex-wrap gap-x-12 gap-y-5 border-t border-white/15 pt-7" style={d(260)}>
                  {[
                    ['Meter', grouped(meterDetails.meter_number)],
                    ['DISCO', meterDetails.disco_name],
                    ['Type', meterDetails.meter_type],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-sm font-semibold text-navy-300">{k}</dt>
                      <dd className="mt-1 font-display text-2xl font-bold capitalize tnum">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="eg-rise mt-10 flex flex-wrap items-center gap-x-6 gap-y-4" style={d(380)}>
                  <button
                    type="button"
                    onClick={() => setWaitlistOpen(true)}
                    className="group inline-flex items-center justify-center gap-3 h-16 px-9 rounded-2xl bg-sun-500 text-navy-950 font-display font-extrabold text-xl transition-transform duration-300 hover:-translate-y-1 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-offset-navy-950 focus-visible:ring-sun-500"
                  >
                    Get notified at launch
                    <Bolt className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125" />
                  </button>
                  <button
                    type="button"
                    onClick={startOver}
                    className="h-12 px-2 text-lg font-semibold text-navy-100 underline underline-offset-4 decoration-white/30 hover:decoration-white rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500"
                  >
                    Use a different meter
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ───────────── DISCO BAND ───────────── */}
        <section aria-labelledby="gs-discos" className="relative z-10 -mt-9 sm:-mt-12">
          <h2 id="gs-discos" className="sr-only">The DISCOs we are onboarding</h2>
          <div className="eg-marquee-wrap -mx-6 rotate-[1.6deg] bg-sun-500 text-navy-950 py-4 sm:py-5 overflow-hidden shadow-[0_18px_40px_-20px_oklch(0.2_0.06_240/0.5)]">
            <ul className="eg-marquee flex w-max items-center font-display font-extrabold text-2xl sm:text-4xl tracking-tight whitespace-nowrap">
              {[...DISCOS, ...DISCOS].map((name, i) => (
                <li key={i} aria-hidden={i >= DISCOS.length} className="flex items-center">
                  <span className="px-5 sm:px-7">{name}</span>
                  <Bolt className="h-5 w-5 sm:h-7 sm:w-7 opacity-70" />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ───────────── HOW IT WORKS ───────────── */}
        <section className="py-24 sm:py-32">
          <div className="max-w-6xl mx-auto px-5 sm:px-6">
            <Reveal>
              <p className="font-display font-bold text-current-700">How it works</p>
              <h2 className="mt-3 font-display font-extrabold text-ink-950 tracking-tight text-5xl sm:text-7xl leading-[0.95]">
                Three steps. Under a minute.
              </h2>
            </Reveal>
            <ol className="mt-14 grid md:grid-cols-3 gap-x-10">
              {STEPS.map((s, i) => (
                <Reveal as="li" key={s.t} delay={i * 110} className="group border-t-2 border-ink-950 pt-6 pb-10">
                  <span className="block font-display font-extrabold tnum leading-none text-8xl sm:text-9xl text-ink-200 transition-colors duration-500 group-hover:text-current-600" aria-hidden="true">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 font-display text-2xl sm:text-3xl font-bold text-ink-950">{s.t}</h3>
                  <p className="mt-2 text-lg text-ink-700 leading-relaxed">{s.d}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ───────────── FAQ: the teal room ───────────── */}
        <section className="relative overflow-hidden bg-current-900 text-white py-24 sm:py-32">
          <Bolt className="pointer-events-none absolute -left-28 -bottom-24 h-[36rem] w-[36rem] text-current-800 opacity-60 -rotate-12" />
          <div className="relative max-w-6xl mx-auto px-5 sm:px-6 grid lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-20">
            <Reveal className="lg:sticky lg:top-24 lg:self-start">
              <p className="font-display font-bold text-current-300">Questions</p>
              <h2 className="mt-3 font-display font-extrabold tracking-tight text-5xl sm:text-6xl leading-[0.95]">Answered.</h2>
            </Reveal>
            <div className="border-t border-white/15">
              {FAQS.map((f, i) => (
                <Reveal key={f.q} delay={i * 60}>
                  <details className="group border-b border-white/15">
                    <summary className="flex items-center justify-between gap-6 py-6 cursor-pointer list-none [&::-webkit-details-marker]:hidden rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500">
                      <span className="font-display text-xl sm:text-2xl font-bold transition-colors group-hover:text-sun-500">{f.q}</span>
                      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white/10 transition-all duration-300 group-open:rotate-45 group-open:bg-sun-500 group-open:text-navy-950">
                        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                          <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                        </svg>
                      </span>
                    </summary>
                    <p className="pb-7 pr-14 text-lg text-current-100 leading-relaxed max-w-prose">{f.a}</p>
                  </details>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ───────────── CLOSING ───────────── */}
        <section className="relative bg-navy-950 text-white overflow-hidden">
          <LightsCanvas
            originX={0.5}
            originY={1}
            density={0.28}
            className="absolute inset-0 h-full w-full [mask-image:linear-gradient(to_top,black_0%,transparent_55%)]"
          />
          <Reveal className="relative max-w-6xl mx-auto px-5 sm:px-6 py-24 sm:py-36 text-center">
            <h2 className="font-display font-extrabold tracking-tight text-5xl sm:text-7xl lg:text-8xl leading-[0.92] [text-wrap:balance]">
              Your meter number is <span className="text-sun-500">all we need.</span>
            </h2>
            <button
              type="button"
              onClick={backToTop}
              className="group mt-10 inline-flex items-center justify-center gap-3 h-16 px-10 rounded-2xl bg-sun-500 text-navy-950 font-display font-extrabold text-xl transition-transform duration-300 hover:-translate-y-1 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-offset-navy-950 focus-visible:ring-sun-500"
            >
              Verify my meter
              <Bolt className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125" />
            </button>
          </Reveal>
          <p className="relative bg-navy-950 border-t border-white/10 px-6 py-6 text-center text-xs text-navy-300">
            &copy; {new Date().getFullYear()} ElectroGrid. All rights reserved.
          </p>
        </section>
      </div>
      <WaitlistModal
        open={waitlistOpen}
        onClose={() => setWaitlistOpen(false)}
        source="get_started"
        prefillMeter={meterDetails?.meter_number}
        prefillDisco={meterDetails?.disco_name}
      />
    </>
  )
}
