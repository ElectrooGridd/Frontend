import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { AlertBadge } from '@/components/AlertBadge'
import { useRechargesStore } from '@/store/rechargesStore'
import { koboToNaira } from '@/services/rechargesService'
import { TokenBlock } from '@/components/TokenBlock'
import { StatusWord } from '@/components/StatusWord'
import { naira, shortDate } from '@/lib/format'
const FILTERS = ['All', 'Successful', 'Pending'] as const
type FilterType = (typeof FILTERS)[number]

export function RechargeHistory() {
  const recharges = useRechargesStore((s) => s.recharges)
  const loading = useRechargesStore((s) => s.loading)
  const loadingMore = useRechargesStore((s) => s.loadingMore)
  const error = useRechargesStore((s) => s.error)
  const hasMore = useRechargesStore((s) => s.hasMore)
  const fetchRecharges = useRechargesStore((s) => s.fetch)
  const loadMore = useRechargesStore((s) => s.loadMore)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterType>('All')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    fetchRecharges()
  }, [fetchRecharges])

  const filtered = recharges.filter((r) => {
    if (search.trim()) {
      const q = search.toLowerCase()
      const matchRef = r.payment_reference?.toLowerCase().includes(q)
      const amountNaira = r.amount_kobo != null ? koboToNaira(r.amount_kobo) : undefined
      const matchAmount = naira(amountNaira).toLowerCase().includes(q) || String(amountNaira ?? '').includes(q)
      const matchStatus = r.status?.toLowerCase().includes(q)
      if (!matchRef && !matchAmount && !matchStatus) return false
    }
    if (filter === 'Successful') return (r.status?.toLowerCase() ?? '').includes('completed') || (r.status?.toLowerCase() ?? '').includes('success')
    if (filter === 'Pending') return (r.status?.toLowerCase() ?? '').includes('pending') || (r.status?.toLowerCase() ?? '').includes('processing')
    return true
  })

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl sm:text-6xl font-extrabold text-ink-950 tracking-tight leading-[0.95]">History</h1>
        <Link to="/recharge">
          <Button>Recharge</Button>
        </Link>
      </div>

      {error && (
        <div className="mt-8 space-y-4">
          <AlertBadge variant="danger" message={error} />
          <Button variant="secondary" onClick={() => { useRechargesStore.getState().refresh() }}>
            Retry
          </Button>
        </div>
      )}

      {!error && (
        <>
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <Input
                placeholder="Search transactions..."
                aria-label="Search transactions"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="!h-12"
              />
            </div>
            <div className="flex gap-1 rounded-full bg-ink-100 p-1 self-start" role="group" aria-label="Filter by status">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={`h-10 px-4 rounded-full text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-current-600 ${
                    filter === f ? 'bg-navy-950 text-white' : 'text-ink-700 hover:text-ink-950'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="mt-6 border-t border-ink-200" role="status" aria-label="Loading history">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center justify-between border-b border-ink-200 py-5">
                  <div className="h-8 w-32 animate-pulse rounded-lg bg-ink-200" />
                  <div className="h-4 w-20 animate-pulse rounded bg-ink-200" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-6 border-y border-ink-200 py-16 text-center">
              <p className="font-display text-2xl font-bold text-ink-950">
                {search.trim() || filter !== 'All' ? 'No matching transactions' : 'No transactions yet'}
              </p>
              <p className="mt-2 text-ink-700">
                {search.trim() || filter !== 'All' ? 'Try a different search or filter.' : 'Every token you buy is kept here, so you can always find it again.'}
              </p>
              {!search.trim() && filter === 'All' && (
                <Link to="/recharge" className="mt-6 inline-block">
                  <Button size="lg">Buy your first units</Button>
                </Link>
              )}
            </div>
          ) : (
            <>
              <ul className="mt-6 border-t border-ink-200">
                {filtered.map((r, idx) => {
                  const isExpanded = expandedId === r.id
                  const hasToken = !!r.token
                  const amount = r.amount_kobo != null ? koboToNaira(r.amount_kobo) : undefined
                  const row = (
                    <>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-2xl sm:text-3xl font-bold text-ink-950 tnum">{naira(amount)}</span>
                        <span className="mt-0.5 block text-sm text-ink-500">
                          Electricity Purchase <span className="text-ink-300">/</span> {shortDate(r.created_at) || '\u2014'}
                        </span>
                      </span>
                      <StatusWord status={r.status} />
                      {hasToken && (
                        <svg
                          className={`w-5 h-5 text-ink-500 flex-shrink-0 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                          fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" aria-hidden="true"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      )}
                    </>
                  )
                  return (
                    <li key={r.id} className="eg-rise border-b border-ink-200" style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}>
                      {hasToken ? (
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : r.id)}
                          aria-expanded={isExpanded}
                          className="flex w-full items-center gap-4 py-4 text-left rounded-lg transition-colors hover:bg-current-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-current-600"
                        >
                          {row}
                        </button>
                      ) : (
                        <div className="flex items-center gap-4 py-4">{row}</div>
                      )}
                      {isExpanded && r.token && (
                        <div className="eg-enter pb-5">
                          <TokenBlock token={r.token} units={r.units_milli != null ? r.units_milli / 1000 : undefined} />
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              {hasMore && recharges.length === filtered.length && (
                <div className="flex justify-center pt-6">
                  <Button variant="secondary" loading={loadingMore} disabled={loadingMore} onClick={loadMore}>
                    Load more
                  </Button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
