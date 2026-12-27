import { Outlet, Link } from 'react-router-dom'
import { Logo } from '@/components/brand/Logo'
import { LightsCanvas } from '@/components/brand/LightsCanvas'
import { lights } from '@/components/brand/lights'

/**
 * Shell for sign in, sign up and the password screens.
 *
 * Desktop: a night panel on the left where lit windows draw the Electro Grid
 * mark, and the form on daylight paper on the right. Phone: a short strip of
 * the same night sky above the form. The windows blink as you type, and go
 * dark for a moment when a form reports an error (see AlertBadge).
 */
export function AuthLayout() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] bg-canvas font-body text-ink-900">
      {/* Night panel */}
      <aside className="hidden lg:flex sticky top-0 h-screen flex-col justify-between overflow-hidden bg-navy-950 text-white p-10 xl:p-14">
        <LightsCanvas
          mark
          pitch={18}
          density={0.2}
          originX={0.5}
          originY={0.5}
          className="absolute inset-x-0 top-0 h-[74%] w-full"
        />
        <div className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-navy-950 via-navy-950/90 to-transparent" aria-hidden="true" />

        <Link to="/" aria-label="Electro Grid home" className="relative z-10 self-start rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-sun-500">
          <Logo size={30} tone="light" />
        </Link>

        <div className="relative z-10">
          <p className="font-display font-extrabold tracking-tight leading-[0.9] text-7xl xl:text-[6.5rem]">
            <span className="block eg-rise" style={{ animationDelay: '150ms' }}>Keep the</span>
            <span className="block eg-rise" style={{ animationDelay: '260ms' }}>
              <span className="eg-switch-on">light</span> on.
            </span>
          </p>
          <p className="eg-rise mt-6 max-w-sm text-lg text-navy-200 leading-relaxed" style={{ animationDelay: '420ms' }}>
            Top up any prepaid meter, keep every token, and see where your units go.
          </p>
        </div>
      </aside>

      {/* Form side */}
      <div className="flex min-h-screen flex-col">
        {/* Phone: a strip of the same night */}
        <header className="lg:hidden relative h-36 overflow-hidden bg-navy-950">
          <LightsCanvas pitch={22} density={0.3} originX={0.5} originY={1} className="absolute inset-0 h-full w-full" />
          <Link to="/" aria-label="Electro Grid home" className="relative z-10 inline-block p-5">
            <Logo size={28} tone="light" />
          </Link>
        </header>

        <main
          className="relative flex-1 flex flex-col justify-center -mt-6 lg:mt-0 rounded-t-[1.75rem] lg:rounded-none bg-canvas px-5 sm:px-8 lg:px-14 py-10 lg:py-14"
          onInput={() => lights.spark()}
        >
          <div className="w-full max-w-[440px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
