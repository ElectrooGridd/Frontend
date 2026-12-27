import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts'
import { useUserStore } from '@/store/userStore'
import { useBillingStore } from '@/store/billingStore'
import { useMetersStore } from '@/store/metersStore'
import { useNotificationsStore } from '@/store/notificationsStore'
import { usePolling } from '@/hooks/usePolling'
import { energyService, type UsageResponse } from '@/services/energyService'
import type { Alert, Balance, MeterResponse } from '@/types/api'
import { LightsCanvas } from '@/components/brand/LightsCanvas'
import { Bolt } from '@/components/brand/Bolt'
import { useCountUp } from '@/hooks/useCountUp'
import { naira } from '@/lib/format'

/* ───── Helpers ───── */

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

/* ───── Demo data (shown when real API returns empty) ───── */

const demoUsageDaily = [
  { name: 'Mon', value: 42 },
  { name: 'Tue', value: 38 },
  { name: 'Wed', value: 51 },
  { name: 'Thu', value: 45 },
  { name: 'Fri', value: 39 },
  { name: 'Sat', value: 55 },
  { name: 'Sun', value: 48 },
]

const demoUsageWeekly = [
  { name: 'Wk 1', value: 285 },
  { name: 'Wk 2', value: 310 },
  { name: 'Wk 3', value: 265 },
  { name: 'Wk 4', value: 298 },
]

const demoUsageMonthly = [
  { name: 'Jan', value: 1120 },
  { name: 'Feb', value: 980 },
  { name: 'Mar', value: 1250 },
  { name: 'Apr', value: 1080 },
  { name: 'May', value: 1190 },
  { name: 'Jun', value: 1340 },
]

const demoPeriodMap: Record<string, Array<{ name: string; value: number }>> = {
  daily: demoUsageDaily,
  weekly: demoUsageWeekly,
  monthly: demoUsageMonthly,
}

const demoAlerts: Alert[] = [
  { id: 'd1', type: 'danger', title: 'High consumption detected', message: 'Unit 4B exceeded 120% of average usage in the last 3 hours', created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString() },
  { id: 'd2', type: 'warning', title: 'Low balance warning', message: 'Your balance is below 100 kWh — consider topping up soon', created_at: new Date(Date.now() - 1000 * 60 * 60).toISOString() },
  { id: 'd3', type: 'info', title: 'Scheduled maintenance', message: 'Planned outage in Zone B3 on Apr 2, 02:00–04:00 WAT', created_at: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString() },
  { id: 'd4', type: 'success', title: 'Payment confirmed', message: '₦15,000 top-up credited successfully to meter #0472', created_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString() },
  { id: 'd5', type: 'warning', title: 'Voltage fluctuation', message: 'Minor voltage irregularity detected on Phase 2 grid', created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString() },
]

const demoHeatmapData = Array.from({ length: 24 }, (_, i) => {
  const base = i >= 6 && i <= 9 ? 4.5 : i >= 17 && i <= 22 ? 5.8 : i >= 10 && i <= 16 ? 3.2 : 1.2
  return { name: `${i.toString().padStart(2, '0')}:00`, value: +(base + Math.random() * 2).toFixed(1) }
})

const demoWeeklyTrend = [
  { name: 'Mon', value: 42 },
  { name: 'Tue', value: 38 },
  { name: 'Wed', value: 51 },
  { name: 'Thu', value: 45 },
  { name: 'Fri', value: 39 },
  { name: 'Sat', value: 55 },
  { name: 'Sun', value: 48 },
]

/* ───── Small pieces ───── */

const TEAL = 'oklch(0.52 0.095 184)'
const GRID = 'oklch(0.89 0.008 195)'
const TICK = { fontSize: 12, fill: 'oklch(0.52 0.014 235)' }

type Point = { name: string; value: number }

function Shimmer({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`animate-pulse rounded-xl bg-ink-200 ${className}`} style={style} />
}

/** Marks figures that are examples, shown until the meter starts reporting. */
function SampleTag() {
  return (
    <span className="inline-flex items-center rounded-full bg-sun-100 px-2.5 py-0.5 text-xs font-semibold text-sun-800">
      Sample data
    </span>
  )
}

function SectionHead({ title, note, sample, children }: { title: string; note?: string; sample?: boolean; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div>
        <h2 className="flex flex-wrap items-center gap-3 font-display text-2xl font-bold text-ink-950">
          {title}
          {sample && <SampleTag />}
        </h2>
        {note && <p className="mt-1 text-sm text-ink-500">{note}</p>}
      </div>
      {children}
    </div>
  )
}

function Empty({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex h-full min-h-[8rem] flex-col items-center justify-center text-center">
      <p className="font-semibold text-ink-700">{title}</p>
      {note && <p className="mt-1 text-sm text-ink-500">{note}</p>}
    </div>
  )
}

function ChartTip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl bg-navy-950 px-3.5 py-2.5 text-white shadow-raised">
      <p className="text-xs text-navy-300">{label}</p>
      <p className="font-display text-lg font-bold tnum">{payload[0].value} kWh</p>
    </div>
  )
}

/* ───── Hero: units left, on the night sky ───── */

function BalanceHero({
  greeting,
  balance,
  loading,
  error,
  onRetry,
  firstMeter,
}: {
  greeting: string
  balance: Balance | null
  loading: boolean
  error: string | null
  onRetry: () => void
  firstMeter?: MeterResponse
}) {
  const kwh = balance?.balance_kwh ?? 0
  const shown = useCountUp(loading ? 0 : kwh)
  const percent = Math.min(100, (kwh / 500) * 100)
  const isLow = kwh < 100
  const isWarning = kwh >= 100 && kwh < 200
  const status = isLow ? 'Critical' : isWarning ? 'Low' : 'Healthy'
  const statusTone = isLow ? 'bg-clay-700 text-white' : isWarning ? 'bg-sun-500 text-navy-950' : 'bg-current-300 text-navy-950'
  const SEGMENTS = 24
  const lit = Math.round((percent / 100) * SEGMENTS)

  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-navy-950 text-white">
      {/* The more units you hold, the more windows are lit. */}
      <LightsCanvas
        key={loading || error ? 'idle' : Math.round(percent / 5)}
        pitch={26}
        density={loading || error ? 0.05 : 0.04 + (percent / 100) * 0.34}
        originX={0.82}
        originY={0.5}
        className="absolute inset-0 h-full w-full [mask-image:linear-gradient(to_right,rgb(0_0_0/0.14)_0%,rgb(0_0_0/0.14)_42%,black_78%)]"
      />
      <div className="relative px-6 py-8 sm:px-10 sm:py-11">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-navy-100">{greeting}</h1>

        {error ? (
          <div className="mt-6">
            <p className="font-display text-3xl font-bold">We could not load your balance.</p>
            <p className="mt-2 text-navy-200">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-6 h-12 px-5 rounded-xl bg-white text-navy-950 font-semibold hover:bg-sun-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <p className="text-sm font-semibold text-navy-200">Units left</p>
              {!loading && <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusTone}`}>{status}</span>}
            </div>
            <p className="mt-1 flex items-baseline gap-3 font-display font-extrabold leading-[0.9] tracking-tight text-sun-500 [text-shadow:0_0_60px_oklch(0.78_0.15_80/0.35)]">
              <span className="tnum text-[clamp(4.5rem,15vw,10rem)]">
                {loading ? '\u2013' : shown.toLocaleString('en-NG', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
              </span>
              <span className="text-3xl sm:text-5xl text-sun-500/80">kWh</span>
            </p>

            {/* meter bar */}
            <div className="mt-6 flex max-w-xl gap-1" aria-hidden="true">
              {Array.from({ length: SEGMENTS }, (_, i) => (
                <span
                  key={i}
                  className={`h-2.5 flex-1 rounded-sm transition-colors duration-500 ${i < lit && !loading ? 'bg-sun-500' : 'bg-white/10'}`}
                  style={{ transitionDelay: `${i * 25}ms` }}
                />
              ))}
            </div>

            <p className="mt-4 text-navy-200">
              {loading ? 'Reading your meter' : <>About <span className="font-semibold text-white tnum">{naira(Math.round(balance?.balance_naira ?? 0))}</span> of electricity</>}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                to="/recharge"
                state={firstMeter ? { linkedMeter: firstMeter } : undefined}
                className="group inline-flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-sun-500 px-7 font-display text-lg font-extrabold text-navy-950 transition-transform duration-300 hover:-translate-y-1 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-offset-navy-950 focus-visible:ring-sun-500"
              >
                Buy units
                <Bolt className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125" />
              </Link>
              <Link to="/recharge/history" className="h-11 inline-flex items-center font-semibold text-navy-100 underline underline-offset-4 decoration-white/30 hover:decoration-white rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500">
                See past tokens
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

/* ───── Figures: plain numbers on a rule ───── */

function Figures({ balance, loading, chartTotal }: { balance: Balance | null; loading: boolean; chartTotal: number | null }) {
  const items = [
    { label: 'Bought so far', value: balance?.total_recharged_kwh ?? 0 },
    { label: 'Used so far', value: balance?.total_consumed_kwh ?? 0 },
    { label: 'Used in the chart below', value: chartTotal },
  ]
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-3 border-y border-ink-200 divide-y sm:divide-y-0 sm:divide-x divide-ink-200">
      {items.map(({ label, value }) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-4 sm:block sm:px-6 sm:py-5 first:sm:pl-0">
          <dt className="text-sm font-medium text-ink-500">{label}</dt>
          <dd className="sm:mt-1 font-display text-2xl sm:text-3xl font-bold text-ink-950 tnum">
            {loading ? <Shimmer className="h-8 w-24" /> : value == null ? '\u2013' : <>{value.toFixed(1)} <span className="text-base font-semibold text-ink-500">kWh</span></>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/* ───── Usage chart ───── */

function UsageSection({
  data,
  period,
  onPeriodChange,
  loading,
  sample,
}: {
  data: Point[]
  period: string
  onPeriodChange: (p: 'daily' | 'weekly' | 'monthly') => void
  loading: boolean
  sample: boolean
}) {
  const periods = ['daily', 'weekly', 'monthly'] as const
  return (
    <section>
      <SectionHead title="Energy usage" sample={sample}>
        <div className="flex rounded-full bg-ink-100 p-1" role="group" aria-label="Chart period">
          {periods.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPeriodChange(p)}
              aria-pressed={period === p}
              className={`h-9 px-4 rounded-full text-sm font-semibold capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-current-600 ${
                period === p ? 'bg-navy-950 text-white' : 'text-ink-700 hover:text-ink-950'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </SectionHead>

      <div className="h-64 w-full">
        {loading ? (
          <div className="flex h-full items-end gap-3">
            {[40, 65, 45, 80, 55, 70, 50].map((h, i) => (
              <Shimmer key={i} className="flex-1 rounded-b-none" style={{ height: `${h}%` }} />
            ))}
          </div>
        ) : data.length === 0 ? (
          <Empty title="No usage yet" note="Bars appear here once your meter starts reporting." />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barCategoryGap="22%" margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="name" tick={TICK} axisLine={false} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} width={36} />
              <Tooltip content={<ChartTip />} cursor={{ fill: 'oklch(0.95 0.035 182 / 0.6)' }} />
              <Bar dataKey="value" fill={TEAL} radius={[8, 8, 0, 0]} maxBarSize={44} animationDuration={700} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}

/* ───── Alerts: rows, each with a word and a colour ───── */

const ALERT_KIND: Record<string, { word: string; tone: string; dot: string }> = {
  danger: { word: 'Urgent', tone: 'text-clay-700', dot: 'bg-clay-700' },
  warning: { word: 'Warning', tone: 'text-sun-800', dot: 'bg-sun-500' },
  success: { word: 'Done', tone: 'text-leaf-700', dot: 'bg-leaf-700' },
  info: { word: 'Notice', tone: 'text-navy-700', dot: 'bg-navy-700' },
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function AlertsSection({ alerts, loading, sample }: { alerts: Alert[]; loading: boolean; sample: boolean }) {
  return (
    <section>
      <SectionHead title="Alerts" sample={sample} />
      {loading ? (
        <div className="space-y-4 border-t border-ink-200 pt-4">
          {[1, 2, 3].map((i) => (
            <Shimmer key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div className="border-y border-ink-200">
          <Empty title="Nothing needs you" note="Low balance and outage notices will show here." />
        </div>
      ) : (
        <ul className="border-t border-ink-200">
          {alerts.slice(0, 5).map((a) => {
            const kind = ALERT_KIND[a.type || 'info'] ?? ALERT_KIND.info
            return (
              <li key={a.id} className="border-b border-ink-200 py-4">
                <div className="flex items-center justify-between gap-3">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${kind.tone}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${kind.dot}`} aria-hidden="true" />
                    {kind.word}
                  </span>
                  {a.created_at && <span className="text-xs text-ink-500 whitespace-nowrap">{timeAgo(a.created_at)}</span>}
                </div>
                <p className="mt-1 font-semibold text-ink-950 leading-snug">{a.title ?? 'Alert'}</p>
                {a.message && <p className="mt-0.5 text-sm text-ink-700 leading-relaxed">{a.message}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/* ───── Usage pattern ───── */

const HEAT = ['bg-current-50', 'bg-current-100', 'bg-current-200', 'bg-current-300', 'bg-current-500', 'bg-current-700']

function PatternSection({ data, loading, sample }: { data: Point[]; loading: boolean; sample: boolean }) {
  const maxVal = Math.max(...data.map((p) => p.value), 1)
  return (
    <section>
      <SectionHead title="Usage pattern" note="Darker squares used more." sample={sample} />
      {loading ? (
        <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">
          {Array.from({ length: 24 }, (_, i) => (
            <Shimmer key={i} className="aspect-square rounded-lg" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <Empty title="No pattern yet" />
      ) : (
        <>
          <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">
            {data.slice(0, 24).map(({ name, value }, idx) => {
              const level = Math.min(5, Math.floor((value / maxVal) * 5))
              return (
                <div key={idx} className="group relative">
                  <div
                    tabIndex={0}
                    aria-label={`${name}: ${value.toFixed(1)} kWh`}
                    className={`aspect-square rounded-lg ${HEAT[level]} transition-transform duration-200 group-hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-950`}
                  />
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-navy-950 px-2.5 py-1.5 text-xs font-semibold text-white group-hover:block group-focus-within:block">
                    {name}, {value.toFixed(1)} kWh
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-ink-500">
            <span>{data[0]?.name}</span>
            <span className="flex items-center gap-1.5">
              Less
              {HEAT.map((c) => (
                <span key={c} className={`h-3 w-3 rounded-sm ${c}`} />
              ))}
              More
            </span>
            <span>{data[Math.min(data.length, 24) - 1]?.name}</span>
          </div>
        </>
      )}
    </section>
  )
}

/* ───── Weekly trend ───── */

function WeeklySection({ data, loading, sample }: { data: Point[]; loading: boolean; sample: boolean }) {
  const total = data.reduce((sum, p) => sum + p.value, 0)
  return (
    <section>
      <SectionHead title="This week" note="kWh used each day." sample={sample}>
        {data.length > 0 && !loading && (
          <p className="font-display text-3xl font-bold text-ink-950 tnum">
            {total.toFixed(0)} <span className="text-base font-semibold text-ink-500">kWh</span>
          </p>
        )}
      </SectionHead>
      <div className="h-48 w-full">
        {loading ? (
          <Shimmer className="h-full w-full" />
        ) : data.length === 0 ? (
          <Empty title="No week to show yet" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="egTrend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={TEAL} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={TEAL} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="name" tick={TICK} axisLine={false} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} width={36} />
              <Tooltip content={<ChartTip />} />
              <Area type="monotone" dataKey="value" stroke={TEAL} strokeWidth={3} fill="url(#egTrend)" dot={false} activeDot={{ r: 6, fill: 'oklch(0.78 0.15 80)', stroke: 'oklch(0.20 0.06 240)', strokeWidth: 2 }} animationDuration={900} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}

/* ───── Main Dashboard ───── */

export function Dashboard() {
  // ── Global stores (shared across app) ──
  const user = useUserStore((s) => s.user)
  const balance = useBillingStore((s) => s.balance)
  const loadingBalance = useBillingStore((s) => s.loading)
  const balanceError = useBillingStore((s) => s.error)
  const refreshBalance = useBillingStore((s) => s.refresh)
  const firstMeter = useMetersStore((s) => s.meters[0])
  const alerts = useNotificationsStore((s) => s.alerts)
  const loadingAlerts = useNotificationsStore((s) => s.loading)

  // ── Poll notifications every 30s for near-real-time badge/alert updates ──
  usePolling(() => {
    useNotificationsStore.getState().fetchUnreadCount()
  }, 30_000)

  // ── Local state: usage chart (dashboard-specific, depends on period selection) ──
  const [usage, setUsage] = useState<UsageResponse | null>(null)
  const [usagePeriod, setUsagePeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily')
  const [loadingUsage, setLoadingUsage] = useState(true)
  const [, setUsageError] = useState<string | null>(null)

  const [weeklyData, setWeeklyData] = useState<Point[]>([])
  const [loadingWeekly, setLoadingWeekly] = useState(true)
  const [, setWeeklyError] = useState<string | null>(null)

  // Usage chart fetch (changes when period changes)
  const fetchUsage = useCallback(() => {
    setLoadingUsage(true)
    setUsageError(null)
    energyService
      .getUsage(usagePeriod)
      .then((data) => setUsage(data))
      .catch((e) => setUsageError(e instanceof Error ? e.message : 'Failed to load usage'))
      .finally(() => setLoadingUsage(false))
  }, [usagePeriod])

  useEffect(() => { fetchUsage() }, [fetchUsage])

  // Weekly trend fetch
  const fetchWeekly = useCallback(() => {
    setLoadingWeekly(true)
    setWeeklyError(null)
    energyService
      .getUsage('weekly')
      .then((data) => setWeeklyData(data.data))
      .catch((e) => setWeeklyError(e instanceof Error ? e.message : 'Failed to load weekly data'))
      .finally(() => setLoadingWeekly(false))
  }, [])

  useEffect(() => { fetchWeekly() }, [fetchWeekly])

  // Derived. Sample data stands in when the API returns nothing, and is labelled as such.
  const firstName = user?.name?.split(' ')[0] ?? ''
  const realChartData = usage?.data ?? []
  const usageIsSample = realChartData.length === 0
  const chartData = usageIsSample ? demoPeriodMap[usagePeriod] ?? demoUsageDaily : realChartData
  const alertsAreSample = alerts.length === 0
  const displayAlerts = alertsAreSample ? demoAlerts : alerts
  const weeklyIsSample = weeklyData.length === 0
  const displayWeekly = weeklyIsSample ? demoWeeklyTrend : weeklyData
  const heatmapData = usageIsSample ? demoHeatmapData : realChartData

  return (
    <div className="max-w-6xl mx-auto space-y-10 sm:space-y-12">
      <BalanceHero
        greeting={`${getGreeting()}${firstName ? `, ${firstName}` : ''}`}
        balance={balance}
        loading={loadingBalance}
        error={balanceError}
        onRetry={refreshBalance}
        firstMeter={firstMeter}
      />

      <Figures
        balance={balance}
        loading={loadingBalance}
        chartTotal={usageIsSample || loadingUsage ? null : chartData.reduce((a, b) => a + b.value, 0)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-x-14 gap-y-12">
        <UsageSection data={chartData} period={usagePeriod} onPeriodChange={setUsagePeriod} loading={loadingUsage} sample={usageIsSample && !loadingUsage} />
        <AlertsSection alerts={displayAlerts} loading={loadingAlerts} sample={alertsAreSample && !loadingAlerts} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-14 gap-y-12">
        <PatternSection data={heatmapData} loading={loadingUsage} sample={usageIsSample && !loadingUsage} />
        <WeeklySection data={displayWeekly} loading={loadingWeekly} sample={weeklyIsSample && !loadingWeekly} />
      </div>
    </div>
  )
}
