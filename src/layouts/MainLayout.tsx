import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useUserStore } from '@/store/userStore'
import { BottomNav, NAV, isActivePath } from '@/components/BottomNav'
import { Logo } from '@/components/brand/Logo'
import { Bolt } from '@/components/brand/Bolt'
import { LightsCanvas } from '@/components/brand/LightsCanvas'

/** Desktop navigation: the night sky down the left edge. */
function Sidebar() {
  const { pathname } = useLocation()
  const logout = useAuthStore((s) => s.logout)
  const user = useUserStore((s) => s.user)
  const navigate = useNavigate()

  return (
    <aside className="hidden md:flex sticky top-0 h-screen w-[248px] flex-shrink-0 flex-col overflow-hidden bg-navy-950 text-white">
      <LightsCanvas
        pitch={22}
        density={0.22}
        originX={0.5}
        originY={1}
        className="absolute inset-x-0 bottom-0 h-[52%] w-full [mask-image:linear-gradient(to_top,black_30%,transparent_95%)]"
      />

      <div className="relative px-6 pt-7 pb-8">
        <Link to="/dashboard" aria-label="Electro Grid home" className="inline-block rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500">
          <Logo size={28} tone="light" />
        </Link>
      </div>

      <nav aria-label="Main" className="relative flex-1 px-3">
        <Link
          to="/recharge"
          aria-current={pathname === '/recharge' ? 'page' : undefined}
          className="group mb-6 flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-sun-500 font-display text-lg font-extrabold text-navy-950 transition-transform duration-300 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950 focus-visible:ring-sun-500"
        >
          <Bolt className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125" />
          Top Up
        </Link>

        <ul className="space-y-1">
          {NAV.map(({ to, label, icon }) => {
            const active = isActivePath(pathname, to)
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex h-12 items-center gap-3 rounded-xl px-4 text-[15px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500 ${
                    active ? 'bg-white/10 text-white' : 'text-navy-200 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className={active ? 'text-sun-500' : ''}>{icon}</span>
                  {label}
                  {active && <span className="absolute right-3 h-1.5 w-1.5 rounded-full bg-sun-500" aria-hidden="true" />}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="relative border-t border-white/10 bg-navy-950 p-3">
        {user?.name && (
          <p className="px-4 pt-2 pb-1 text-sm text-navy-200 break-words">
            Signed in as <span className="font-semibold text-white">{user.name}</span>
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/')
          }}
          className="flex h-12 w-full items-center gap-3 rounded-xl px-4 text-[15px] font-semibold text-navy-200 hover:bg-white/5 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="m16 17 5-5-5-5M21 12H9" />
          </svg>
          Log out
        </button>
      </div>
    </aside>
  )
}

function MobileHeader() {
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  return (
    <header className="md:hidden flex h-14 items-center justify-between px-5">
      <Link to="/dashboard" aria-label="Electro Grid home" className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-current-600">
        <Logo size={26} />
      </Link>
      <button
        type="button"
        onClick={() => {
          logout()
          navigate('/')
        }}
        className="h-11 px-2 text-sm font-semibold text-ink-700 hover:text-ink-950 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-current-600"
      >
        Log out
      </button>
    </header>
  )
}

export function MainLayout() {
  const { pathname } = useLocation()
  return (
    <div className="min-h-screen flex bg-canvas font-body text-ink-900">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <MobileHeader />
        {/* key replays the entrance on every route change */}
        <main key={pathname} className="eg-enter flex-1 px-5 sm:px-8 lg:px-12 pt-2 md:pt-10 pb-32 md:pb-16">
          <Outlet />
        </main>
        <BottomNav />
      </div>
    </div>
  )
}
