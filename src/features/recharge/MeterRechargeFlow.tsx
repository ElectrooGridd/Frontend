import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { NumberKeypad } from '@/components/NumberKeypad'
import { AlertBadge } from '@/components/AlertBadge'
import { useToast } from '@/components/ToastNotification'
import { metersService, type VerifyMeterResponse } from '@/services/metersService'
import { rechargesService, type RechargeTransaction } from '@/services/rechargesService'
import { Events, trackEvent } from '@/services/analytics'
import { useBillingStore } from '@/store/billingStore'
import { useRechargesStore } from '@/store/rechargesStore'
import { useMetersStore } from '@/store/metersStore'
import { useUserStore } from '@/store/userStore'
import type { MeterResponse } from '@/types/api'
import { TokenBlock } from '@/components/TokenBlock'
import { StatusWord } from '@/components/StatusWord'
import { Bolt } from '@/components/brand/Bolt'
import { LightsCanvas } from '@/components/brand/LightsCanvas'
import { lights } from '@/components/brand/lights'
import { groupDigits, naira } from '@/lib/format'

declare global {
  interface Window {
    PaystackPop: {
      setup(options: {
        key: string
        email: string
        amount: number
        ref: string
        currency?: string
        channels?: string[]
        onClose: () => void
        callback: (response: { reference: string }) => void
      }): { openIframe: () => void }
    }
  }
}

let paystackLoaded = false
function loadPaystackScript(): Promise<void> {
  if (paystackLoaded || window.PaystackPop) {
    paystackLoaded = true
    return Promise.resolve()
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://js.paystack.co/v1/inline.js'
    script.async = true
    script.onload = () => { paystackLoaded = true; resolve() }
    script.onerror = () => reject(new Error('Failed to load payment provider'))
    document.head.appendChild(script)
  })
}

const STEPS = ['Choose a meter', 'Check the name', 'Save the meter', 'Amount', 'Sending credit'] as const

const POLL_INTERVAL = 3000
const POLL_MAX = 20

type QuickRechargeState = {
  meterNumber: string
  meterDetails: { meter_number: string; customer_name: string; disco_name: string; meter_type: string; meter_id?: string; status: string }
  amount: string
}

export function MeterRechargeFlow() {
  const toast = useToast()
  const location = useLocation()
  const [step, setStep] = useState<number>(0)
  const [meterNumber, setMeterNumber] = useState('')
  const [meterDetails, setMeterDetails] = useState<VerifyMeterResponse | null>(null)
  const [meterId, setMeterId] = useState('')
  const [amount, setAmount] = useState('')
  const [, setIntentId] = useState('')
  const [rechargeId, setRechargeId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pollCount, setPollCount] = useState(0)
  const [completedRecharge, setCompletedRecharge] = useState<RechargeTransaction | null>(null)
  const [showNewMeter, setShowNewMeter] = useState(false)

  const linkedMeters = useMetersStore((s) => s.meters)
  const metersLoading = useMetersStore((s) => s.loading)

  // Fetch linked meters on mount
  useEffect(() => { useMetersStore.getState().fetch() }, [])

  const handleSelectLinkedMeter = (meter: MeterResponse) => {
    setMeterId(meter.id)
    setMeterDetails({
      customer_name: meter.customer_name,
      meter_number: meter.meter_number,
      disco_id: meter.disco_id,
      disco_code: '',
      disco_name: '',
      meter_type: meter.meter_type,
      status: meter.status,
      meter_id: meter.id,
    })
    // Already linked — skip verify, confirm, and link steps; go straight to amount
    setStep(3)
  }

  // Pre-fill from navigation state (dashboard top-up or quick recharge)
  useEffect(() => {
    const state = location.state as { quickRecharge?: QuickRechargeState; linkedMeter?: MeterResponse } | null

    // From dashboard "Top up" — skip straight to amount step
    if (state?.linkedMeter) {
      const meter = state.linkedMeter
      handleSelectLinkedMeter(meter)
      window.history.replaceState({}, '')
      return
    }

    if (!state?.quickRecharge) return
    const qr = state.quickRecharge
    // Re-verify the meter via the authenticated endpoint so we get a proper VerifyMeterResponse
    ;(async () => {
      setLoading(true)
      try {
        const res = await metersService.verify(qr.meterNumber)
        setMeterNumber(qr.meterNumber)
        setMeterDetails(res)
        setMeterId(res.meter_id ?? '')
        setAmount(qr.amount)
        // Jump to confirm step so user can confirm meter then proceed
        setStep(1)
      } catch {
        // If re-verify fails, just land on step 0 with meter number pre-filled
        setMeterNumber(qr.meterNumber)
      } finally {
        setLoading(false)
      }
    })()
    // Clear the navigation state so refresh doesn't re-trigger
    window.history.replaceState({}, '')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const reset = () => {
    setStep(0)
    setMeterNumber('')
    setMeterDetails(null)
    setMeterId('')
    setAmount('')
    setIntentId('')
    setRechargeId('')
    setError('')
    setPollCount(0)
    setCompletedRecharge(null)
    setShowNewMeter(false)
  }

  const handleVerify = async () => {
    setError('')
    trackEvent(Events.ClickVerifyMeter, { source: 'recharge_flow' })
    if (!meterNumber.trim()) { setError('Enter meter number'); return }
    setLoading(true)
    try {
      const res = await metersService.verify(meterNumber.trim())
      setMeterDetails(res)
      setMeterId(res.meter_id ?? '')
      trackEvent(Events.MeterVerificationSuccess, {
        source: 'recharge_flow',
        disco: (res as { disco_name?: string }).disco_name ?? '',
      })
      setStep(1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification failed')
    } finally { setLoading(false) }
  }

  const handleConfirmMeter = () => { setError(''); setStep(2) }
  const handleRejectMeter = () => { setMeterDetails(null); setMeterId(''); setStep(0) }

  const handleLink = async () => {
    setError('')
    if (!meterId) { setError('This meter is not registered in the system yet. Please contact support.'); return }
    setLoading(true)
    try {
      await metersService.linkMeter(meterId)
      useMetersStore.getState().refresh() // Update global meters list
      setStep(3)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Link failed')
    } finally { setLoading(false) }
  }

  const handleCreateIntent = async () => {
    setError('')
    const n = parseFloat(amount)
    if (isNaN(n) || n < 100) { setError('Enter at least \u20A6100'); return }
    trackEvent(Events.TopupStart, { amount_ngn: n, meter_id: meterId })
    setLoading(true)
    try {
      const res = await rechargesService.createIntent(meterId, n)
      setIntentId(res.intent_id)
      setRechargeId(res.recharge_id)

      // Open Paystack popup if we got payment details back
      if (res.paystack_public_key && res.payment_reference) {
        const userEmail = useUserStore.getState().user?.email
        if (!userEmail) { setError('Could not determine your email for payment'); setLoading(false); return }

        await loadPaystackScript()
        const handler = window.PaystackPop.setup({
          key: res.paystack_public_key,
          email: userEmail,
          amount: res.amount_kobo,
          ref: res.payment_reference,
          currency: 'NGN',
          channels: ['card', 'bank', 'ussd', 'bank_transfer', 'qr'],
          onClose: () => {
            setError('Payment cancelled. You can try again.')
            setLoading(false)
          },
          callback: (response) => {
            // Paystack popup succeeded — verify server-side
            rechargesService.verifyPayment(res.intent_id, response.reference)
              .then(() => {
                setStep(4) // Go to polling/status step
                setPollCount(0)
              })
              .catch((e) => {
                setError(e instanceof Error ? e.message : 'Payment verification failed')
              })
              .finally(() => {
                setLoading(false)
              })
          },
        })
        handler.openIframe()
      } else {
        // Paystack not configured — skip straight to polling (sandbox/demo mode)
        setStep(4)
        setPollCount(0)
        setLoading(false)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Create intent failed')
      setLoading(false)
    }
  }

  useEffect(() => {
    if (step !== 4 || !rechargeId || pollCount >= POLL_MAX) return
    const t = setInterval(async () => {
      try {
        const r = await rechargesService.getRecharge(rechargeId)
        const s = (r.status ?? '').toLowerCase()
        if (s === 'completed' || s === 'success') {
          toast.show('Recharge completed successfully', 'success')
          trackEvent(Events.PaymentSuccess, {
            amount_ngn: r.amount_kobo ? r.amount_kobo / 100 : Number(amount) || 0,
            recharge_id: rechargeId,
            currency: 'NGN',
          })
          useBillingStore.getState().refresh()
          useRechargesStore.getState().refresh()
          setCompletedRecharge(r)
          setStep(5)
          lights.surge()
          return
        }
        if (s === 'failed') { setError('Recharge failed'); return }
        setPollCount((c) => c + 1)
      } catch { setPollCount((c) => c + 1) }
    }, POLL_INTERVAL)
    return () => clearInterval(t)
  }, [step, rechargeId, pollCount, toast])

  const navigate = useNavigate()
  const amountValue = parseFloat(amount)
  const amountOk = !isNaN(amountValue) && amountValue >= 100
  const done = step === 5 && completedRecharge
  const failed = step === 4 && !!error
  const timedOut = step === 4 && !error && pollCount >= POLL_MAX

  return (
    <div className="max-w-xl mx-auto">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex h-11 items-center gap-1.5 text-[15px] font-semibold text-ink-700 hover:text-ink-950 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-current-600"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        Back
      </button>

      <h1 className="mt-3 font-display text-5xl sm:text-6xl font-extrabold text-ink-950 tracking-tight leading-[0.95]">
        {done ? 'Light is on its way.' : 'Top up your meter'}
      </h1>

      {/* Progress */}
      {!done && (
        <div className="mt-7">
          <div className="flex gap-1.5" aria-hidden="true">
            {STEPS.map((label, i) => (
              <span key={label} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i <= step ? 'bg-current-600' : 'bg-ink-200'}`} />
            ))}
          </div>
          <p className="mt-3 text-sm text-ink-500">
            Step {Math.min(step, STEPS.length - 1) + 1} of {STEPS.length}
            <span className="mx-1.5 text-ink-300">/</span>
            <span className="font-semibold text-ink-900">{STEPS[Math.min(step, STEPS.length - 1)]}</span>
          </p>
        </div>
      )}

      {error && step !== 4 && (
        <div className="mt-6">
          <AlertBadge variant="danger" message={error} />
        </div>
      )}

      <div className="mt-8">
        {/* STEP 0: Select linked meter or verify new */}
        {step === 0 && (
          <div className="eg-enter space-y-6">
            {linkedMeters.length > 0 && !showNewMeter ? (
              <>
                <div>
                  <h2 className="font-display text-2xl font-bold text-ink-950">Select a meter</h2>
                  <p className="mt-1 text-ink-700">Choose one of your saved meters, or add a new one.</p>
                </div>

                {metersLoading ? (
                  <div className="flex justify-center py-8" role="status" aria-label="Loading meters">
                    <div className="w-7 h-7 border-[3px] border-current-200 border-t-current-600 rounded-full animate-spin" />
                  </div>
                ) : (
                  <ul className="border-t border-ink-200">
                    {linkedMeters.map((meter) => (
                      <li key={meter.id} className="border-b border-ink-200">
                        <button
                          type="button"
                          onClick={() => handleSelectLinkedMeter(meter)}
                          className="group flex w-full items-center gap-4 py-4 text-left rounded-lg transition-colors hover:bg-current-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-current-600"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block font-display text-xl font-bold text-ink-950 truncate">{meter.customer_name || 'Meter'}</span>
                            <span className="mt-0.5 block text-ink-700 tnum">
                              {groupDigits(meter.meter_number)} <span className="text-ink-300">/</span> <span className="capitalize">{meter.meter_type}</span>
                            </span>
                          </span>
                          <StatusWord status={meter.status} />
                          <svg className="w-5 h-5 text-ink-400 transition-transform group-hover:translate-x-1 group-hover:text-current-700 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <Button variant="secondary" fullWidth onClick={() => setShowNewMeter(true)}>
                  Link a new meter
                </Button>
              </>
            ) : (
              <>
                <div>
                  <h2 className="font-display text-2xl font-bold text-ink-950">Verify your meter</h2>
                  <p className="mt-1 text-ink-700">Enter your prepaid or postpaid meter number.</p>
                </div>
                <Input
                  label="Meter number"
                  placeholder="e.g. 12345678901"
                  inputMode="numeric"
                  value={meterNumber}
                  onChange={(e) => setMeterNumber(e.target.value)}
                  disabled={loading}
                  className="font-display text-xl font-semibold tracking-wide tnum"
                />
                <Button size="lg" fullWidth loading={loading} onClick={handleVerify}>
                  Verify meter
                </Button>
                {linkedMeters.length > 0 && (
                  <Button variant="ghost" fullWidth onClick={() => setShowNewMeter(false)}>
                    Back to my meters
                  </Button>
                )}
              </>
            )}
          </div>
        )}

        {/* STEP 1: Confirm meter */}
        {step === 1 && meterDetails && (
          <div className="eg-enter space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink-950">Is this your meter?</h2>
              <p className="mt-3 text-sm text-ink-500">It belongs to</p>
              <p className="mt-0.5 font-display text-4xl font-extrabold text-ink-950 leading-tight">{meterDetails.customer_name || '\u2014'}</p>
            </div>

            <dl className="border-y border-ink-200 divide-y divide-ink-200">
              <DetailRow label="Customer" value={meterDetails.customer_name || '\u2014'} />
              <DetailRow label="Meter number" value={groupDigits(meterDetails.meter_number) || '\u2014'} />
              <DetailRow label="Disco" value={meterDetails.disco_name || '\u2014'} />
              <DetailRow label="Meter type" value={cap(meterDetails.meter_type) || '\u2014'} />
              <DetailRow label="Status" value={cap(meterDetails.status) || '\u2014'} />
            </dl>

            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <Button variant="secondary" size="lg" fullWidth onClick={handleRejectMeter}>
                No, try another
              </Button>
              <Button size="lg" fullWidth onClick={handleConfirmMeter}>
                Yes, continue
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: Link meter */}
        {step === 2 && (
          <div className="eg-enter space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink-950">Link meter to account</h2>
              <p className="mt-1 text-ink-700">Save it once and skip these steps next time.</p>
            </div>

            {meterDetails && (
              <div className="border-y border-ink-200 py-4">
                <p className="font-display text-xl font-bold text-ink-950">{meterDetails.customer_name || meterDetails.disco_name}</p>
                <p className="mt-0.5 text-ink-700 tnum">
                  {groupDigits(meterDetails.meter_number)}
                  {meterDetails.disco_name && <> <span className="text-ink-300">/</span> {meterDetails.disco_name}</>}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <Button size="lg" fullWidth loading={loading} onClick={handleLink}>
                Link & recharge
              </Button>
              <Button variant="secondary" size="lg" fullWidth onClick={() => setStep(3)}>
                Skip, just recharge
              </Button>
              <Button variant="ghost" fullWidth onClick={() => setStep(1)}>
                Back
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Enter amount */}
        {step === 3 && (
          <div className="eg-enter space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink-950">Enter amount</h2>
              {meterDetails && (
                <p className="mt-1 text-ink-700">
                  For {meterDetails.customer_name || 'meter'}, <span className="tnum">{groupDigits(meterDetails.meter_number)}</span>
                </p>
              )}
            </div>

            {/* The amount is the hero of this step */}
            <p className="flex items-baseline gap-2 border-b-4 border-ink-950 pb-3 font-display font-extrabold tracking-tight" aria-live="polite">
              <span className="text-4xl sm:text-5xl text-ink-400">{'\u20A6'}</span>
              <span className={`tnum leading-none text-[clamp(3.5rem,17vw,6.5rem)] ${amount ? 'text-ink-950' : 'text-ink-200'}`}>
                {amount ? (isNaN(amountValue) ? '0' : amountValue.toLocaleString('en-NG')) : '0'}
              </span>
            </p>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Common amounts">
              {[1000, 2000, 5000, 10000].map((n) => {
                const selected = amount === String(n)
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setAmount(String(n))}
                    aria-pressed={selected}
                    className={`h-11 px-5 rounded-full text-[15px] font-semibold tnum transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-current-600 ${
                      selected ? 'bg-current-600 text-white' : 'bg-ink-100 text-ink-900 hover:bg-ink-200'
                    }`}
                  >
                    {naira(n)}
                  </button>
                )
              })}
            </div>

            <NumberKeypad value={amount} onChange={setAmount} decimal />

            <Button size="lg" fullWidth loading={loading} onClick={handleCreateIntent} disabled={!amount || !amountOk}>
              {amountOk ? `Pay ${naira(amountValue)}` : 'Top up meter'}
            </Button>

            <Button variant="ghost" fullWidth onClick={() => setStep(2)}>
              Back
            </Button>
          </div>
        )}

        {/* STEP 4: Processing / polling */}
        {step === 4 && (
          <div className="eg-enter relative overflow-hidden rounded-[2rem] bg-navy-950 text-white">
            <LightsCanvas pitch={22} density={failed ? 0.02 : 0.3} originX={0.5} originY={0.5} className="absolute inset-0 h-full w-full [mask-image:radial-gradient(closest-side,transparent_70%,black_130%)]" />
            <div className="relative px-6 py-16 text-center" role="status">
              {failed ? (
                <>
                  <h2 className="font-display text-3xl font-extrabold">This recharge did not go through.</h2>
                  <p className="mt-3 text-navy-200">{error}. If you were charged, your history will show the payment and support can trace it.</p>
                  <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
                    <Link to="/recharge/history" className="inline-flex h-12 items-center justify-center rounded-xl bg-white/10 px-5 font-semibold hover:bg-white/20 transition-colors">Open history</Link>
                    <button type="button" onClick={reset} className="h-12 rounded-xl bg-sun-500 px-5 font-bold text-navy-950">Start again</button>
                  </div>
                </>
              ) : timedOut ? (
                <>
                  <h2 className="font-display text-3xl font-extrabold">Still waiting on your DISCO.</h2>
                  <p className="mt-3 text-navy-200">Your payment is safe. The token will appear in your history as soon as it arrives.</p>
                  <Link to="/recharge/history" className="mt-8 inline-flex h-12 items-center justify-center rounded-xl bg-sun-500 px-5 font-bold text-navy-950">Open history</Link>
                </>
              ) : (
                <>
                  <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-sun-500 text-navy-950 eg-glow">
                    <Bolt className="h-9 w-9" />
                  </span>
                  <h2 className="mt-6 font-display text-3xl font-extrabold">Processing recharge</h2>
                  <p className="mt-2 text-navy-200">Hang tight, we're sending credit to your meter.</p>
                </>
              )}
            </div>
          </div>
        )}

        {/* STEP 5: Recharge complete */}
        {done && (
          <div className="eg-enter space-y-7">
            <p className="text-lg text-ink-700">Recharge successful. Your meter has been credited.</p>

            {completedRecharge.token && (
              <TokenBlock
                token={completedRecharge.token}
                units={completedRecharge.units_milli != null ? completedRecharge.units_milli / 1000 : undefined}
                size="lg"
              />
            )}

            <dl className="border-y border-ink-200 divide-y divide-ink-200">
              {completedRecharge.amount_kobo != null && <DetailRow label="Amount" value={naira(completedRecharge.amount_kobo / 100)} />}
              {completedRecharge.units_milli != null && <DetailRow label="Units" value={`${(completedRecharge.units_milli / 1000).toFixed(1)} kWh`} />}
              {meterDetails && (
                <>
                  <DetailRow label="Meter" value={groupDigits(meterDetails.meter_number)} />
                  {meterDetails.disco_name && <DetailRow label="Disco" value={meterDetails.disco_name} />}
                  <DetailRow label="Customer" value={meterDetails.customer_name} />
                </>
              )}
              <DetailRow label="Status" value="Completed" />
            </dl>

            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <Link to="/recharge/history" className="flex-1">
                <Button variant="secondary" size="lg" fullWidth>
                  View history
                </Button>
              </Link>
              <Button size="lg" fullWidth onClick={reset} className="flex-1">
                New recharge
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function cap(s: string | undefined): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''
}

/* ─── Detail row helper ─── */
function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-3.5">
      <dt className="text-ink-500">{label}</dt>
      <dd className="font-semibold text-ink-950 text-right tnum">{value}</dd>
    </div>
  )
}
