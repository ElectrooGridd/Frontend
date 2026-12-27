import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SEO } from '@/components/SEO'
import { ScrollIndicator } from '@/components/ScrollIndicator'
import { WaitlistModal } from '@/components/WaitlistModal'
import { Logo } from '@/components/brand/Logo'
import { Events, trackEvent } from '@/services/analytics'
import { QuickRecharge } from './QuickRecharge'
import { LightsCanvas } from './LightsCanvas'
import { MeterDevice } from './MeterDevice'
import { Reveal } from './Reveal'

/* ------------------------------------------------------------------ */
/*  Content                                                            */
/* ------------------------------------------------------------------ */

const discos = [
  'Ikeja Electric', 'Eko Electricity', 'Ibadan Disco', 'Abuja Disco',
  'Enugu Disco', 'Port Harcourt Disco', 'Jos Disco', 'Kaduna Disco',
  'Kano Disco', 'Benin Disco', 'Yola Disco',
]

const steps = [
  {
    title: 'Enter your meter number',
    description: 'Type the number printed on your meter. We check it with your DISCO straight away.',
  },
  {
    title: 'Check the name, choose an amount',
    description: 'You see the name on the meter before you pay, so money never goes to the wrong one. Buy from \u20A6500 to \u20A6100,000.',
  },
  {
    title: 'Pay and get your token',
    description: 'Pay securely. Your 20-digit token shows on screen and stays in your history.',
  },
]

const features = [
  {
    title: 'Verified before you pay',
    description: 'The customer name, DISCO and meter type come back from the DISCO before a single naira moves.',
  },
  {
    title: 'Every meter in one place',
    description: 'Save your home, your shop and your parents\u2019 house. Top up any of them in a few taps.',
  },
  {
    title: 'Every recharge on record',
    description: 'Tokens, amounts and dates are kept and searchable, so a lost token is never lost.',
  },
  {
    title: 'Usage you can read',
    description: 'Daily and weekly charts show where your units go, in naira and in kWh.',
  },
  {
    title: 'A warning before the dark',
    description: 'Low balance alerts reach you before your units run out.',
  },
  {
    title: 'Buy for someone else',
    description: 'Enter any meter number. You confirm the name first, every time.',
  },
]

const faqs = [
  { question: 'How quickly will I receive my token?', answer: 'Most tokens arrive within 5 seconds. During high traffic, it may take up to 60 seconds.' },
  { question: 'Which distribution companies do you support?', answer: 'We are onboarding all 11 DISCOs across Nigeria: Ikeja, Eko, Abuja, Ibadan, Enugu, Port Harcourt, Jos, Kaduna, Kano, Benin and Yola. Join the waitlist and we will email you when yours is live.' },
  { question: 'Is there a minimum recharge amount?', answer: 'Yes, the minimum is \u20A6500. The maximum is \u20A6100,000 per transaction.' },
  { question: 'Are there any service charges?', answer: 'No. There are no service fees. You pay exactly the amount you choose.' },
  { question: 'What if my token doesn\u2019t arrive?', answer: 'Check your recharge history for the status. Our support team can also resolve it quickly.' },
  { question: 'Can I recharge someone else\u2019s meter?', answer: 'Yes. Enter their meter number and confirm the name on it before you pay.' },
]

/* ------------------------------------------------------------------ */
/*  Shared classes                                                     */
/* ------------------------------------------------------------------ */

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-current-600'

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

const Bolt = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M13.5 1.5 4 13.5h6.2L8.9 22.5 20 9.6h-6.6l.1-8.1Z" />
  </svg>
)

/* ------------------------------------------------------------------ */
/*  How it works: steps beside a meter that plays them                 */
/* ------------------------------------------------------------------ */

function HowItWorks() {
  const [active, setActive] = useState(0)
  const [held, setHeld] = useState(false)
  const [inView, setInView] = useState(false)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Walk through the steps while the section is on screen and nobody is pointing at one.
  useEffect(() => {
    if (!inView || held) return
    const id = window.setInterval(() => setActive((a) => (a + 1) % steps.length), 3600)
    return () => window.clearInterval(id)
  }, [inView, held])

  return (
    <section ref={ref} id="how-it-works" className="scroll-mt-16 py-24 sm:py-32">
      <div className="max-w-6xl mx-auto px-5 sm:px-6">
        <Reveal className="max-w-3xl">
          <p className="font-display font-bold text-current-700">How it works</p>
          <h2 className="mt-3 font-display font-extrabold text-ink-950 tracking-tight text-5xl sm:text-7xl leading-[0.95] [text-wrap:balance]">
            Three steps, then light.
          </h2>
        </Reveal>

        <div className="mt-14 sm:mt-20 grid lg:grid-cols-[minmax(0,22rem)_1fr] gap-12 lg:gap-24 items-center">
          <Reveal className="flex justify-center pt-10 lg:pt-0">
            <MeterDevice step={active} />
          </Reveal>

          <ol onMouseLeave={() => setHeld(false)}>
            {steps.map((s, i) => {
              const on = i === active
              return (
                <Reveal as="li" key={s.title} delay={i * 90}>
                  <button
                    type="button"
                    onMouseEnter={() => { setHeld(true); setActive(i) }}
                    onFocus={() => { setHeld(true); setActive(i) }}
                    onBlur={() => setHeld(false)}
                    onClick={() => { setHeld(true); setActive(i) }}
                    aria-current={on ? 'step' : undefined}
                    className={`group relative w-full text-left grid grid-cols-[3.5rem_1fr] sm:grid-cols-[6rem_1fr] gap-x-4 py-7 sm:py-9 border-t border-ink-200 ${i === steps.length - 1 ? 'border-b' : ''} ${focusRing}`}
                  >
                    {/* progress along the top edge of the step being played */}
                    <span
                      key={`${i}-${on}-${held}`}
                      className={`absolute left-0 -top-px h-0.5 bg-current-600 ${on ? (held ? 'w-full' : 'eg-step-bar') : 'w-0'}`}
                      aria-hidden="true"
                    />
                    <span
                      className={`font-display font-extrabold leading-none tnum text-5xl sm:text-7xl transition-colors duration-500 ${on ? 'text-current-600' : 'text-ink-200'}`}
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <span>
                      <span className={`block font-display text-2xl sm:text-3xl font-bold transition-colors duration-500 ${on ? 'text-ink-950' : 'text-ink-500'}`}>
                        {s.title}
                      </span>
                      <span className={`mt-2 block text-lg leading-relaxed max-w-prose transition-colors duration-500 ${on ? 'text-ink-700' : 'text-ink-400'}`}>
                        {s.description}
                      </span>
                    </span>
                  </button>
                </Reveal>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function Landing() {
  useEffect(() => {
    trackEvent(Events.LandingPageView, { variant: 'home' })
  }, [])

  const [waitlistOpen, setWaitlistOpen] = useState(false)
  const [waitlistSource, setWaitlistSource] = useState<string>('landing_generic')
  const [waitlistPrefill, setWaitlistPrefill] = useState<{ meterNumber?: string; disco?: string }>({})
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const openWaitlist = (source: string, prefill: { meterNumber?: string; disco?: string } = {}) => {
    setWaitlistSource(source)
    setWaitlistPrefill(prefill)
    setWaitlistOpen(true)
  }

  const navLink = `rounded transition-colors ${focusRing} ${scrolled ? 'text-ink-700 hover:text-ink-950' : 'text-navy-200 hover:text-white'}`

  return (
    <>
      <SEO
        title="ElectroGrid – Prepaid Meter Recharge & Electricity Tokens in Nigeria"
        description="Recharge any prepaid electricity meter in Nigeria in seconds. Buy DISCO tokens instantly, track usage, and manage multiple meters from one dashboard."
        path="/"
      />
      <div className="min-h-screen flex flex-col bg-canvas text-ink-900 font-body overflow-x-hidden">
        <ScrollIndicator />

        {/* ───────────── NAV: clear over the night hero, solid once you scroll ───────────── */}
        <header
          className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow] duration-300 border-b ${
            scrolled ? 'bg-canvas/95 backdrop-blur border-ink-200' : 'bg-transparent border-transparent'
          }`}
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-6">
            <a href="/" aria-label="Electro Grid home" className={`rounded ${focusRing}`}>
              <Logo size={28} tone={scrolled ? 'navy' : 'light'} className="transition-colors duration-300" />
            </a>
            <nav aria-label="Page sections" className="hidden md:flex items-center gap-7 text-[15px] font-medium">
              <a href="#how-it-works" className={navLink}>How it works</a>
              <a href="#features" className={navLink}>What you get</a>
              <a href="#faq" className={navLink}>Questions</a>
            </nav>
            <button
              type="button"
              onClick={() => openWaitlist('landing_nav')}
              className={`inline-flex items-center justify-center h-10 px-4 rounded-lg text-sm font-bold transition-colors duration-300 ${focusRing} ${
                scrolled ? 'bg-navy-800 text-white hover:bg-navy-900' : 'bg-white text-navy-950 hover:bg-sun-200'
              }`}
            >
              Join waitlist
            </button>
          </div>
        </header>

        <main>
          {/* ───────────── HERO: a street at night, and the lights come on ───────────── */}
          <section id="quick-recharge" className="relative bg-navy-950 text-white">
            <LightsCanvas className="absolute inset-0 h-full w-full [mask-image:linear-gradient(to_bottom,rgb(0_0_0/0.9)_0%,rgb(0_0_0/0.16)_14%,rgb(0_0_0/0.16)_58%,black_80%)] lg:[mask-image:linear-gradient(to_right,rgb(0_0_0/0.16)_0%,rgb(0_0_0/0.16)_44%,black_66%)]" />
            <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-28 pb-24 sm:pt-40 sm:pb-36 grid lg:grid-cols-[1.15fr_1fr] gap-12 lg:gap-14 items-center">
              <div>
                <p className="eg-rise inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-sm font-semibold text-navy-100" style={d(0)}>
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-current-300 opacity-70 motion-safe:animate-ping" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-current-300" />
                  </span>
                  Rolling out DISCO by DISCO
                </p>
                <h1 className="mt-7 font-display font-extrabold tracking-tight leading-[0.92] text-[3.4rem] sm:text-[5.5rem] lg:text-[6.5rem]">
                  <span className="block eg-rise" style={d(90)}>
                    Buy <span className="eg-switch-on">light</span>
                  </span>
                  <span className="block eg-rise" style={d(180)}>in under</span>
                  <span className="block eg-rise" style={d(270)}>a minute.</span>
                </h1>
                <p className="eg-rise mt-8 text-xl sm:text-2xl text-navy-100 leading-snug max-w-[30rem]" style={d(380)}>
                  Enter your meter number, check the name on it, pay. No queue, no agent, no wahala.
                </p>
                <ul className="eg-rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-medium text-navy-200" style={d(470)}>
                  {['No account needed', 'No service fee', 'Open all day, every day'].map((t) => (
                    <li key={t} className="inline-flex items-center gap-2">
                      <Bolt className="h-4 w-4 text-sun-500" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="eg-rise relative w-full max-w-[28rem] lg:max-w-none lg:justify-self-end" style={d(320)}>
                {/* the lit window */}
                <div className="eg-glow absolute -inset-8 sm:-inset-12 rounded-[3rem] bg-[radial-gradient(closest-side,oklch(0.78_0.15_80/0.38),transparent)]" aria-hidden="true" />
                <div className="relative bg-surface text-ink-900 rounded-3xl p-6 sm:p-8 shadow-[0_30px_80px_-30px_oklch(0.78_0.15_80/0.55)]">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-ink-950">Check your meter</h2>
                      <p className="mt-1 mb-6 text-sm text-ink-500">It takes a few seconds and costs nothing.</p>
                    </div>
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-sun-500 text-navy-950">
                      <Bolt className="h-5 w-5" />
                    </span>
                  </div>
                  <QuickRecharge onRequestWaitlist={(prefill) => openWaitlist('landing_quick_recharge', prefill)} />
                </div>
              </div>
            </div>
          </section>

          {/* ───────────── DISCO BAND: tilted across the seam ───────────── */}
          <section aria-labelledby="discos-title" className="relative z-10 -mt-9 sm:-mt-12">
            <h2 id="discos-title" className="sr-only">The 11 DISCOs we are onboarding</h2>
            <div className="eg-marquee-wrap -mx-6 -rotate-[1.6deg] bg-sun-500 text-navy-950 py-4 sm:py-5 overflow-hidden shadow-[0_18px_40px_-20px_oklch(0.2_0.06_240/0.5)]">
              <ul className="eg-marquee flex w-max items-center font-display font-extrabold text-2xl sm:text-4xl tracking-tight whitespace-nowrap">
                {[...discos, ...discos].map((name, i) => (
                  <li key={i} aria-hidden={i >= discos.length} className="flex items-center">
                    <span className="px-5 sm:px-7">{name}</span>
                    <Bolt className="h-5 w-5 sm:h-7 sm:w-7 opacity-70" />
                  </li>
                ))}
              </ul>
            </div>
            <p className="max-w-6xl mx-auto px-5 sm:px-6 mt-8 text-sm font-semibold text-ink-500">
              Coming to all 11 DISCOs, one at a time.
            </p>
          </section>

          <HowItWorks />

          {/* ───────────── WHAT YOU GET: the teal room ───────────── */}
          <section id="features" className="relative scroll-mt-16 overflow-hidden bg-current-900 text-white py-24 sm:py-32">
            <Bolt className="pointer-events-none absolute -right-24 -top-16 h-[38rem] w-[38rem] text-current-800 opacity-60 rotate-12" />
            <div className="relative max-w-6xl mx-auto px-5 sm:px-6">
              <Reveal className="max-w-4xl">
                <p className="font-display font-bold text-current-300">What you get</p>
                <h2 className="mt-3 font-display font-extrabold tracking-tight text-5xl sm:text-7xl leading-[0.95] [text-wrap:balance]">
                  Built for the way Nigerians buy electricity.
                </h2>
              </Reveal>
              <dl className="mt-16 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
                {features.map((f, i) => (
                  <Reveal key={f.title} delay={(i % 3) * 90} className="group border-t border-white/15 py-8 transition-colors duration-300 hover:border-sun-500">
                    <dt className="flex items-baseline gap-3 font-display text-2xl font-bold transition-colors duration-300 group-hover:text-sun-500">
                      <Bolt className="h-4 w-4 flex-shrink-0 translate-y-0.5 text-current-300 transition-colors duration-300 group-hover:text-sun-500" />
                      {f.title}
                    </dt>
                    <dd className="mt-3 text-lg text-current-100 leading-relaxed">{f.description}</dd>
                  </Reveal>
                ))}
              </dl>
            </div>
          </section>

          {/* ───────────── FAQ ───────────── */}
          <section id="faq" className="scroll-mt-16 py-24 sm:py-32">
            <div className="max-w-6xl mx-auto px-5 sm:px-6 grid lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-20">
              <Reveal className="lg:sticky lg:top-28 lg:self-start">
                <p className="font-display font-bold text-current-700">Questions</p>
                <h2 className="mt-3 font-display font-extrabold text-ink-950 tracking-tight text-5xl sm:text-6xl leading-[0.95] [text-wrap:balance]">
                  Asked often, answered plainly.
                </h2>
                <p className="mt-5 text-lg text-ink-700 leading-relaxed max-w-md">
                  Not here? Write to <span className="font-semibold text-ink-950">support@electrogrid.ng</span>.
                </p>
              </Reveal>
              <div className="border-t border-ink-200">
                {faqs.map((faq, i) => (
                  <Reveal key={faq.question} delay={i * 50}>
                    <details className="group border-b border-ink-200">
                      <summary className={`flex items-center justify-between gap-6 py-6 cursor-pointer list-none [&::-webkit-details-marker]:hidden rounded ${focusRing}`}>
                        <span className="font-display text-xl sm:text-2xl font-bold text-ink-950 transition-colors group-hover:text-current-700">{faq.question}</span>
                        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-900 transition-all duration-300 group-hover:bg-current-600 group-hover:text-white group-open:rotate-45 group-open:bg-navy-950 group-open:text-white">
                          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                          </svg>
                        </span>
                      </summary>
                      <p className="pb-7 pr-14 text-lg text-ink-700 leading-relaxed max-w-prose">{faq.answer}</p>
                    </details>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* ───────────── CLOSING: back to the street ───────────── */}
          <section className="relative bg-navy-950 text-white overflow-hidden">
            <LightsCanvas
              origin={{ x: 0.5, y: 1 }}
              density={0.28}
              className="absolute inset-0 h-full w-full [mask-image:linear-gradient(to_top,black_0%,transparent_55%)]"
            />
            <Reveal className="relative max-w-6xl mx-auto px-5 sm:px-6 py-24 sm:py-36 text-center">
              <h2 className="font-display font-extrabold tracking-tight text-6xl sm:text-8xl lg:text-[8.5rem] leading-[0.9]">
                Be first <span className="text-sun-500">in line.</span>
              </h2>
              <p className="mt-7 mx-auto text-xl text-navy-100 leading-relaxed max-w-xl">
                We are switching on one DISCO at a time. Join the waitlist and we will email you the moment recharge goes live for yours.
              </p>
              <button
                type="button"
                onClick={() => openWaitlist('landing_final_cta')}
                className="group mt-10 inline-flex items-center justify-center gap-3 h-16 px-10 rounded-2xl bg-sun-500 text-navy-950 font-display font-extrabold text-xl transition-transform duration-300 hover:-translate-y-1 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-offset-navy-950 focus-visible:ring-sun-500"
              >
                Join the waitlist
                <Bolt className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125" />
              </button>
            </Reveal>
          </section>
        </main>

        {/* ───────────── FOOTER ───────────── */}
        <footer className="bg-navy-950 text-navy-200 border-t border-white/10">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <Logo size={24} tone="light" />
              <p className="mt-3 text-sm max-w-xs">Prepaid electricity for modern Nigeria.</p>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
              <a href="#features" className="hover:text-white transition-colors">What you get</a>
              <a href="#faq" className="hover:text-white transition-colors">Questions</a>
              <button type="button" onClick={() => openWaitlist('landing_footer')} className="hover:text-white transition-colors">
                Join the waitlist
              </button>
            </nav>
          </div>
          <div className="max-w-6xl mx-auto px-5 sm:px-6 pb-8 flex flex-col sm:flex-row justify-between gap-2 text-xs text-navy-300">
            <p>&copy; {new Date().getFullYear()} ElectroGrid. All rights reserved.</p>
            <p>support@electrogrid.ng</p>
          </div>
        </footer>
      </div>
      <WaitlistModal
        open={waitlistOpen}
        onClose={() => setWaitlistOpen(false)}
        source={waitlistSource}
        prefillMeter={waitlistPrefill.meterNumber}
        prefillDisco={waitlistPrefill.disco}
      />
    </>
  )
}
