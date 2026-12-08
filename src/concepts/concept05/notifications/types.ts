import type { AgreementStepId } from '@/data/agreementWorkflow'
import type { StageId } from '@/data/types'

/** Concept 05 demo notification kinds — not backend events. */
export type Concept05NotificationType =
  | 'HANDOFF'
  | 'TASK'
  | 'DEADLINE'
  | 'UPDATE'
  | 'COMMENT'
  | 'COMMENT_MENTION'
  | 'COMMENT_REPLY'

export type Concept05NotificationPriority = 'low' | 'normal' | 'high'

export interface Concept05NotificationTarget {
  /** workspace → Project Workspace; drawer → Portfolio Project Drawer */
  surface: 'workspace' | 'drawer'
  stepId?: AgreementStepId
}

export interface Concept05Notification {
  id: string
  type: Concept05NotificationType
  projectId: string
  stageId?: StageId
  taskId?: string
  commentId?: string
  title: string
  description: string
  createdAt: string
  readAt: string | null
  priority: Concept05NotificationPriority
  target: Concept05NotificationTarget
  /**
   * When set, only that mock recipient sees the notification.
   * Current agreement-signing actor id: `actor-agreement-owner`.
   */
  recipientId?: string
}

/** @deprecated Prefer getConcept05Role().actorId — kept for export/compat references. */
export const CONCEPT05_CURRENT_ACTOR_ID = 'actor-agreement-owner'

export type Concept05NotificationFilter = 'all' | 'unread'
