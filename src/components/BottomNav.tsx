import { Link, useLocation } from 'react-router-dom'
import { Bolt } from '@/components/brand/Bolt'

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const NAV = [
  {
    to: '/dashboard',
    label: 'Home',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}>
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
      </svg>
    ),
  },
  {
    to: '/meters',
    label: 'Meters',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}>
        <rect x="5" y="2.5" width="14" height="19" rx="3" />
        <rect x="8" y="6" width="8" height="4" rx="1" />
        <path d="M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01" />
      </svg>
    ),
  },
  {
    to: '/recharge/history',
    label: 'History',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" {...stroke}>
        <path d="M12 7.5V12l3 2" />
        <path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5" />
      </svg>
    ),
  },
]

export function isActivePath(pathname: string, to: string): boolean {
  if (to === '/recharge') return pathname === '/recharge'
  return pathname === to || pathname.startsWith(`${to}/`)
}

/** Phone navigation: a floating night-blue bar with the top-up button raised at the thumb end. */
export function BottomNav() {
  const { pathname } = useLocation()
  const [home, ...rest] = NAV

  const item = ({ to, label, icon }: (typeof NAV)[number]) => {
    const active = isActivePath(pathname, to)
    return (
      <Link
        key={to}
        to={to}
        aria-current={active ? 'page' : undefined}
        className={`flex flex-1 flex-col items-center justify-center gap-0.5 h-full rounded-2xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500 ${
          active ? 'text-sun-500' : 'text-navy-200 active:text-white'
        }`}
      >
        {icon}
        <span className="text-[11px] font-semibold">{label}</span>
      </Link>
    )
  }

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 md:hidden px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none">
      <div className="pointer-events-auto mx-auto flex h-16 max-w-md items-center gap-1 rounded-3xl bg-navy-950 pl-2 pr-4 shadow-[0_18px_40px_-12px_oklch(0.2_0.06_240/0.7)]">
        {item(home)}
        {item(rest[0])}
        {item(rest[1])}
        <Link
          to="/recharge"
          aria-label="Top up"
          aria-current={pathname === '/recharge' ? 'page' : undefined}
          className="-mt-7 ml-1 mr-1 flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-sun-500 text-navy-950 ring-[6px] ring-canvas transition-transform active:scale-95 focus:outline-none focus-visible:ring-sun-200"
        >
          <Bolt className="h-7 w-7" />
        </Link>
      </div>
    </nav>
  )
}

