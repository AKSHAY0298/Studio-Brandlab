import { Shell } from '@/components/layout/Shell'
import { TopBar } from '@/components/layout/TopBar'
import { Icon } from '@/components/ui/Icon'
import { Stagger } from '@/components/ui/Stagger'
import { useCreditPackages } from '@/hooks/useCreditPackages'
import { useCurrentUser } from '@/hooks/useCurrentUser'

export const Billing = () => {
  const { data: packages = [], isLoading } = useCreditPackages()
  const { user } = useCurrentUser()
  const credits = user?.credits ?? 0
  const purchased = user?.totalCreditsPurchased ?? 0
  const spent = user?.totalCreditsSpent ?? 0
  const totalEver = purchased + spent + credits
  const spentPct = totalEver > 0 ? Math.min(100, Math.round((spent / totalEver) * 100)) : 0
  return (
    <Shell>
      <main className="md:ml-[248px] min-h-screen relative z-10">
        <TopBar title="Billing & Credits" />
        <div className="p-xl max-w-[1100px] mx-auto flex flex-col gap-xl">
          <Stagger i={0}>
            {isLoading ? (
              <div className="grid md:grid-cols-3 gap-lg">
                {[0, 1, 2].map((k) => (
                  <div key={k} className="rounded-2xl hair bg-surface p-lg">
                    <div className="skeleton h-5 w-24 rounded mb-md"></div>
                    <div className="skeleton h-8 w-32 rounded mb-lg"></div>
                    <div className="skeleton h-4 w-full rounded mb-base"></div>
                    <div className="skeleton h-4 w-3/4 rounded"></div>
                  </div>
                ))}
              </div>
            ) : packages.length === 0 ? (
              <div className="hair rounded-xl bg-surface p-xxl text-center">
                <p className="text-muted">No packages available yet.</p>
                <p className="text-small text-subtle mt-xs">
                  Configure credit packages in the admin panel.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-lg">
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
                      <div className="text-h2">{p.productId.replace(/_/g, ' ')}</div>
                      {p.badge && <div className="text-muted text-small">{p.badge}</div>}
                      <div className="mt-sm font-mono text-display">
                        ₹{p.priceInr}
                        <span className="text-muted text-small"> one-time</span>
                      </div>
                      <div className="mt-md flex flex-col gap-sm">
                        <div className="flex items-center gap-sm text-small">
                          <Icon n="check" cls="text-[18px] text-accent" />
                          {totalCredits.toLocaleString()} credits
                        </div>
                        {p.bonus > 0 && (
                          <div className="flex items-center gap-sm text-small text-success">
                            <Icon n="check" cls="text-[18px] text-accent" />+{p.bonus} bonus
                          </div>
                        )}
                        <div className="flex items-center gap-sm text-small text-muted">
                          <Icon n="check" cls="text-[18px] text-accent" />
                          ₹{(p.priceInr / totalCredits).toFixed(2)} per credit
                        </div>
                      </div>
                      <button
                        className={
                          'mt-lg w-full py-sm rounded-xl text-small font-medium ' +
                          (hot
                            ? 'bg-primary text-on-primary'
                            : 'hair hover:bg-surface-low transition-colors')
                        }
                      >
                        {hot ? 'Buy ' + p.productId.replace(/_/g, ' ') : 'Buy'}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </Stagger>
          <Stagger i={1}>
            <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm">
              <h2 className="text-h2 mb-md">Cost per action</h2>
              <div className="flex flex-col">
                {[
                  ['Headshot batch (40)', '120'],
                  ['Ad creative set (8)', '60'],
                  ['UGC video (15s)', '90'],
                  ['Chat generation', '8'],
                ].map(([a, c], i) => (
                  <div
                    key={a}
                    className={'flex items-center justify-between py-md ' + (i < 3 ? 'hair-b' : '')}
                  >
                    <span className="text-small">{a}</span>
                    <span className="font-mono text-mono text-muted">{c} cr</span>
                  </div>
                ))}
              </div>
            </div>
          </Stagger>
          <Stagger i={2}>
            <div className="bg-surface hair rounded-xl p-lg soft-shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-h2">Your credits</h2>
                <span className="font-mono text-mono text-muted">
                  {credits.toLocaleString()} remaining
                </span>
              </div>
              <div className="h-2 bg-surface-low rounded-full mt-md overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all"
                  style={{ width: spentPct + '%' }}
                ></div>
              </div>
              <div className="mt-md flex items-center justify-between text-small text-muted">
                <span>Spent: {spent.toLocaleString()}</span>
                <span>Purchased: {purchased.toLocaleString()}</span>
              </div>
            </div>
          </Stagger>
        </div>
      </main>
    </Shell>
  )
}
