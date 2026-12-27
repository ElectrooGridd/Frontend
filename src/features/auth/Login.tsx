import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { AlertBadge } from '@/components/AlertBadge'
import { SEO } from '@/components/SEO'
import { authService } from '@/services/authService'
import { useAuthStore } from '@/store/authStore'

export function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const setToken = useAuthStore((s) => s.setToken)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) {
      setError('Email is required')
      return
    }
    if (!password) {
      setError('Password is required')
      return
    }
    setLoading(true)
    try {
      const res = await authService.login({ email: email.trim(), password })
      if (res.access_token) {
        setToken(res.access_token)
        const state = location.state as { quickRecharge?: unknown } | null
        if (state?.quickRecharge) {
          navigate('/recharge', { replace: true, state: { quickRecharge: state.quickRecharge } })
        } else {
          navigate('/dashboard', { replace: true })
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    <SEO
      title="Sign in to ElectroGrid"
      description="Sign in to your ElectroGrid account to recharge prepaid meters, view token history, and manage saved meters."
      path="/login"
    />
    <div className="eg-enter">
      {/* Heading */}
      <div className="mb-8">
        <h1 className="font-display text-5xl sm:text-6xl font-extrabold text-ink-950 tracking-tight leading-[0.95]">
          Welcome back
        </h1>
        <p className="mt-4 text-ink-700 text-lg">
          Sign in to manage your energy and meters.
        </p>
      </div>

      {/* Form card */}
      <div className="mt-2">
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="animate-scale-in">
              <AlertBadge variant="danger" message={error} />
            </div>
          )}

          <Input
            type="email"
            label="Email address"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            disabled={loading}
          />

          <div>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-[38px] p-2 rounded-lg text-ink-500 hover:text-ink-900 transition-colors"
                tabIndex={-1}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
            <div className="flex justify-end mt-2">
              <Link
                to="/forgot-password"
                className="text-sm text-current-700 font-semibold underline-offset-4 hover:underline transition-colors"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" fullWidth loading={loading} disabled={loading} size="lg">
            Sign in
          </Button>
        </form>
      </div>

      {/* Footer link */}
      <p className="mt-8 text-base text-ink-700">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="text-current-700 font-semibold underline-offset-4 hover:underline transition-colors">
          Create one free
        </Link>
      </p>
    </div>
    </>
  )
}
