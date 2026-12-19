import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shell } from '@/components/layout/Shell'
import { TopBar } from '@/components/layout/TopBar'
import { PrimaryBtn, GhostBtn } from '@/components/ui/Buttons'
import { Icon } from '@/components/ui/Icon'
import { Stagger } from '@/components/ui/Stagger'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useGenerations } from '@/hooks/useGenerations'
import { useApiModels } from '@/hooks/useApiModels'
import type { Generation } from '@/types/generation'
import type { ApiModelConfig } from '@/types/apiModelConfig'

const TODAY_FMT = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
})

const DOMAIN_LABELS: Record<string, string> = {
  headshot: 'Headshot',
  ad: 'Ad Creative',
  ugc: 'UGC Video',
  chat: 'Chat',
}

const FILTERS = ['All', 'Headshots', 'Ad Creatives', 'UGC Videos'] as const
const FILTER_DOMAIN: Record<string, string> = {
  Headshots: 'headshot',
  'Ad Creatives': 'ad',
  'UGC Videos': 'ugc',
}

interface TileVM {
  id: string
  imageUrl: string
  aspectCss: string
  label: string
  domain?: string
  time: string
  grp: 'Today' | 'This week' | 'Earlier'
  vid: boolean
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

function describeTime(created: Date, now: Date): { time: string; grp: TileVM['grp'] } {
  const diffDays = Math.round((startOfDay(now).getTime() - startOfDay(created).getTime()) / 86_400_000)
  if (diffDays <= 0) {
    return {
      time: new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(created),
      grp: 'Today',
    }
  }
  if (diffDays === 1) return { time: 'Yesterday', grp: 'This week' }
  if (diffDays <= 6) return { time: `${diffDays}d ago`, grp: 'This week' }
  return {
    time: new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit' }).format(created),
    grp: 'Earlier',
  }
}

function toTileVM(g: Generation, modelMap: Record<string, ApiModelConfig>, now: Date): TileVM {
  const apiModel = modelMap[g.model]
  const domain = apiModel?.domain
  const label = (domain && DOMAIN_LABELS[domain]) || apiModel?.displayName || 'Generation'
  const created = g.createdAt?.toDate ? g.createdAt.toDate() : now
  const { time, grp } = describeTime(created, now)
  return {
    id: g.id,
    imageUrl: g.thumbnailUrl || g.imageUrl,
    aspectCss: (g.aspectRatio || '1:1').replace(':', '/'),
    label,
    domain,
    time,
    grp,
    vid: apiModel?.modelType === 'i2v',
  }
}

const Tile = ({ d }: { d: TileVM }) => (
  <div className="relative group rounded-lg hair bg-surface overflow-hidden break-inside-avoid mb-md">
    <div className="relative" style={{ aspectRatio: d.aspectCss }}>
      <img
        src={d.imageUrl}
        alt={d.label}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute top-sm left-sm bg-surface/90 backdrop-blur hair px-base py-[2px] rounded text-micro font-medium soft-shadow-sm">
        {d.label}
      </div>
      <div className="absolute top-sm right-sm bg-surface/90 backdrop-blur hair px-base py-[2px] rounded text-micro font-mono text-muted">
        {d.time}
      </div>
      {d.vid && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-surface/85 backdrop-blur hair flex items-center justify-center">
            <Icon n="play_arrow" fill />
          </div>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-primary/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-sm">
        <div className="flex justify-between w-full">
          <div className="flex gap-base">
            <a
              href={d.imageUrl}
              download
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="w-8 h-8 rounded-lg bg-surface hair flex items-center justify-center hover:bg-surface-low transition-colors"
            >
              <Icon n="download" cls="text-[18px]" />
            </a>
          </div>
          <div className="flex gap-base">
            <button className="w-8 h-8 rounded-lg bg-surface hair flex items-center justify-center text-muted hover:text-danger transition-colors">
              <Icon n="favorite" cls="text-[18px]" />
            </button>
            <button className="w-8 h-8 rounded-lg bg-surface hair flex items-center justify-center text-muted hover:text-danger transition-colors">
              <Icon n="delete" cls="text-[18px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
)

export const Dashboard = () => {
  const nav = useNavigate()
  const { user } = useCurrentUser()
  const { generations, loading: gensLoading } = useGenerations(user?.id)
  const { data: models = [], isLoading: modelsLoading } = useApiModels()
  const [f, setF] = useState<string>('All')

  const loading = gensLoading || modelsLoading
  const modelMap = Object.fromEntries(models.map((m) => [m.id, m]))
  const now = new Date()

  const items = generations
    .map((g) => toTileVM(g, modelMap, now))
    .filter((d) => f === 'All' || d.domain === FILTER_DOMAIN[f])
  const groups = (['Today', 'This week', 'Earlier'] as const)
    .map((g) => ({ g, list: items.filter((i) => i.grp === g) }))
    .filter((x) => x.list.length)

  return (
    <Shell>
      <main className="md:ml-[248px] min-h-screen relative z-10">
        <TopBar
          title={user?.displayName ? `Welcome, ${user.displayName.split(' ')[0]}` : 'Home'}
          sub={TODAY_FMT.format(new Date())}
          right={
            <>
              <GhostBtn onClick={() => nav('/billing')}>Top up credits</GhostBtn>
              <PrimaryBtn onClick={() => nav('/headshot')}>
                New generation <Icon n="expand_more" cls="text-[18px]" />
              </PrimaryBtn>
            </>
          }
        />
        <div className="p-xl max-w-[1240px] mx-auto">
          <Stagger i={0}>
            <section className="bg-surface hair rounded-xl flex items-stretch overflow-hidden soft-shadow-sm">
              {([
                {
                  l: 'Total Generations',
                  v: (user?.totalGenerations ?? 0).toLocaleString(),
                  spark: true,
                },
                {
                  l: 'Credits Remaining',
                  v: (user?.credits ?? 0).toLocaleString(),
                  bar: true,
                },
                {
                  l: 'Credits Spent',
                  v: (user?.totalCreditsSpent ?? 0).toLocaleString(),
                },
                {
                  l: 'Favorites',
                  v: (user?.totalFavorites ?? 0).toLocaleString(),
                },
              ] as Array<{
                l: string
                v: string
                spark?: boolean
                bar?: boolean
                up?: boolean
                note?: string
              }>).map((s, idx) => (
                <div key={idx} className={'flex-1 px-lg py-md ' + (idx < 3 ? 'hair-r' : '')}>
                  <div className="text-small text-muted">{s.l}</div>
                  <div className="flex items-center justify-between mt-xs">
                    <span
                      className={
                        'font-mono text-mono ' + (s.up ? 'text-success' : 'text-primary')
                      }
                    >
                      {s.up && '▲ '}
                      {s.v}
                    </span>
                    {s.spark && (
                      <div className="flex items-end gap-[2px] h-4 opacity-40">
                        {[3, 5, 4, 6, 5, 8, 7].map((h, k) => (
                          <div
                            key={k}
                            className="w-1 bg-primary rounded-t"
                            style={{ height: h * 3 }}
                          ></div>
                        ))}
                      </div>
                    )}
                    {s.bar && (
                      <div className="w-16 h-1 bg-surface-low rounded-full overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: '35%' }}></div>
                      </div>
                    )}
                    {s.note && <span className="text-micro text-subtle">{s.note}</span>}
                  </div>
                </div>
              ))}
            </section>
          </Stagger>

          <Stagger i={1}>
            <div className="flex items-center justify-between mt-xl mb-lg">
              <div className="flex bg-surface hair rounded-lg p-[3px]">
                {FILTERS.map((x) => (
                  <button
                    key={x}
                    onClick={() => setF(x)}
                    className={
                      'px-md py-base rounded-md text-small font-medium transition-colors ' +
                      (f === x ? 'bg-accent-soft text-accent' : 'text-muted hover:text-primary')
                    }
                  >
                    {x}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-sm">
                <div className="relative hidden sm:block">
                  <Icon
                    n="search"
                    cls="text-[18px] absolute left-sm top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    placeholder="Search assets..."
                    className="pl-xl pr-md h-9 bg-surface hair rounded-lg text-small w-[220px] focus:border-accent focus:ring-2 focus:ring-accent-soft outline-none transition-all"
                  />
                </div>
                <button className="h-9 px-sm bg-surface hair rounded-lg text-small font-medium inline-flex items-center gap-base hover:bg-surface-low transition-colors">
                  <Icon n="sort" cls="text-[18px]" /> Newest
                </button>
              </div>
            </div>
          </Stagger>

          {loading ? (
            <div className="columns-2 lg:columns-4 gap-md">
              {[280, 360, 300, 340, 300, 260, 360, 300].map((h, k) => (
                <div key={k} className="skeleton rounded-lg mb-md" style={{ height: h }}></div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="hair rounded-xl bg-surface p-xxl text-center">
              <p className="text-muted">No {f.toLowerCase()} yet.</p>
              <PrimaryBtn onClick={() => nav('/headshot')} cls="mt-md">
                New generation
              </PrimaryBtn>
            </div>
          ) : (
            groups.map((grp) => (
              <div key={grp.g} className="mb-xl">
                <div className="flex items-center gap-sm mb-md">
                  <h2 className="text-micro uppercase text-muted font-semibold">{grp.g}</h2>
                  <div className="h-px bg-line flex-1"></div>
                  <span className="text-micro font-mono text-subtle">{grp.list.length}</span>
                </div>
                <div className="columns-2 lg:columns-4 gap-md">
                  {grp.list.map((d, k) => (
                    <div key={d.id} className="fade-up" style={{ animationDelay: k * 45 + 'ms' }}>
                      <Tile d={d} />
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </Shell>
  )
}
