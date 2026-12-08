import type { Concept05Notification } from './types'

/** Build a Concept 05–only deep link for a notification. */
export function notificationHref(n: Concept05Notification): string {
  const step = n.target.stepId ?? (n.taskId as string | undefined)

  if (n.target.surface === 'drawer' || n.type === 'UPDATE') {
    const params = new URLSearchParams()
    params.set('project', n.projectId)
    if (n.stageId) params.set('stage', n.stageId)
    if (n.commentId) params.set('comment', n.commentId)
    return `/concept-05/projects?${params.toString()}`
  }

  // Pass notification stage when present; Workspace falls back to project current stage otherwise.
  const params = new URLSearchParams()
  if (n.stageId) params.set('stage', n.stageId)
  if (step) params.set('step', step)
  if (n.commentId) params.set('comment', n.commentId)
  const qs = params.toString()
  return qs
    ? `/concept-05/projects/${n.projectId}?${qs}`
    : `/concept-05/projects/${n.projectId}`
}

export const NOTIFICATION_TYPE_LABEL: Record<Concept05Notification['type'], string> = {
  HANDOFF: '项目交接',
  TASK: '待处理事项',
  DEADLINE: '截止日期提醒',
  UPDATE: '项目状态更新',
  COMMENT: '阶段评论',
  COMMENT_MENTION: '评论提及',
  COMMENT_REPLY: '评论回复',
}
