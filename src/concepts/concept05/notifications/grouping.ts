import { CONCEPT05_NOTIFICATION_NOW } from './mockNotifications'
import type { Concept05Notification } from './types'

export type NotificationGroupKey = 'today' | 'yesterday' | 'earlier'

export const NOTIFICATION_GROUP_LABEL: Record<NotificationGroupKey, string> = {
  today: '今天',
  yesterday: '昨天',
  earlier: '更早',
}

function dayKey(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function groupKeyFor(iso: string, now = CONCEPT05_NOTIFICATION_NOW): NotificationGroupKey {
  const created = new Date(iso)
  const today = dayKey(now.toISOString())
  const yesterdayDate = new Date(now)
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const yesterday = dayKey(yesterdayDate.toISOString())
  const key = dayKey(created.toISOString())
  if (key === today) return 'today'
  if (key === yesterday) return 'yesterday'
  return 'earlier'
}

export function groupNotifications(items: Concept05Notification[]) {
  const buckets: Record<NotificationGroupKey, Concept05Notification[]> = {
    today: [],
    yesterday: [],
    earlier: [],
  }
  const sorted = [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
  for (const item of sorted) {
    buckets[groupKeyFor(item.createdAt)].push(item)
  }
  return (['today', 'yesterday', 'earlier'] as const)
    .map((key) => ({ key, label: NOTIFICATION_GROUP_LABEL[key], items: buckets[key] }))
    .filter((g) => g.items.length > 0)
}
