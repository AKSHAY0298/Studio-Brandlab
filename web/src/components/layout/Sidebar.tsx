import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '../ui/Icon'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentUser } from '@/hooks/useCurrentUser'

export const NAV = [
  { id: 'dashboard', icon: 'dashboard', label: 'Dashboard', path: '/dashboard' },
  { id: 'headshot', icon: 'face_retouching_natural', label: 'Headshot Studio', path: '/headshot' },
  { id: 'ad', icon: 'campaign', label: 'Ad Creative Studio', path: '/ad' },
  { id: 'ugc', icon: 'video_library', label: 'UGC Video Studio', path: '/ugc' },
  { id: 'chat', icon: 'smart_toy', label: 'AI Chat Assistant', path: '/chat' },
  { id: 'billing', icon: 'payments', label: 'Billing & Credits', path: '/billing' },
] as const

const CREDIT_BAR_MAX = 1200

export const Sidebar = () => {
  const loc = useLocation()
  const nav = useNavigate()
  const { user: fbUser, signOut } = useAuth()
  const { user, loading } = useCurrentUser()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [menuOpen])

  const credits = user?.credits ?? 0
  const creditPct = Math.min(100, Math.round((credits / CREDIT_BAR_MAX) * 100))
  const displayName = user?.displayName || fbUser?.displayName || 'User'
  const photo = user?.photoUrl || fbUser?.photoURL || null
  const initials = displayName.slice(0, 1).toUpperCase()

  return (
    <aside className="fixed left-0 top-0 h-full w-[248px] bg-surface hair-r hidden md:flex flex-col z-50">
      <Link to="/" className="px-lg py-lg flex items-center gap-sm text-left">
        <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center">
          <Icon n="bolt" fill />
        </span>
        <div>
          <div className="text-h1 font-semibold tracking-tight leading-none">BrandStudio</div>
          <div className="text-micro text-muted mt-xs uppercase">Creative Workspace</div>
        </div>
      </Link>
      <nav className="flex-1 flex flex-col gap-[2px] px-sm mt-md">
        {NAV.map((it) => {
          const active = loc.pathname === it.path
          return (
            <Link
              key={it.id}
              to={it.path}
              className={
                'flex items-center gap-sm px-md py-sm rounded-lg text-body transition-all duration-200 text-left ' +
                (active
                  ? 'bg-accent-soft text-accent font-medium border-l-2 border-accent rounded-l-none'
                  : 'text-muted hover:text-primary hover:bg-surface-low')
              }
            >
              <Icon n={it.icon} fill={active} /> <span>{it.label}</span>
            </Link>
          )
        })}
      </nav>
      <div className="px-md pb-lg pt-md">
        {fbUser ? (
          <>
            <div className="hair rounded-xl p-md mb-sm">
              <div className="flex items-center justify-between text-small">
                <span className="text-muted">Credits</span>
                <span className="font-mono text-mono">
                  {loading ? '—' : credits.toLocaleString()}
                </span>
              </div>
              <div className="h-1 bg-surface-low rounded-full mt-base overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all"
                  style={{ width: creditPct + '%' }}
                ></div>
              </div>
              <button
                onClick={() => nav('/billing')}
                className="mt-sm w-full text-small font-medium hair rounded-lg py-base hover:bg-surface-low transition-colors"
              >
                Top up
              </button>
            </div>
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="w-full flex items-center gap-sm px-base py-base rounded-lg hover:bg-surface-low transition-colors text-left"
              >
                {photo ? (
                  <img
                    src={photo}
                    alt={displayName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full ph2 flex items-center justify-center text-small font-semibold">
                    {initials}
                  </div>
                )}
                <div className="text-small leading-tight flex-1 min-w-0">
                  <div className="font-medium truncate">{displayName}</div>
                  <div className="text-muted text-micro truncate">
                    {fbUser.email ?? ''}
                  </div>
                </div>
                <Icon n="expand_less" cls="text-[18px] text-muted" />
              </button>
              {menuOpen && (
                <div className="absolute bottom-full left-0 right-0 mb-sm bg-surface hair rounded-xl soft-shadow overflow-hidden">
                  <button
                    onClick={async () => {
                      setMenuOpen(false)
                      await signOut()
                      nav('/')
                    }}
                    className="w-full flex items-center gap-sm px-md py-sm text-small text-left hover:bg-surface-low transition-colors"
                  >
                    <Icon n="logout" cls="text-[18px]" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <button
            onClick={() => nav('/login')}
            className="w-full flex items-center justify-center gap-sm px-md py-sm rounded-xl bg-primary text-on-primary text-small font-medium hover:opacity-90 transition-opacity"
          >
            <Icon n="login" cls="text-[18px]" /> Sign in
          </button>
        )}
      </div>
    </aside>
  )
}
