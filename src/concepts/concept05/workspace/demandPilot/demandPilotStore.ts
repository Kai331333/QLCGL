import { useSyncExternalStore } from 'react'
import {
  notificationRecipientIdsForContact,
  notificationRecipientIdsForLabel,
  resolveDemoContact,
} from '@/concepts/concept05/contacts/demoContacts'
import { showContactToast } from '@/concepts/concept05/contacts/contactToast'
import {
  pushConcept05Notification,
} from '@/concepts/concept05/notifications/notificationStore'
import type { Concept05Notification } from '@/concepts/concept05/notifications/types'
import { getConcept05Project, isProjectEnded } from '@/concepts/concept05/roleJourney/projectStore'
import { getStage } from '@/data/stages'
import type { StageId } from '@/data/types'
import type { DemandPilotActivity, DemandPilotComment } from './demandPilotData'
import { getDemandPilotCurrentAuthor } from './demandPilotData'

type ScopeKey = string

type ScopeState = {
  comments: DemandPilotComment[]
  activities: DemandPilotActivity[]
  seq: number
}

const scopes = new Map<ScopeKey, ScopeState>()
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

function keyOf(projectId: string) {
  return `${projectId}:demand`
}

function ensure(projectId: string): ScopeState {
  const key = keyOf(projectId)
  let s = scopes.get(key)
  if (!s) {
    s = { comments: [], activities: [], seq: 1000 }
    scopes.set(key, s)
  }
  return s
}

function snapshot(projectId: string): ScopeState {
  const s = ensure(projectId)
  return {
    comments: s.comments,
    activities: s.activities,
    seq: s.seq,
  }
}

let cacheToken = 0
const cached = new Map<string, { token: number; value: ScopeState }>()

function getCached(projectId: string) {
  const hit = cached.get(projectId)
  if (hit && hit.token === cacheToken) return hit.value
  const value = snapshot(projectId)
  cached.set(projectId, { token: cacheToken, value })
  return value
}

function bump() {
  cacheToken += 1
  emit()
}

function nowLabel() {
  const d = new Date()
  const m = d.getMonth() + 1
  const day = d.getDate()
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${m} 月 ${day} 日 ${hh}:${mm}`
}

function isoNow() {
  return new Date().toISOString()
}

function stageOwnerContact(projectId: string, stageId: StageId) {
  const project = getConcept05Project(projectId)
  if (!project) return null
  const stage = project.stages.find((s) => s.id === stageId)
  const name =
    stage?.pendingWith?.trim() ||
    stage?.owner?.trim() ||
    project.pendingWith?.trim() ||
    project.owner?.trim() ||
    ''
  if (!name) return null
  return resolveDemoContact(name)
}

export function addDemandComment(input: {
  projectId: string
  projectName: string
  body: string
  mentionIds: string[]
  mentionNames: Record<string, string>
  parentId?: string | null
  stageId?: StageId
}) {
  if (isProjectEnded(input.projectId)) return
  const stageId: StageId = input.stageId ?? 'demand'
  const stageName = getStage(stageId).name
  const s = ensure(input.projectId)
  const author = getDemandPilotCurrentAuthor()
  s.seq += 1
  const id = `${input.projectId}-${stageId}-c-${s.seq}`
  const comment: DemandPilotComment = {
    id,
    projectId: input.projectId,
    stageId,
    parentId: input.parentId ?? null,
    authorId: author.id,
    authorName: author.name,
    body: input.body.trim(),
    mentionIds: input.mentionIds,
    createdAt: nowLabel(),
    sortKey: Date.now(),
  }
  s.comments = [comment, ...s.comments]

  const isReply = !!input.parentId
  const activity: DemandPilotActivity = {
    id: `${input.projectId}-${stageId}-act-${s.seq}`,
    projectId: input.projectId,
    kind: isReply ? 'comment_replied' : 'comment_added',
    timestamp: comment.createdAt,
    sortKey: comment.sortKey,
    actor: author.name,
    action: isReply ? '回复了评论' : '发表了评论',
    stageId,
    commentId: id,
    commentBody: comment.body,
  }
  s.activities = [activity, ...s.activities]

  const preview = comment.body.slice(0, 60)
  const notified = new Set<string>()
  const authorRecipientIds = new Set(notificationRecipientIdsForLabel(author.name))

  const notify = (
    recipients: string[],
    draft: Omit<Concept05Notification, 'id' | 'recipientId'> & { idPrefix: string },
  ) => {
    for (const recipientId of recipients) {
      if (!recipientId || authorRecipientIds.has(recipientId)) continue
      if (notified.has(recipientId)) continue
      notified.add(recipientId)
      const { idPrefix, ...rest } = draft
      pushConcept05Notification({
        ...rest,
        id: `${idPrefix}-${recipientId}`,
        recipientId,
      })
    }
  }

  // @mentions
  for (const mentionId of input.mentionIds) {
    const mentionName = input.mentionNames[mentionId]
    if (!mentionName || mentionName === author.name) continue
    const contact =
      resolveDemoContact(mentionId) ?? resolveDemoContact(mentionName)
    const recipients = contact
      ? notificationRecipientIdsForContact(contact)
      : [mentionId]
    notify(recipients, {
      idPrefix: `n-mention-${id}`,
      type: 'COMMENT_MENTION',
      projectId: input.projectId,
      stageId,
      commentId: id,
      title: `${author.name} 在${stageName}中提及了你`,
      description: `${input.projectName} · ${preview}`,
      createdAt: isoNow(),
      readAt: null,
      priority: 'normal',
      target: { surface: 'workspace' },
    })
  }

  // Reply → original author
  if (isReply && input.parentId) {
    const parent = s.comments.find((c) => c.id === input.parentId)
    if (parent && parent.authorName !== author.name) {
      const parentContact =
        resolveDemoContact(parent.authorName) ??
        resolveDemoContact(parent.authorId)
      const recipients = parentContact
        ? notificationRecipientIdsForContact(parentContact)
        : notificationRecipientIdsForLabel(parent.authorName)
      notify(recipients.length ? recipients : [parent.authorId], {
        idPrefix: `n-reply-${id}`,
        type: 'COMMENT_REPLY',
        projectId: input.projectId,
        stageId,
        commentId: id,
        title: `${author.name} 回复了你的评论`,
        description: `${input.projectName} · ${preview}`,
        createdAt: isoNow(),
        readAt: null,
        priority: 'normal',
        target: { surface: 'workspace' },
      })
    }
  }

  // Stage owner always gets a heads-up (unless they wrote it).
  const owner = stageOwnerContact(input.projectId, stageId)
  if (owner && owner.name !== author.name) {
    notify(notificationRecipientIdsForContact(owner), {
      idPrefix: `n-comment-owner-${id}`,
      type: 'COMMENT',
      projectId: input.projectId,
      stageId,
      commentId: id,
      title: `${author.name} 评论了${stageName}`,
      description: `${input.projectName} · ${preview}`,
      createdAt: isoNow(),
      readAt: null,
      priority: 'high',
      target: { surface: 'workspace' },
    })
  }

  if (notified.size > 0) {
    const bits: string[] = []
    if (owner && owner.name !== author.name) bits.push(`负责人 ${owner.name}`)
    const mentioned = [...input.mentionIds]
      .map((mid) => input.mentionNames[mid])
      .filter((n): n is string => !!n && n !== author.name)
    if (mentioned.length) bits.push(`@${mentioned.join('、')}`)
    showContactToast('已发送铃铛通知', 'ok', {
      duration: 2400,
      description: bits.length ? bits.join(' · ') : '相关成员已收到提醒',
    })
  } else if (owner && owner.name === author.name) {
    showContactToast('留言已发布', 'ok', {
      duration: 2400,
      description: '阶段负责人为你本人，未重复提醒；@他人后对方会收到铃铛',
    })
  }

  bump()
  return comment
}

/** Read-only snapshot for Concept 05 export aggregation (does not mutate state). */
export function getDemandPilotSnapshot(projectId: string) {
  return getCached(projectId)
}

export function useDemandPilotState(projectId: string) {
  return useSyncExternalStore(
    subscribe,
    () => getCached(projectId),
    () => getCached(projectId),
  )
}
