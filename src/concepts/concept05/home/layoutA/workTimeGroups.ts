import type { WorkItem } from '@/data/workItems'
import { PROTOTYPE_TODAY } from '@/lib/utils'

export type WorkFilter = 'mine' | 'waiting' | 'approaching'

export type TimeGroupId =
  | 'overdue'
  | 'today'
  | 'tomorrow'
  | 'thisWeek'
  | 'thisMonth'
  | 'later'
  | 'unscheduled'

export const TIME_GROUP_ORDER: TimeGroupId[] = [
  'overdue',
  'today',
  'tomorrow',
  'thisWeek',
  'thisMonth',
  'later',
  'unscheduled',
]

export const TIME_GROUP_LABEL: Record<TimeGroupId, string> = {
  overdue: '已逾期',
  today: '今天',
  tomorrow: '明天',
  thisWeek: '本周',
  thisMonth: '本月',
  later: '更晚',
  unscheduled: '未排期',
}

function startOfDay(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function addDays(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return startOfDay(x)
}

/** Monday-start week containing `d`. */
function weekBounds(d: Date) {
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const start = addDays(d, diff)
  const end = addDays(start, 6)
  return { start, end }
}

function monthEnd(d: Date) {
  return startOfDay(new Date(d.getFullYear(), d.getMonth() + 1, 0))
}

function parseIsoDate(raw: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null
  const d = new Date(`${raw}T00:00:00`)
  return Number.isNaN(d.getTime()) ? null : startOfDay(d)
}

/**
 * Resolve the grouping date by filter:
 * - mine → task due date
 * - waiting → expected response / follow-up
 * - approaching → expected stage-entry
 */
export function resolveWorkItemDate(item: WorkItem, filter: WorkFilter): Date | null {
  const today = startOfDay(PROTOTYPE_TODAY)
  const text = item.deadline

  if (filter === 'approaching') {
    const iso = parseIsoDate(text)
    if (iso) return iso
    if (item.dateLabel) {
      // e.g. 11/12 relative to prototype year
      const m = item.dateLabel.match(/^(\d{1,2})\/(\d{1,2})$/)
      if (m) {
        return startOfDay(
          new Date(PROTOTYPE_TODAY.getFullYear(), Number(m[1]) - 1, Number(m[2])),
        )
      }
    }
  }

  if (text.includes('今天')) return today
  if (text.includes('明天')) return addDays(today, 1)

  const inDays = text.match(/(\d+)\s*天/)
  if (inDays) return addDays(today, Number(inDays[1]))

  if (text.includes('本周')) {
    // Remaining week bucket: day-after-tomorrow when available, else week end
    const { end } = weekBounds(today)
    const candidate = addDays(today, 2)
    return candidate <= end ? candidate : end
  }

  if (text.includes('本月')) {
    const end = monthEnd(today)
    const { end: weekEnd } = weekBounds(today)
    const afterWeek = addDays(weekEnd, 1)
    return afterWeek <= end ? afterWeek : end
  }

  const iso = parseIsoDate(text)
  if (iso) return iso

  return null
}

export function timeGroupForDate(date: Date | null, today = startOfDay(PROTOTYPE_TODAY)): TimeGroupId {
  if (!date) return 'unscheduled'
  const d = startOfDay(date)
  if (d < today) return 'overdue'
  if (d.getTime() === today.getTime()) return 'today'
  const tomorrow = addDays(today, 1)
  if (d.getTime() === tomorrow.getTime()) return 'tomorrow'

  const { end: weekEnd } = weekBounds(today)
  if (d > tomorrow && d <= weekEnd) return 'thisWeek'

  const mEnd = monthEnd(today)
  if (d > weekEnd && d <= mEnd) return 'thisMonth'
  if (d > mEnd) return 'later'
  return 'unscheduled'
}

export type TimeGroupBucket = {
  id: TimeGroupId
  label: string
  items: WorkItem[]
}

/** Non-overlapping chronological groups; empty groups omitted. */
export function groupWorkItems(items: WorkItem[], filter: WorkFilter): TimeGroupBucket[] {
  const buckets = new Map<TimeGroupId, WorkItem[]>()
  for (const id of TIME_GROUP_ORDER) buckets.set(id, [])

  for (const item of items) {
    const date = resolveWorkItemDate(item, filter)
    const group = timeGroupForDate(date)
    buckets.get(group)!.push(item)
  }

  return TIME_GROUP_ORDER.map((id) => ({
    id,
    label: TIME_GROUP_LABEL[id],
    items: buckets.get(id)!,
  })).filter((b) => b.items.length > 0)
}
