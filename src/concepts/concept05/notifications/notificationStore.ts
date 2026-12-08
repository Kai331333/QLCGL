import { useSyncExternalStore } from 'react'
import {
  notificationRecipientIdsForLabel,
  resolveDemoContact,
} from '@/concepts/concept05/contacts/demoContacts'
import {
  getConcept05Role,
  onConcept05RoleChange,
} from '@/concepts/concept05/roleJourney/roleStore'
import { CONCEPT05_MOCK_NOTIFICATIONS } from './mockNotifications'
import type { Concept05Notification } from './types'

type ReadOverrides = Record<string, string | null>

let readOverrides: ReadOverrides = {}
/** Session-local notifications (e.g. demand-pilot mentions) — not mock fixtures. */
let dynamicNotifications: Concept05Notification[] = []
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function mergeNotification(base: Concept05Notification): Concept05Notification {
  if (!(base.id in readOverrides)) return base
  return { ...base, readAt: readOverrides[base.id] }
}

function currentActorId() {
  return getConcept05Role().actorId
}

function visibleForCurrentActor(n: Concept05Notification) {
  if (!n.recipientId) return true
  const role = getConcept05Role()
  if (n.recipientId === role.actorId) return true
  // Mentions / stage-owner alerts often use demo contact ids (person-*).
  const mine = new Set(notificationRecipientIdsForLabel(role.actorName))
  if (mine.has(n.recipientId)) return true
  const contact = resolveDemoContact(role.actorName)
  if (contact && n.recipientId === contact.id) return true
  return false
}

function getSnapshot(): Concept05Notification[] {
  return [...CONCEPT05_MOCK_NOTIFICATIONS, ...dynamicNotifications]
    .map(mergeNotification)
    .filter(visibleForCurrentActor)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

let cachedSnapshot = getSnapshot()
let cacheToken = 0
let lastToken = -1

function getCachedSnapshot() {
  if (lastToken !== cacheToken) {
    lastToken = cacheToken
    cachedSnapshot = getSnapshot()
  }
  return cachedSnapshot
}

function bump() {
  cacheToken += 1
  emit()
}

onConcept05RoleChange(() => {
  bump()
})

export function markNotificationRead(id: string, at = new Date().toISOString()) {
  const current = getCachedSnapshot().find((n) => n.id === id)
  if (!current || current.readAt) return
  readOverrides = { ...readOverrides, [id]: at }
  bump()
}

export function markAllNotificationsRead(at = new Date().toISOString()) {
  const next: ReadOverrides = { ...readOverrides }
  let changed = false
  for (const n of getCachedSnapshot()) {
    if (!n.readAt) {
      next[n.id] = at
      changed = true
    }
  }
  if (!changed) return
  readOverrides = next
  bump()
}

/** Append a session-local notification (recipient filtering still applies). */
export function pushConcept05Notification(n: Concept05Notification) {
  dynamicNotifications = [n, ...dynamicNotifications]
  bump()
}

/** Concept 05–scoped notification list with session-local read overrides. */
export function useConcept05Notifications() {
  const notifications = useSyncExternalStore(subscribe, getCachedSnapshot, getCachedSnapshot)
  const unreadCount = notifications.reduce((n, item) => n + (item.readAt ? 0 : 1), 0)
  return {
    notifications,
    unreadCount,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
  }
}
