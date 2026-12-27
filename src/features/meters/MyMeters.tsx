import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMetersStore } from '@/store/metersStore'
import { metersService, type VerifyMeterResponse } from '@/services/metersService'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { AlertBadge } from '@/components/AlertBadge'
import { useToast } from '@/components/ToastNotification'
import type { MeterResponse } from '@/types/api'
import { StatusWord } from '@/components/StatusWord'
import { Bolt } from '@/components/brand/Bolt'
import { groupDigits } from '@/lib/format'

export function MyMeters() {
  const toast = useToast()
  const meters = useMetersStore((s) => s.meters)
  const loading = useMetersStore((s) => s.loading)
  const fetchError = useMetersStore((s) => s.error)

  const [showLink, setShowLink] = useState(false)
  const [linkStep, setLinkStep] = useState<'input' | 'confirm' | 'linking'>('input')
  const [meterNumber, setMeterNumber] = useState('')
  const [verifiedMeter, setVerifiedMeter] = useState<VerifyMeterResponse | null>(null)
  const [verifyLoading, setVerifyLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { useMetersStore.getState().fetch() }, [])

  const resetLink = () => {
    setShowLink(false)
    setLinkStep('input')
    setMeterNumber('')
    setVerifiedMeter(null)
    setError('')
  }

  const handleVerify = async () => {
    setError('')
    if (!meterNumber.trim()) { setError('Enter a meter number'); return }
    setVerifyLoading(true)
    try {
      const res = await metersService.verify(meterNumber.trim())
      setVerifiedMeter(res)
      setLinkStep('confirm')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Meter not found')
    } finally { setVerifyLoading(false) }
  }

  const handleLink = async () => {
    if (!verifiedMeter?.meter_id) {
      setError('This meter is not registered in the system yet. Contact support.')
      return
    }
    setLinkStep('linking')
    setError('')
    try {
      await metersService.linkMeter(verifiedMeter.meter_id)
      await useMetersStore.getState().refresh()
      toast.show('Meter linked successfully', 'success')
      resetLink()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to link meter')
      setLinkStep('confirm')
    }
  }

  const figures = [
    { label: 'Linked', value: meters.length },
    { label: 'Active', value: meters.filter((m) => m.status === 'active').length },
    { label: 'Prepaid', value: meters.filter((m) => m.meter_type?.toLowerCase() === 'prepaid').length },
  ]

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl sm:text-6xl font-extrabold text-ink-950 tracking-tight leading-[0.95]">My Meters</h1>
          <p className="mt-3 text-lg text-ink-700">Every meter you top up, in one place.</p>
        </div>
        {!showLink && (
          <Button onClick={() => setShowLink(true)}>
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" strokeWidth={2.4} stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
            Link Meter
          </Button>
        )}
      </div>

      {/* Figures */}
      <dl className="mt-8 grid grid-cols-3 border-y border-ink-200 divide-x divide-ink-200">
        {figures.map(({ label, value }) => (
          <div key={label} className="py-4 px-4 first:pl-0">
            <dt className="text-sm font-medium text-ink-500">{label}</dt>
            <dd className="mt-0.5 font-display text-4xl font-extrabold text-ink-950 tnum">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Link a meter, inline */}
      {showLink && (
        <section aria-labelledby="link-title" className="eg-enter mt-8 rounded-3xl bg-surface border border-ink-200 p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 id="link-title" className="font-display text-2xl font-bold text-ink-950">Link New Meter</h2>
            <button type="button" onClick={resetLink} aria-label="Close" className="h-11 w-11 flex items-center justify-center rounded-full hover:bg-ink-100 transition-colors text-ink-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-current-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          {error && <AlertBadge variant="danger" message={error} />}

          {linkStep === 'input' && (
            <div className="space-y-4">
              <Input
                label="Meter number"
                placeholder="e.g. 12345678901"
                inputMode="numeric"
                value={meterNumber}
                onChange={(e) => setMeterNumber(e.target.value)}
                disabled={verifyLoading}
                className="font-display text-xl font-semibold tracking-wide tnum"
              />
              <Button size="lg" fullWidth loading={verifyLoading} onClick={handleVerify}>
                Verify meter
              </Button>
            </div>
          )}

          {linkStep === 'confirm' && verifiedMeter && (
            <div className="space-y-5">
              <div>
                <p className="text-sm text-ink-500">This meter belongs to</p>
                <p className="mt-0.5 font-display text-3xl font-extrabold text-ink-950 leading-tight">{verifiedMeter.customer_name || '\u2014'}</p>
              </div>
              <dl className="border-y border-ink-200 divide-y divide-ink-200">
                <DetailRow label="Customer" value={verifiedMeter.customer_name || '\u2014'} />
                <DetailRow label="Meter number" value={groupDigits(verifiedMeter.meter_number) || '\u2014'} />
                <DetailRow label="Disco" value={verifiedMeter.disco_name || '\u2014'} />
                <DetailRow label="Type" value={verifiedMeter.meter_type || '\u2014'} />
                <DetailRow label="Status" value={verifiedMeter.status || '\u2014'} />
              </dl>

              <div className="flex flex-col-reverse sm:flex-row gap-3">
                <Button variant="secondary" size="lg" fullWidth onClick={() => { setLinkStep('input'); setVerifiedMeter(null); setError('') }}>
                  Try another
                </Button>
                <Button size="lg" fullWidth onClick={handleLink}>
                  Link meter
                </Button>
              </div>
            </div>
          )}

          {linkStep === 'linking' && (
            <div className="text-center py-8" role="status">
              <div className="w-8 h-8 border-[3px] border-current-200 border-t-current-600 rounded-full animate-spin mx-auto" />
              <p className="text-ink-700 mt-3">Linking meter...</p>
            </div>
          )}
        </section>
      )}

      {/* Meters list */}
      <div className="mt-8">
        {loading ? (
          <div className="border-t border-ink-200" role="status" aria-label="Loading meters">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center justify-between border-b border-ink-200 py-6">
                <div className="h-8 w-48 animate-pulse rounded-lg bg-ink-200" />
                <div className="h-11 w-28 animate-pulse rounded-xl bg-ink-200" />
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <AlertBadge variant="danger" message={fetchError} />
        ) : meters.length === 0 ? (
          <div className="border-y border-ink-200 py-16 text-center">
            <p className="font-display text-3xl font-bold text-ink-950">No meters linked yet</p>
            <p className="mt-2 mb-6 text-ink-700 max-w-sm mx-auto">Link a meter once and topping it up takes two taps: pick it, enter an amount.</p>
            {!showLink && (
              <Button size="lg" onClick={() => setShowLink(true)}>
                Link your first meter
              </Button>
            )}
          </div>
        ) : (
          <ul className="border-t border-ink-200">
            {meters.map((meter, i) => (
              <MeterRow key={meter.id} meter={meter} index={i} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

/* ─── Meter row ─── */
function MeterRow({ meter, index }: { meter: MeterResponse; index: number }) {
  return (
    <li className="eg-rise flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-ink-200 py-5" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-display text-2xl font-bold text-ink-950 truncate">{meter.customer_name || 'Meter'}</p>
        <p className="mt-0.5 font-display text-lg font-semibold text-ink-700 tnum tracking-wide">{groupDigits(meter.meter_number)}</p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-500">
          <StatusWord status={meter.status} />
          <span className="capitalize">{meter.meter_type || 'Unknown type'}</span>
          {meter.created_at && (
            <span>Linked {new Date(meter.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          )}
        </p>
      </div>
      <Link
        to="/recharge"
        state={{ linkedMeter: meter }}
        className="group inline-flex h-12 items-center gap-2 rounded-xl bg-navy-950 px-5 font-semibold text-white transition-colors hover:bg-navy-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-current-600"
      >
        <Bolt className="h-4 w-4 text-sun-500 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125" />
        Top Up
      </Link>
    </li>
  )
}

/* ─── Detail row ─── */
function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-3.5">
      <dt className="text-ink-500">{label}</dt>
      <dd className="font-semibold text-ink-950 text-right capitalize tnum">{value}</dd>
    </div>
  )
}
