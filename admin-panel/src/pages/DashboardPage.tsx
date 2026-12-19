import { useEffect, useState } from 'react'
import {
  collection,
  collectionGroup,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  getCountFromServer,
} from 'firebase/firestore'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { Users, Sparkles, Image, TrendingUp } from 'lucide-react'
import { db } from '@/lib/firebase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { startOfMonth, daysAgoTimestamp } from '@/utils/timestamp'
import { format } from 'date-fns'

const COLORS = ['#6A4DFF', '#CDFF00', '#22C55E', '#F59E0B', '#EF4444', '#06B6D4']

interface KpiData {
  totalUsers: number
  totalGenerations: number
  totalPrompts: number
  totalPromptsActive: number
  monthlyRevenue: number
}

interface DailyPoint {
  date: string
  count: number
}

export default function DashboardPage() {
  const [kpi, setKpi] = useState<KpiData | null>(null)
  const [gensByDay, setGensByDay] = useState<DailyPoint[]>([])
  const [revByDay, setRevByDay] = useState<DailyPoint[]>([])
  const [topPrompts, setTopPrompts] = useState<{ title: string; useCount: number }[]>([])
  const [modelDist, setModelDist] = useState<{ name: string; value: number }[]>([])
  const [packageDist, setPackageDist] = useState<{ name: string; value: number }[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const [usersCount, promptsSnap, activePromptsCount, genSnap, revSnap] = await Promise.all([
          getCountFromServer(collection(db, 'users')),
          getDocs(query(collection(db, 'prompts'), where('isActive', '==', true))),
          getCountFromServer(query(collection(db, 'prompts'), where('isActive', '==', true))),
          // Sum totalGenerations from users is cheaper than collectionGroup count
          getDocs(query(collection(db, 'users'), limit(200))),
          getDocs(
            query(
              collectionGroup(db, 'transactions'),
              where('type', '==', 'purchase'),
              where('timestamp', '>=', startOfMonth()),
            ),
          ),
        ])

        const totalGenerations = genSnap.docs.reduce(
          (acc, d) => acc + ((d.data().totalGenerations as number) ?? 0),
          0,
        )

        const monthlyRevenue = revSnap.docs.reduce(
          (acc, d) => acc + ((d.data().amount as number) ?? 0),
          0,
        )

        setKpi({
          totalUsers: usersCount.data().count,
          totalGenerations,
          totalPrompts: promptsSnap.size,
          totalPromptsActive: activePromptsCount.data().count,
          monthlyRevenue,
        })

        // Generations per day (last 30d)
        const genDaySnap = await getDocs(
          query(
            collectionGroup(db, 'generations'),
            where('createdAt', '>=', daysAgoTimestamp(30)),
            orderBy('createdAt', 'asc'),
          ),
        )
        const genMap: Record<string, number> = {}
        genDaySnap.docs.forEach((d) => {
          const date = format((d.data().createdAt as { toDate: () => Date }).toDate(), 'MMM dd')
          genMap[date] = (genMap[date] ?? 0) + 1
        })
        setGensByDay(Object.entries(genMap).map(([date, count]) => ({ date, count })))

        // Revenue per day (last 30d)
        const revDaySnap = await getDocs(
          query(
            collectionGroup(db, 'transactions'),
            where('type', '==', 'purchase'),
            where('timestamp', '>=', daysAgoTimestamp(30)),
            orderBy('timestamp', 'asc'),
          ),
        )
        const revMap: Record<string, number> = {}
        revDaySnap.docs.forEach((d) => {
          const date = format((d.data().timestamp as { toDate: () => Date }).toDate(), 'MMM dd')
          revMap[date] = (revMap[date] ?? 0) + ((d.data().amount as number) ?? 0)
        })
        setRevByDay(Object.entries(revMap).map(([date, count]) => ({ date, count })))

        // Top 10 prompts
        const topSnap = await getDocs(
          query(collection(db, 'prompts'), orderBy('useCount', 'desc'), limit(10)),
        )
        setTopPrompts(
          topSnap.docs.map((d) => ({
            title: (d.data().title as string) ?? 'Untitled',
            useCount: (d.data().useCount as number) ?? 0,
          })),
        )

        // Model distribution
        const modelSnap = await getDocs(
          query(collectionGroup(db, 'generations'), where('createdAt', '>=', daysAgoTimestamp(30))),
        )
        const modelMap: Record<string, number> = {}
        modelSnap.docs.forEach((d) => {
          const m = (d.data().model as string) ?? 'unknown'
          modelMap[m] = (modelMap[m] ?? 0) + 1
        })
        setModelDist(
          Object.entries(modelMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([name, value]) => ({ name, value })),
        )

        // Package distribution
        const pkgMap: Record<string, number> = {}
        revDaySnap.docs.forEach((d) => {
          const pid = (d.data().productId as string) ?? 'unknown'
          pkgMap[pid] = (pkgMap[pid] ?? 0) + 1
        })
        setPackageDist(Object.entries(pkgMap).map(([name, value]) => ({ name, value })))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const kpiCards = [
    { label: 'Total Users', value: kpi?.totalUsers, icon: Users, color: 'text-primary' },
    {
      label: 'Total Generations',
      value: kpi?.totalGenerations,
      icon: Image,
      color: 'text-accent',
      note: 'Sum of users.totalGenerations',
    },
    { label: 'Active Prompts', value: kpi?.totalPromptsActive, icon: Sparkles, color: 'text-success' },
    {
      label: 'Revenue This Month',
      value: kpi?.monthlyRevenue != null ? `₹${kpi.monthlyRevenue.toLocaleString()}` : undefined,
      icon: TrendingUp,
      color: 'text-warning',
    },
  ]

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map(({ label, value, icon: Icon, color, note }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-4 py-5 px-5">
              <div className={`h-10 w-10 rounded-xl bg-surfaceDark2 flex items-center justify-center ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-textSecondary">{label}</p>
                {loading ? (
                  <Skeleton className="h-6 w-20 mt-1" />
                ) : (
                  <p className="text-xl font-bold text-textPrimary">{value?.toLocaleString() ?? '—'}</p>
                )}
                {note && <p className="text-[10px] text-textSecondary/50 mt-0.5">{note}</p>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Generations / day (last 30d)</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-48" /> : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={gensByDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#221C3A" />
                  <XAxis dataKey="date" tick={{ fill: '#A09CB9', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#A09CB9', fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#18142A', border: '1px solid #221C3A', borderRadius: 12 }} />
                  <Line type="monotone" dataKey="count" stroke="#6A4DFF" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Revenue / day ₹ (last 30d)</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-48" /> : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={revByDay}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6A4DFF" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6A4DFF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#221C3A" />
                  <XAxis dataKey="date" tick={{ fill: '#A09CB9', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#A09CB9', fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#18142A', border: '1px solid #221C3A', borderRadius: 12 }} />
                  <Area type="monotone" dataKey="count" stroke="#6A4DFF" fill="url(#revGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Top 10 Prompts by Usage</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-56" /> : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={topPrompts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#221C3A" />
                  <XAxis type="number" tick={{ fill: '#A09CB9', fontSize: 11 }} />
                  <YAxis dataKey="title" type="category" width={120} tick={{ fill: '#A09CB9', fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#18142A', border: '1px solid #221C3A', borderRadius: 12 }} />
                  <Bar dataKey="useCount" fill="#6A4DFF" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Package Distribution</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-56" /> : packageDist.length === 0 ? (
              <p className="text-sm text-textSecondary py-10 text-center">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={packageDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name }) => name}>
                    {packageDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#18142A', border: '1px solid #221C3A', borderRadius: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Model distribution */}
      <Card>
        <CardHeader><CardTitle>Most-Used AI Models (last 30d)</CardTitle></CardHeader>
        <CardContent>
          {loading ? <Skeleton className="h-48" /> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={modelDist}>
                <CartesianGrid strokeDasharray="3 3" stroke="#221C3A" />
                <XAxis dataKey="name" tick={{ fill: '#A09CB9', fontSize: 10 }} />
                <YAxis tick={{ fill: '#A09CB9', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#18142A', border: '1px solid #221C3A', borderRadius: 12 }} />
                <Bar dataKey="value" fill="#CDFF00" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

