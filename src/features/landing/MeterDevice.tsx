import { useEffect, useState } from 'react'

const SCREENS = [
  { label: 'Meter no.', value: '4520 1234 567', keys: true },
  { label: 'Name on meter', value: 'Confirmed', keys: false },
  { label: 'Token accepted', value: '4521 0937 6614 2080 5573', keys: true },
]

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '\u2190', '0', '\u21B5']

/**
 * A prepaid meter keypad that plays the step being described: the screen
 * types the value out one character at a time and the matching key lights
 * as it is "pressed". Purely illustrative, so it is hidden from assistive
 * technology; the steps beside it carry the meaning.
 */
export function MeterDevice({ step }: { step: number }) {
  const screen = SCREENS[step] ?? SCREENS[0]
  const [typed, setTyped] = useState(screen.value.length)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped(screen.value.length)
      return
    }
    setTyped(0)
    let i = 0
    const id = window.setInterval(() => {
      i += 1
      setTyped(i)
      if (i >= screen.value.length) window.clearInterval(id)
    }, screen.keys ? 55 : 40)
    return () => window.clearInterval(id)
  }, [screen])

  const done = typed >= screen.value.length
  const lastChar = screen.value[typed - 1]
  const pressed = screen.keys && !done ? lastChar : done && screen.keys ? '\u21B5' : null

  return (
    <div aria-hidden="true" className="relative w-full max-w-[19rem] select-none">
      {/* the wire it hangs from */}
      <div className="absolute left-1/2 -top-10 h-10 w-1 -translate-x-1/2 rounded-full bg-navy-950" />
      <div className="relative rounded-[2rem] bg-navy-950 p-5 shadow-raised">
        <div className="flex items-center justify-between px-1 pb-3">
          <span className="font-display text-[11px] font-bold tracking-[0.18em] text-navy-300">ELECTRO GRID</span>
          <span className={`h-2 w-2 rounded-full transition-colors duration-300 ${done ? 'bg-current-300' : 'bg-sun-500 eg-blink'}`} />
        </div>

        {/* LCD */}
        <div className="rounded-xl bg-[oklch(0.86_0.07_165)] px-4 py-3.5 shadow-[inset_0_2px_6px_oklch(0.2_0.06_240/0.35)]">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-current-950/70">{screen.label}</p>
          <p
            className={`mt-1 min-h-[3.5rem] font-display font-extrabold tnum leading-tight text-current-950 ${
              screen.value.length > 14 ? 'text-[1.35rem] tracking-wide' : 'text-[1.75rem] tracking-wider'
            }`}
          >
            {screen.value.slice(0, typed)}
            {!done && <span className="eg-blink">_</span>}
            {done && step === 1 && (
              <svg viewBox="0 0 16 16" className="ml-2 inline h-5 w-5 -translate-y-0.5" fill="none">
                <path d="M3 8.5l3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </p>
        </div>

        {/* Keypad */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {KEYS.map((k) => {
            const on = pressed === k
            return (
              <span
                key={k}
                className={`flex h-11 items-center justify-center rounded-xl font-display text-lg font-bold transition-all duration-150 ${
                  on ? 'bg-sun-500 text-navy-950 scale-95' : 'bg-white/[0.07] text-navy-200'
                }`}
              >
                {k}
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}
