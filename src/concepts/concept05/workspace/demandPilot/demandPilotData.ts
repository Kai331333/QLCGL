import type { Project, StageId } from '@/data/types'
import { listDemoPersonContacts, resolveDemoContact } from '@/concepts/concept05/contacts/demoContacts'
import { getConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import {
  getLiveDemandDocuments,
  isSessionCreatedProject,
} from '@/concepts/concept05/roleJourney/projectStore'
import { getStageCompletionDemo } from '@/data/stageCompletionDemo'
import type { StageActivity } from '@/data/stageActivity'

/** DEMO-ONLY demand-stage document metadata — not real uploads. */
export type DemandPilotDocument = {
  id: string
  name: string
  fileType: string
  version: string
  uploadedBy: string
  uploadedAt: string
  /** When true, browser can download a tiny generated text blob. */
  hasDemoContent: boolean
  demoBody?: string
  sizeLabel?: string
  /** Session object URL for local prototype uploads. */
  objectUrl?: string
}

export type DemandPilotParticipant = {
  id: string
  name: string
  title: string
}

export type DemandPilotComment = {
  id: string
  projectId: string
  stageId: StageId
  parentId: string | null
  authorId: string
  authorName: string
  body: string
  mentionIds: string[]
  createdAt: string
  sortKey: number
}

export type DemandPilotActivityKind =
  | 'project_created'
  | 'source_email_archived'
  | 'document_attached'
  | 'demand_stage_started'
  | 'demand_information_updated'
  | 'demand_submitted'
  | 'demand_returned'
  | 'demand_approved'
  | 'stage_started'
  | 'document_uploaded'
  | 'document_updated'
  | 'comment_added'
  | 'comment_replied'
  | 'demand_completed'
  | 'historical_import'
  | 'stage_completed'
  | 'stage_handed_off'
  | 'feasibility_review_requested'
  | 'feasibility_returned'
  | 'feasibility_approved'
  | 'terminal_confirmed'
  | 'distribution_confirmed'
  | 'terminal_rejected'
  | 'distribution_rejected'
  | 'info_requested'

/** Downloadable file linked under a timeline event (email archive / upload). */
export type DemandPilotActivityAttachment = {
  id: string
  name: string
  sizeLabel?: string
  objectUrl?: string
  hasDemoContent?: boolean
  demoBody?: string
}

export type DemandPilotActivity = {
  id: string
  projectId: string
  kind: DemandPilotActivityKind
  timestamp: string
  sortKey: number
  actor: string
  action: string
  related?: string
  result?: string
  stageId?: StageId
  /** Nested files shown under this event (e.g. email + attachments). */
  attachments?: DemandPilotActivityAttachment[]
  /** Stage this event belongs to (comments are stage-scoped). */
  stageId?: StageId
  /** Linked comment for timeline body + reply. */
  commentId?: string
  commentBody?: string
}

export function getDemandPilotCurrentAuthor() {
  const role = getConcept05Role()
  return {
    id: role.actorId,
    name: role.actorName,
    title: role.title,
  }
}

function seedDemandDocuments(projectId: string): DemandPilotDocument[] {
  return [
    {
      id: `${projectId}-demand-doc-1`,
      name: '项目需求说明.xlsx',
      fileType: 'XLSX',
      version: 'v1.2',
      uploadedBy: 'Steven Li',
      uploadedAt: '9 月 22 日 14:20',
      hasDemoContent: true,
      demoBody: `【演示文件】项目需求说明\n项目：${projectId}\n阶段：需求发起\n本文件为原型演示内容，非真实业务附件。\n`,
      sizeLabel: '24 KB',
    },
    {
      id: `${projectId}-demand-doc-2`,
      name: '合作范围确认.pdf',
      fileType: 'PDF',
      version: 'v1.0',
      uploadedBy: '张倩',
      uploadedAt: '9 月 24 日 10:05',
      hasDemoContent: false,
      sizeLabel: '180 KB',
    },
    {
      id: `${projectId}-demand-doc-3`,
      name: '需求补充说明.docx',
      fileType: 'DOCX',
      version: 'v1.1',
      uploadedBy: '王悦',
      uploadedAt: '9 月 26 日 16:40',
      hasDemoContent: false,
      sizeLabel: '42 KB',
    },
  ]
}

export function getDemandPilotDocuments(projectId: string): DemandPilotDocument[] {
  const live = getLiveDemandDocuments(projectId)
  if (isSessionCreatedProject(projectId)) return live
  const seed = seedDemandDocuments(projectId)
  const liveIds = new Set(live.map((d) => d.id))
  return [...live, ...seed.filter((d) => !liveIds.has(d.id))]
}

export function getDemandPilotParticipants(project: Project): DemandPilotParticipant[] {
  const names = new Set<string>([
    project.owner,
    project.pendingWith,
    ...project.stages.map((s) => s.owner).filter(Boolean) as string[],
    ...project.stages.map((s) => s.pendingWith).filter(Boolean) as string[],
  ])
  const fromProject: DemandPilotParticipant[] = []
  for (const name of names) {
    const c = resolveDemoContact(name)
    if (c) fromProject.push({ id: c.id, name: c.name, title: c.title })
  }
  if (fromProject.length >= 3) return fromProject
  // Fall back to directory people so @mention always has options.
  const extras = listDemoPersonContacts()
    .filter((c) => !fromProject.some((p) => p.id === c.id))
    .slice(0, 6)
    .map((c) => ({ id: c.id, name: c.name, title: c.title }))
  return [...fromProject, ...extras]
}

/** Seed timeline explaining how demand stage was completed (DEMO-ONLY). */
export function getDemandPilotSeedActivities(projectId: string): DemandPilotActivity[] {
  if (isSessionCreatedProject(projectId)) return []
  const demo = getStageCompletionDemo(projectId, 'demand')
  return [
    {
      id: `${projectId}-demand-handoff`,
      projectId,
      kind: 'stage_handed_off',
      timestamp: demo.completedAt,
      sortKey: 5,
      actor: demo.completedBy,
      action: '交接至可行性评估',
      related: '需求发起 → 可行性评估',
      result: '已交接',
    },
    {
      id: `${projectId}-demand-complete`,
      projectId,
      kind: 'stage_completed',
      timestamp: demo.completedAt,
      sortKey: 4,
      actor: demo.completedBy,
      action: '需求确认完成',
      result: demo.outcome,
    },
    {
      id: `${projectId}-demand-doc-update`,
      projectId,
      kind: 'document_updated',
      timestamp: '9 月 26 日',
      sortKey: 3,
      actor: '区域商务',
      action: '合作范围补充',
      related: '需求补充说明.docx',
    },
    {
      id: `${projectId}-demand-doc-upload`,
      projectId,
      kind: 'document_uploaded',
      timestamp: '9 月 22 日',
      sortKey: 2,
      actor: '中央商务',
      action: '需求说明上传',
      related: '项目需求说明.xlsx',
    },
    {
      id: `${projectId}-demand-start`,
      projectId,
      kind: 'stage_started',
      timestamp: '9 月 18 日',
      sortKey: 1,
      actor: '中央商务',
      action: '项目需求发起',
    },
  ]
}

export function mergeDemandActivities(
  projectId: string,
  existing: StageActivity[],
  live: DemandPilotActivity[],
): DemandPilotActivity[] {
  const fromExisting: DemandPilotActivity[] = existing.map((a) => ({
    id: a.id,
    projectId,
    stageId: a.stageId,
    kind: 'stage_completed',
    timestamp: a.timestamp,
    sortKey: a.sortKey,
    actor: a.actor,
    action: a.action,
    related: a.relatedRecord,
    result: a.outcome,
  }))
  const seed = getDemandPilotSeedActivities(projectId)
  const map = new Map<string, DemandPilotActivity>()
  for (const a of [...fromExisting, ...seed, ...live]) map.set(a.id, a)
  return [...map.values()].sort((a, b) => b.sortKey - a.sortKey)
}

const DEMAND_TIMELINE_KINDS = new Set<DemandPilotActivityKind>([
  'project_created',
  'source_email_archived',
  'document_attached',
  'demand_stage_started',
  'demand_information_updated',
  'demand_submitted',
  'demand_returned',
  'demand_approved',
  'demand_completed',
  'historical_import',
  'stage_started',
  'document_updated',
])

const FEASIBILITY_TIMELINE_KINDS = new Set<DemandPilotActivityKind>([
  'feasibility_review_requested',
  'feasibility_returned',
  'feasibility_approved',
])

/** Which stage an event belongs to. Explicit stageId wins. */
export function activityStageId(activity: DemandPilotActivity): StageId {
  if (activity.stageId) return activity.stageId
  if (activity.kind === 'comment_added' || activity.kind === 'comment_replied') return 'demand'
  if (activity.kind === 'document_uploaded') {
    return activity.action.includes('法务') ? 'feasibility' : 'demand'
  }
  if (DEMAND_TIMELINE_KINDS.has(activity.kind)) return 'demand'
  if (FEASIBILITY_TIMELINE_KINDS.has(activity.kind)) return 'feasibility'
  if (
    activity.kind === 'terminal_confirmed' ||
    activity.kind === 'distribution_confirmed' ||
    activity.kind === 'terminal_rejected' ||
    activity.kind === 'distribution_rejected'
  ) {
    return 'terminal'
  }
  const text = `${activity.action} ${activity.related ?? ''}`
  if (text.includes('政策')) return 'policy'
  if (text.includes('审批')) return 'approval'
  if (text.includes('协议')) return 'contract'
  if (text.includes('支付') || text.includes('返利')) return 'payment'
  if (text.includes('终端')) return 'terminal'
  if (text.includes('可行')) return 'feasibility'
  return 'demand'
}

/**
 * Keep only events of the open stage.
 * Demand stops at 完成了需求发起. Later handoffs stay on the stage they enter.
 */
export function filterActivitiesForStage(
  activities: DemandPilotActivity[],
  stageId: StageId,
): DemandPilotActivity[] {
  return activities.filter((activity) => activityStageId(activity) === stageId)
}
