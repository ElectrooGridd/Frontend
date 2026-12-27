import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { AlertBadge } from '@/components/AlertBadge'
import { SEO } from '@/components/SEO'
import { authService } from '@/services/authService'

export function Register() {
  const navigate = useNavigate()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const passwordStrength = (() => {
    if (!password) return { level: 0, label: '', color: '' }
    let score = 0
    if (password.length >= 6) score++
    if (password.length >= 10) score++
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
    if (/\d/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++
    if (score <= 1) return { level: 1, label: 'Weak', color: 'bg-clay-700' }
    if (score <= 2) return { level: 2, label: 'Fair', color: 'bg-sun-500' }
    if (score <= 3) return { level: 3, label: 'Good', color: 'bg-current-500' }
    return { level: 4, label: 'Strong', color: 'bg-leaf-700' }
  })()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!firstName.trim() || !lastName.trim()) {
      setError('First name and last name are required')
      return
    }
    if (!email.trim()) {
      setError('Email is required')
      return
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (!agreeTerms) {
      setError('Please agree to the terms and conditions')
      return
    }
    setLoading(true)
    try {
      await authService.register({
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        email: email.trim(),
        password,
      })
      // Don't auto-login — redirect to verify email page
      navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    <SEO
      title="Create your free ElectroGrid account"
      description="Sign up free to recharge prepaid electricity meters, track token history, and manage multiple meters on ElectroGrid."
      path="/register"
    />
    <div className="eg-enter">
      {/* Heading */}
      <div className="mb-8">
        <h1 className="font-display text-5xl sm:text-6xl font-extrabold text-ink-950 tracking-tight leading-[0.95]">
          Create your account
        </h1>
        <p className="mt-4 text-ink-700 text-lg">
          It takes a minute. Then every meter you top up lives in one place.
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

          {/* Name row */}
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="text"
              label="First name"
              placeholder="John"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              autoComplete="given-name"
              disabled={loading}
            />
            <Input
              type="text"
              label="Last name"
              placeholder="Doe"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              autoComplete="family-name"
              disabled={loading}
            />
          </div>

          <Input
            type="email"
            label="Email address"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            disabled={loading}
          />

          {/* Password with strength meter */}
          <div>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                label="Password"
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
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
            {/* Strength bar */}
            {password && (
              <div className="mt-2.5 animate-fade-in">
                <div className="flex gap-1.5 mb-1">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                        i <= passwordStrength.level ? passwordStrength.color : 'bg-ink-200'
                      }`}
                    />
                  ))}
                </div>
                <p className={`text-xs font-medium ${
                  passwordStrength.level <= 1 ? 'text-clay-700' :
                  passwordStrength.level <= 2 ? 'text-sun-700' :
                  'text-leaf-700'
                }`}>
                  {passwordStrength.label} password
                </p>
              </div>
            )}
          </div>

          {/* Terms */}
          <label className="flex items-start gap-3 cursor-pointer group">
            <div className="relative mt-0.5">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="peer sr-only"
              />
              <div className="w-5 h-5 rounded-md border-2 border-ink-300 bg-surface peer-checked:bg-current-600 peer-checked:border-current-600 transition-all duration-200 flex items-center justify-center group-hover:border-current-500">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  className={`text-white transition-opacity duration-200 ${agreeTerms ? 'opacity-100' : 'opacity-0'}`}
                >
                  <path d="M2.5 6L5 8.5L9.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
            <span className="text-sm text-ink-700 leading-snug">
              I agree to the{' '}
              <Link to="/compliance" className="text-current-700 font-semibold underline-offset-4 hover:underline">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/compliance" className="text-current-700 font-semibold underline-offset-4 hover:underline">
                Privacy Policy
              </Link>
            </span>
          </label>

          <Button type="submit" fullWidth loading={loading} disabled={loading} size="lg">
            Create account
          </Button>
        </form>
      </div>

      {/* Footer */}
      <p className="mt-8 text-base text-ink-700">
        Already have an account?{' '}
        <Link to="/login" className="text-current-700 font-semibold underline-offset-4 hover:underline transition-colors">
          Sign in
        </Link>
      </p>
    </div>
    </>
  )
}
