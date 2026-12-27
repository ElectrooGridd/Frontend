import { useId, useState } from 'react'
import { quickRechargeService, type QuickVerifyResponse } from '@/services/quickRechargeService'
import { Events, trackEvent } from '@/services/analytics'
import { lights } from '@/components/brand/lights'

type Step = 'meter' | 'confirm' | 'amount'

type Props = {
  onRequestWaitlist: (prefill: { meterNumber?: string; disco?: string }) => void
}

const STEPS: { key: Step; label: string }[] = [
  { key: 'meter', label: 'Meter number' },
  { key: 'confirm', label: 'Check the name' },
  { key: 'amount', label: 'Amount' },
]

const PRESETS = [500, 1000, 2000, 5000, 10000]
const MIN_AMOUNT = 500

const naira = (n: number) => `\u20A6${n.toLocaleString('en-NG')}`

const primaryBtn =
  'h-12 px-5 rounded-xl bg-current-600 text-white font-semibold text-base ' +
  'hover:bg-current-700 active:bg-current-800 transition-colors ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-current-600 ' +
  'disabled:bg-ink-200 disabled:text-ink-500 disabled:cursor-not-allowed'

const quietBtn =
  'h-12 px-5 rounded-xl border border-ink-300 text-ink-900 font-semibold text-base ' +
  'hover:bg-ink-100 transition-colors ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-current-600'

const field =
  'w-full h-14 rounded-xl border border-ink-300 bg-surface text-ink-950 ' +
  'placeholder:text-ink-400 transition-colors ' +
  'focus:outline-none focus:border-current-600 focus:ring-2 focus:ring-current-600/25 ' +
  'disabled:opacity-60'

/**
 * Buy on the fly: verify a meter and choose an amount without an account.
 * DISCO vending is not live yet, so the last step hands off to the waitlist
 * with the meter and DISCO already filled in.
 */
export function QuickRecharge({ onRequestWaitlist }: Props) {
  const [step, setStep] = useState<Step>('meter')
  const [meterNumber, setMeterNumber] = useState('')
  const [meter, setMeter] = useState<QuickVerifyResponse | null>(null)
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const meterId = useId()
  const amountId = useId()
  const errorId = useId()

  const stepIndex = STEPS.findIndex((s) => s.key === step)
  const amountValue = parseFloat(amount)
  const amountOk = !isNaN(amountValue) && amountValue >= MIN_AMOUNT

  const verify = async () => {
    setError('')
    const num = meterNumber.replace(/\s/g, '')
    trackEvent(Events.ClickVerifyMeter, { source: 'landing_quick_recharge' })
    if (!num || num.length < 6) {
      setError('Enter the full meter number. It is printed on your meter and on old receipts.')
      return
    }
    setLoading(true)
    try {
      const res = await quickRechargeService.verifyMeter(num)
      setMeter(res)
      trackEvent(Events.MeterVerificationSuccess, {
        source: 'landing_quick_recharge',
        disco: res.disco_name ?? '',
      })
      setStep('confirm')
      lights.surge()
    } catch (e) {
      lights.blackout()
      setError(e instanceof Error ? e.message : 'We could not check that meter. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const submitAmount = () => {
    setError('')
    if (!amountOk) {
      setError(`The least you can buy is ${naira(MIN_AMOUNT)}.`)
      return
    }
    if (!meter) return
    onRequestWaitlist({ meterNumber: meter.meter_number, disco: meter.disco_name })
  }

  const reset = () => {
    setStep('meter')
    setMeterNumber('')
    setMeter(null)
    setAmount('')
    setError('')
  }

  return (
    <div>
      {/* Progress: three segments and the name of the current step */}
      <div className="mb-6">
        <div className="flex gap-1.5" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span
              key={s.key}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                i <= stepIndex ? 'bg-current-600' : 'bg-ink-200'
              }`}
            />
          ))}
        </div>
        <p className="mt-3 text-sm text-ink-500">
          Step {stepIndex + 1} of {STEPS.length}
          <span className="mx-1.5 text-ink-300">/</span>
          <span className="font-semibold text-ink-900">{STEPS[stepIndex].label}</span>
        </p>
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mb-4 rounded-xl bg-clay-50 border border-clay-200 px-4 py-3 text-sm font-medium text-clay-800"
        >
          {error}
        </p>
      )}

      {step === 'meter' && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            verify()
          }}
        >
          <div>
            <label htmlFor={meterId} className="block text-sm font-semibold text-ink-900 mb-2">
              Meter number
            </label>
            <input
              id={meterId}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 45201234567"
              value={meterNumber}
              onChange={(e) => {
                setMeterNumber(e.target.value.replace(/[^0-9\s]/g, ''))
                lights.spark()
              }}
              disabled={loading}
              aria-describedby={error ? errorId : undefined}
              className={`${field} px-4 font-display text-xl font-semibold tracking-wide tnum`}
            />
          </div>
          <button type="submit" disabled={loading || !meterNumber.trim()} className={`${primaryBtn} w-full`}>
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Checking meter
              </span>
            ) : (
              'Verify meter'
            )}
          </button>
          <p className="text-sm text-ink-500">Nothing is charged at this step. We only look up the name on the meter.</p>
        </form>
      )}

      {step === 'confirm' && meter && (
        <div className="space-y-5 eg-enter">
          <div>
            <p className="text-sm text-ink-500">This meter belongs to</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink-950 leading-tight">{meter.customer_name}</p>
          </div>
          <dl className="border-y border-ink-200 divide-y divide-ink-200 text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-ink-500">Meter</dt>
              <dd className="font-semibold text-ink-900 tnum">{meter.meter_number}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-ink-500">DISCO</dt>
              <dd className="font-semibold text-ink-900 text-right">{meter.disco_name}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-ink-500">Type</dt>
              <dd className="font-semibold text-ink-900 capitalize">{meter.meter_type}</dd>
            </div>
          </dl>
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <button type="button" onClick={reset} className={`${quietBtn} sm:flex-1`}>
              Wrong meter
            </button>
            <button
              type="button"
              onClick={() => {
                setError('')
                setStep('amount')
              }}
              className={`${primaryBtn} sm:flex-1`}
            >
              Yes, continue
            </button>
          </div>
        </div>
      )}

      {step === 'amount' && (
        <form
          className="space-y-5 eg-enter"
          onSubmit={(e) => {
            e.preventDefault()
            submitAmount()
          }}
        >
          <div>
            <label htmlFor={amountId} className="block text-sm font-semibold text-ink-900 mb-2">
              How much?
            </label>
            <div className="relative">
              <span
                className="absolute left-4 top-1/2 -translate-y-1/2 font-display text-2xl font-bold text-ink-400"
                aria-hidden="true"
              >
                {'\u20A6'}
              </span>
              <input
                id={amountId}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={amount ? Number(amount).toLocaleString('en-NG') : ''}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                aria-describedby={error ? errorId : undefined}
                className={`${field} pl-11 pr-4 font-display text-3xl font-bold tnum`}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Common amounts">
            {PRESETS.map((n) => {
              const selected = amount === String(n)
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setAmount(String(n))}
                  aria-pressed={selected}
                  className={`h-11 px-4 rounded-full text-sm font-semibold tnum transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-current-600 ${
                    selected
                      ? 'bg-navy-800 text-white'
                      : 'bg-ink-100 text-ink-900 hover:bg-ink-200'
                  }`}
                >
                  {naira(n)}
                </button>
              )
            })}
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setError('')
                setStep('confirm')
              }}
              className={quietBtn}
            >
              Back
            </button>
            <button type="submit" disabled={!amountOk} className={`${primaryBtn} flex-1`}>
              {amountOk ? `Join waitlist for ${naira(amountValue)}` : 'Join waitlist'}
            </button>
          </div>
          {meter && (
            <p className="flex items-center justify-between gap-3 border-t border-ink-200 pt-4 text-sm text-ink-500">
              <span className="truncate">
                {meter.customer_name}, <span className="tnum">{meter.meter_number}</span>
              </span>
              <button
                type="button"
                onClick={reset}
                className="font-semibold text-current-700 hover:underline underline-offset-4 flex-shrink-0"
              >
                Change meter
              </button>
            </p>
          )}
        </form>
      )}
    </div>
  )
}
