import { useNavigate } from 'react-router-dom'
import { Icon } from '@/components/ui/Icon'
import { PrimaryBtn, GhostBtn } from '@/components/ui/Buttons'
import { Stagger } from '@/components/ui/Stagger'
import { NAV } from '@/components/layout/Sidebar'
import { useCreditPackages } from '@/hooks/useCreditPackages'
import { useAuth } from '@/hooks/useAuth'
import type { CreditPackage } from '@/types/creditPackage'

const studios = [
  {
    tag: 'Headshot Studio',
    icon: 'face_retouching_natural',
    h: 'Studio-grade headshots, without the studio.',
    p: 'Upload a handful of photos and generate 60+ consistent, on-brand headshots across styles, lighting and backgrounds.',
    ph: 'ph',
    path: '/headshot',
  },
  {
    tag: 'Ad Creative Studio',
    icon: 'campaign',
    h: 'Ads that start with a conversation, not a blank canvas.',
    p: "Drop a product photo. Our AI interviews you, assembles the prompt, and returns 8 polished creatives ready to ship.",
    ph: 'ph2',
    path: '/ad',
  },
  {
    tag: 'UGC Video Studio',
    icon: 'video_library',
    h: 'UGC-style video in minutes, on demand.',
    p: "Pick an avatar, set the tone, write a line — get short-form video creatives that actually look human.",
    ph: 'ph3',
    path: '/ugc',
  },
] as const

function packageDisplayName(p: CreditPackage): string {
  // productId is typically like "credits_500" or "starter" — humanize it
  return p.productId
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export const Landing = () => {
  const nav = useNavigate()
  const { user } = useAuth()
  const { data: packages = [], isLoading } = useCreditPackages()
  return (
    <div className="min-h-screen relative z-10">
      <nav className="sticky top-0 z-50 bg-background/75 backdrop-blur hair-b">
        <div className="max-w-[1180px] mx-auto px-lg h-[68px] flex items-center justify-between">
          <div className="flex items-center gap-sm">
            <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center">
              <Icon n="bolt" fill />
            </span>
            <span className="text-h2">
              BrandStudio<span className="text-accent">.</span>
            </span>
          </div>
          <div className="hidden md:flex items-center gap-xl text-small text-muted">
            <a className="hover:text-primary transition-colors" href="#features">Studios</a>
            <a className="hover:text-primary transition-colors" href="#how">How it works</a>
            <a className="hover:text-primary transition-colors" href="#pricing">Pricing</a>
          </div>
          <div className="flex items-center gap-sm">
            {!user && (
              <button
                onClick={() => nav('/login')}
                className="text-small font-medium text-muted hover:text-primary transition-colors hidden sm:block px-sm"
              >
                Sign in
              </button>
            )}
            <PrimaryBtn onClick={() => nav('/dashboard')}>
              {user ? 'Open app' : 'Get started'} <Icon n="arrow_forward" cls="text-[18px]" />
            </PrimaryBtn>
          </div>
        </div>
      </nav>

      {/* hero */}
      <section className="max-w-[1180px] mx-auto px-lg pt-xxl pb-xl text-center">
        <Stagger i={0}>
          <div className="inline-flex items-center gap-base text-micro uppercase text-muted hair rounded-full px-md py-base bg-surface">
            <span className="w-1.5 h-1.5 rounded-full bg-accent"></span> All-in-one AI creative platform
          </div>
        </Stagger>
        <Stagger i={1}>
          <h1 className="text-hero mt-lg max-w-[820px] mx-auto">
            Your entire brand creative team, in one workspace.
          </h1>
        </Stagger>
        <Stagger i={2}>
          <p className="text-muted text-[18px] leading-relaxed mt-lg max-w-[560px] mx-auto">
            Headshots, ad creatives and UGC video — generated, on-brand, and collected in one place.
            Built for teams that ship fast.
          </p>
        </Stagger>
        <Stagger i={3}>
          <div className="flex items-center justify-center gap-sm mt-xl">
            <PrimaryBtn onClick={() => nav('/dashboard')} cls="px-xl py-md text-body">
              Start creating <Icon n="arrow_forward" cls="text-[18px]" />
            </PrimaryBtn>
            <GhostBtn onClick={() => nav('/ad')} cls="px-xl py-md text-body">
              See the Ad Studio
            </GhostBtn>
          </div>
          <p className="text-micro text-subtle uppercase mt-md">No credit card · 25 free credits</p>
        </Stagger>

        <Stagger i={4}>
          <div className="mt-xxl rounded-2xl hair bg-surface soft-shadow overflow-hidden text-left">
            <div className="hair-b px-md py-sm flex items-center gap-base">
              <span className="w-3 h-3 rounded-full bg-surface-low"></span>
              <span className="w-3 h-3 rounded-full bg-surface-low"></span>
              <span className="w-3 h-3 rounded-full bg-surface-low"></span>
              <span className="ml-base text-micro font-mono text-subtle">app.brandstudio.ai/dashboard</span>
            </div>
            <div className="flex">
              <div className="w-[180px] hair-r p-md hidden sm:flex flex-col gap-sm">
                {NAV.slice(0, 5).map((n, idx) => (
                  <div
                    key={n.id}
                    className={
                      'flex items-center gap-sm text-small px-sm py-base rounded-lg ' +
                      (idx === 0 ? 'bg-accent-soft text-accent' : 'text-muted')
                    }
                  >
                    <Icon n={n.icon} cls="text-[18px]" /> <span className="truncate">{n.label}</span>
                  </div>
                ))}
              </div>
              <div className="flex-1 p-lg">
                <div className="flex gap-sm mb-md">
                  {['2,482', '840', '+14%'].map((v, idx) => (
                    <div key={idx} className="flex-1 hair rounded-xl p-md">
                      <div className="text-micro uppercase text-subtle">
                        {['Generated', 'Credits', 'This month'][idx]}
                      </div>
                      <div className="font-mono text-h1 mt-xs">{v}</div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-sm">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
                    <div
                      key={k}
                      className={'aspect-[3/4] rounded-lg ' + ['ph', 'ph2', 'ph3'][k % 3]}
                    ></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Stagger>
      </section>

      {/* logos */}
      <section className="max-w-[1180px] mx-auto px-lg py-xl">
        <p className="text-center text-micro uppercase text-subtle">
          Trusted by fast-moving brand & growth teams
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-xxl gap-y-md mt-lg opacity-50 text-h2 font-semibold tracking-tight">
          <span>Northwind</span>
          <span>Lumen</span>
          <span>Parcel</span>
          <span>Vela</span>
          <span>Forge</span>
          <span>Atlas</span>
        </div>
      </section>

      {/* features */}
      <section id="features" className="max-w-[1180px] mx-auto px-lg py-xxl">
        <div className="max-w-[560px]">
          <p className="text-micro uppercase text-accent">Three studios, one workspace</p>
          <h2 className="text-display mt-sm">Everything your brand needs to look expensive.</h2>
        </div>
        <div className="mt-xxl flex flex-col gap-xxl">
          {studios.map((s, idx) => (
            <div
              key={s.tag}
              className={
                'grid md:grid-cols-2 gap-xl items-center ' +
                (idx % 2 ? 'md:[&>*:first-child]:order-2' : '')
              }
            >
              <div>
                <div className="inline-flex items-center gap-base text-micro uppercase text-muted hair rounded-full px-md py-base bg-surface">
                  <Icon n={s.icon} cls="text-[16px] text-accent" /> {s.tag}
                </div>
                <h3 className="text-h1 mt-md leading-snug">{s.h}</h3>
                <p className="text-muted mt-sm leading-relaxed">{s.p}</p>
                <button
                  onClick={() => nav(s.path)}
                  className="mt-md text-small font-medium text-accent inline-flex items-center gap-base hover:gap-sm transition-all"
                >
                  Open {s.tag} <Icon n="arrow_forward" cls="text-[18px]" />
                </button>
              </div>
              <div className={'rounded-2xl hair soft-shadow-sm aspect-[4/3] ' + s.ph}></div>
            </div>
          ))}
        </div>
      </section>

      {/* how */}
      <section id="how" className="bg-surface hair-t hair-b">
        <div className="max-w-[1180px] mx-auto px-lg py-xxl">
          <p className="text-micro uppercase text-accent">How it works</p>
          <h2 className="text-display mt-sm max-w-[480px]">
            From idea to on-brand asset in three steps.
          </h2>
          <div className="grid md:grid-cols-3 gap-lg mt-xxl">
            {[
              {
                n: '01',
                t: 'Bring your input',
                d: 'A product photo, a few selfies, or just a prompt. That’s enough to start.',
              },
              {
                n: '02',
                t: 'Let the AI interview you',
                d: 'It asks the right questions and assembles a precise generation prompt for you.',
              },
              {
                n: '03',
                t: 'Generate & collect',
                d: 'Get a batch back instantly. Everything lands in your dashboard library.',
              },
            ].map((x) => (
              <div key={x.n} className="hair rounded-xl p-lg bg-background">
                <div className="font-mono text-h1 text-subtle">{x.n}</div>
                <h3 className="text-h2 mt-md">{x.t}</h3>
                <p className="text-muted text-small mt-sm leading-relaxed">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* pricing — live from credit_packages */}
      <section id="pricing" className="max-w-[1180px] mx-auto px-lg py-xxl">
        <div className="text-center max-w-[520px] mx-auto">
          <p className="text-micro uppercase text-accent">Pricing</p>
          <h2 className="text-display mt-sm">Start free. Scale when it works.</h2>
        </div>
        {isLoading ? (
          <div className="grid md:grid-cols-3 gap-lg mt-xxl">
            {[0, 1, 2].map((k) => (
              <div key={k} className="rounded-2xl hair bg-surface p-lg">
                <div className="skeleton h-5 w-24 rounded mb-md"></div>
                <div className="skeleton h-8 w-32 rounded mb-lg"></div>
                <div className="skeleton h-4 w-full rounded mb-base"></div>
                <div className="skeleton h-4 w-full rounded mb-base"></div>
                <div className="skeleton h-4 w-3/4 rounded"></div>
              </div>
            ))}
          </div>
        ) : packages.length === 0 ? (
          <div className="hair rounded-xl bg-surface p-xxl text-center mt-xxl">
            <p className="text-muted">No packages configured yet.</p>
            <p className="text-small text-subtle mt-xs">
              Add credit packages in the admin panel to see them here.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-lg mt-xxl">
            {packages.map((p) => {
              const hot = p.isPopular || p.isBestValue
              const totalCredits = p.credits + p.bonus
              return (
                <div
                  key={p.id}
                  className={
                    'rounded-2xl p-lg bg-surface ' +
                    (hot ? 'border-2 border-accent soft-shadow' : 'hair')
                  }
                >
                  {p.isPopular && (
                    <div className="text-micro uppercase text-accent mb-sm">Most popular</div>
                  )}
                  {p.isBestValue && !p.isPopular && (
                    <div className="text-micro uppercase text-accent mb-sm">Best value</div>
                  )}
                  <div className="text-h2">{packageDisplayName(p)}</div>
                  {p.badge && <div className="text-muted text-small">{p.badge}</div>}
                  <div className="mt-md flex items-end gap-base">
                    <span className="font-mono text-display">₹{p.priceInr}</span>
                    <span className="text-muted text-small mb-base">one-time</span>
                  </div>
                  <div className="mt-lg flex flex-col gap-sm">
                    <div className="flex items-center gap-sm text-small">
                      <Icon n="check" cls="text-[18px] text-accent" />
                      <span>{totalCredits.toLocaleString()} credits</span>
                    </div>
                    {p.bonus > 0 && (
                      <div className="flex items-center gap-sm text-small">
                        <Icon n="check" cls="text-[18px] text-accent" />
                        <span className="text-success">+{p.bonus} bonus credits</span>
                      </div>
                    )}
                    <div className="flex items-center gap-sm text-small">
                      <Icon n="check" cls="text-[18px] text-accent" />
                      <span>All 3 studios</span>
                    </div>
                    <div className="flex items-center gap-sm text-small text-muted">
                      <Icon n="check" cls="text-[18px] text-accent" />
                      <span>
                        ₹{(p.priceInr / totalCredits).toFixed(2)} per credit
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => nav('/dashboard')}
                    className={
                      'mt-lg w-full py-sm rounded-xl text-small font-medium transition-opacity ' +
                      (hot
                        ? 'bg-primary text-on-primary hover:opacity-90'
                        : 'hair hover:bg-surface-low')
                    }
                  >
                    {hot ? 'Start free trial' : 'Choose ' + packageDisplayName(p)}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* cta */}
      <section className="max-w-[1180px] mx-auto px-lg pb-xxl">
        <div className="rounded-2xl bg-primary text-on-primary px-lg py-xxl text-center soft-shadow">
          <h2 className="text-display max-w-[560px] mx-auto">
            Ship your next campaign before lunch.
          </h2>
          <p className="text-white/60 mt-md max-w-[440px] mx-auto">
            Join the teams generating their entire creative pipeline with BrandStudio.
          </p>
          <button
            onClick={() => nav('/dashboard')}
            className="mt-xl bg-surface text-primary px-xl py-md rounded-xl text-body font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-base"
          >
            Open the app <Icon n="arrow_forward" cls="text-[18px]" />
          </button>
        </div>
      </section>

      <footer className="hair-t">
        <div className="max-w-[1180px] mx-auto px-lg py-xl flex flex-col sm:flex-row items-center justify-between gap-md text-small text-muted">
          <div className="flex items-center gap-sm">
            <span className="w-6 h-6 rounded-md bg-primary text-on-primary flex items-center justify-center">
              <Icon n="bolt" fill cls="text-[14px]" />
            </span>
            BrandStudio AI © 2026
          </div>
          <div className="flex gap-lg">
            <a className="hover:text-primary" href="#">Privacy</a>
            <a className="hover:text-primary" href="#">Terms</a>
            <a className="hover:text-primary" href="#">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
