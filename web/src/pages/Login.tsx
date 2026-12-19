import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '@/components/ui/Icon'
import { PrimaryBtn } from '@/components/ui/Buttons'
import { useAuth } from '@/hooks/useAuth'

type Mode = 'signin' | 'signup'

function friendlyError(message: string): string {
  if (message.includes('invalid-credential') || message.includes('wrong-password') || message.includes('user-not-found')) {
    return 'Wrong email or password.'
  }
  if (message.includes('email-already-in-use')) return 'An account with that email already exists.'
  if (message.includes('weak-password')) return 'Password must be at least 6 characters.'
  if (message.includes('invalid-email')) return 'That email looks invalid.'
  if (message.includes('popup-closed-by-user')) return 'Sign-in cancelled.'
  if (message.includes('popup-blocked')) return 'Pop-up blocked — allow pop-ups for this site.'
  return message.replace(/^Firebase:\s*/, '')
}

export const Login = () => {
  const { user, loading, signInWithGoogle, signInWithEmail, signUpWithEmail } = useAuth()
  const nav = useNavigate()
  const [search] = useSearchParams()
  const next = search.get('next') || '/dashboard'

  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!loading && user) return <Navigate to={next} replace />

  const onGoogle = async () => {
    setError(null)
    setBusy(true)
    try {
      await signInWithGoogle()
      nav(next, { replace: true })
    } catch (e) {
      setError(friendlyError((e as Error).message))
    } finally {
      setBusy(false)
    }
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password)
      } else {
        await signUpWithEmail(email, password, displayName)
      }
      nav(next, { replace: true })
    } catch (e) {
      setError(friendlyError((e as Error).message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-background relative z-10 flex flex-col">
      <header className="px-lg py-lg">
        <Link to="/" className="inline-flex items-center gap-sm">
          <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center">
            <Icon n="bolt" fill />
          </span>
          <span className="text-h2">
            BrandStudio<span className="text-accent">.</span>
          </span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-lg pb-xxl">
        <div className="w-full max-w-[400px]">
          <div className="text-center mb-xl">
            <h1 className="text-display">
              {mode === 'signin' ? 'Welcome back.' : 'Create your account.'}
            </h1>
            <p className="text-muted mt-sm">
              {mode === 'signin'
                ? 'Sign in to access your studio and library.'
                : 'Start with free credits — no card needed.'}
            </p>
          </div>

          <div className="bg-surface hair rounded-2xl p-lg soft-shadow">
            <button
              onClick={onGoogle}
              disabled={busy}
              className="w-full flex items-center justify-center gap-sm bg-surface hair rounded-xl py-md text-body font-medium hover:bg-surface-low transition-colors disabled:opacity-60"
            >
              <GoogleIcon /> Continue with Google
            </button>

            <div className="my-lg flex items-center gap-sm">
              <div className="h-px bg-line flex-1"></div>
              <span className="text-micro uppercase text-subtle">or</span>
              <div className="h-px bg-line flex-1"></div>
            </div>

            <form onSubmit={onSubmit} className="flex flex-col gap-md">
              {mode === 'signup' && (
                <label className="flex flex-col gap-base">
                  <span className="text-small font-medium">Name</span>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    className="bg-background hair rounded-xl px-md py-sm text-body focus:border-accent focus:ring-2 focus:ring-accent-soft outline-none transition-all"
                  />
                </label>
              )}
              <label className="flex flex-col gap-base">
                <span className="text-small font-medium">Email</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="bg-background hair rounded-xl px-md py-sm text-body focus:border-accent focus:ring-2 focus:ring-accent-soft outline-none transition-all"
                />
              </label>
              <label className="flex flex-col gap-base">
                <span className="text-small font-medium">Password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : ''}
                  className="bg-background hair rounded-xl px-md py-sm text-body focus:border-accent focus:ring-2 focus:ring-accent-soft outline-none transition-all"
                />
              </label>

              {error && (
                <div className="bg-danger/10 border border-danger/20 rounded-xl px-md py-sm text-small text-danger">
                  {error}
                </div>
              )}

              <PrimaryBtn cls="justify-center py-md mt-base">
                {busy
                  ? mode === 'signin'
                    ? 'Signing in…'
                    : 'Creating account…'
                  : mode === 'signin'
                    ? 'Sign in'
                    : 'Create account'}
              </PrimaryBtn>
            </form>
          </div>

          <p className="text-center text-small text-muted mt-lg">
            {mode === 'signin' ? (
              <>
                Don’t have an account?{' '}
                <button
                  onClick={() => {
                    setMode('signup')
                    setError(null)
                  }}
                  className="text-accent font-medium hover:underline"
                >
                  Create one
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  onClick={() => {
                    setMode('signin')
                    setError(null)
                  }}
                  className="text-accent font-medium hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  )
}

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
    />
    <path
      fill="#34A853"
      d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.836.86-3.048.86-2.344 0-4.328-1.583-5.036-3.71H.957v2.332A8.997 8.997 0 0 0 9 18z"
    />
    <path
      fill="#FBBC05"
      d="M3.964 10.708A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.708V4.96H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.04l3.007-2.332z"
    />
    <path
      fill="#EA4335"
      d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.96L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
    />
  </svg>
)
