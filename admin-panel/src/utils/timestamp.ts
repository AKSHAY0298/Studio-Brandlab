import { Timestamp } from 'firebase/firestore'
import { format, formatDistanceToNow } from 'date-fns'

export function toDate(ts: Timestamp | null | undefined): Date | null {
  if (!ts) return null
  return ts.toDate()
}

export function formatTs(ts: Timestamp | null | undefined, fmt = 'dd MMM yyyy, HH:mm'): string {
  const d = toDate(ts)
  if (!d) return '—'
  return format(d, fmt)
}

export function timeAgo(ts: Timestamp | null | undefined): string {
  const d = toDate(ts)
  if (!d) return '—'
  return formatDistanceToNow(d, { addSuffix: true })
}

export function startOfMonth(): Timestamp {
  const now = new Date()
  return Timestamp.fromDate(new Date(now.getFullYear(), now.getMonth(), 1))
}

export function daysAgoTimestamp(days: number): Timestamp {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(0, 0, 0, 0)
  return Timestamp.fromDate(d)
}

export function tsFromDate(d: Date): Timestamp {
  return Timestamp.fromDate(d)
}
