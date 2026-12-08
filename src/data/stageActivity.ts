import type { ProjectStage, StageId, StageStatus } from './types'
import { getStageCompletionDemo } from './stageCompletionDemo'

/**
 * DEMO-ONLY stage activity / substep model for Project Workspace Layout A.
 * Not production source of truth — do not use for business logic.
 */

export interface StageActivity {
  id: string
  projectId: string
  stageId: StageId
  /** Display timestamp, newest first when sorted. */
  timestamp: string
  /** Sort key: higher = newer. */
  sortKey: number
  actor: string
  action: string
  outcome?: string
  relatedRecord?: string
  /** Optional workflow association (e.g. agreement step category). */
  category?: string
}

export type SubstepState = 'completed' | 'current' | 'future'

export interface StageSubstep {
  id: string
  label: string
  state: SubstepState
}

const TERMINAL_SUBSTEP_LABELS = [
  '清单上传',
  '商务确认',
  '邮件发送',
  '等待医院反馈',
  '完整性检查',
  '最终验证',
] as const

const POLICY_SUBSTEP_LABELS = [
  '口径确认',
  '指标拆分',
  '财务影响评估',
  '测算定稿',
] as const

/** Centralized demo activities. Keys: `${projectId}:${stageId}` or `*:${stageId}` fallback. */
const ACTIVITIES: StageActivity[] = [
  // p2 — demand (completed)
  {
    id: 'p2-demand-3',
    projectId: 'p2',
    stageId: 'demand',
    timestamp: '9 月 28 日',
    sortKey: 20260928,
    actor: '中央商务',
    action: '需求确认完成',
    outcome: '需求已登记',
  },
  {
    id: 'p2-demand-2',
    projectId: 'p2',
    stageId: 'demand',
    timestamp: '9 月 26 日',
    sortKey: 20260926,
    actor: '中央商务',
    action: '项目需求登记',
  },
  {
    id: 'p2-demand-1',
    projectId: 'p2',
    stageId: 'demand',
    timestamp: '9 月 22 日',
    sortKey: 20260922,
    actor: '区域商务',
    action: '提交需求草案',
  },
  // p2 — feasibility
  {
    id: 'p2-feas-3',
    projectId: 'p2',
    stageId: 'feasibility',
    timestamp: '10 月 15 日',
    sortKey: 20261015,
    actor: '法务',
    action: '可行性评估通过',
    outcome: '评估通过',
  },
  {
    id: 'p2-feas-2',
    projectId: 'p2',
    stageId: 'feasibility',
    timestamp: '10 月 10 日',
    sortKey: 20261010,
    actor: '法务',
    action: '补充合作范围说明',
  },
  {
    id: 'p2-feas-1',
    projectId: 'p2',
    stageId: 'feasibility',
    timestamp: '10 月 6 日',
    sortKey: 20261006,
    actor: '中央商务',
    action: '发起可行性评估',
  },
  // p2 — terminal
  {
    id: 'p2-term-4',
    projectId: 'p2',
    stageId: 'terminal',
    timestamp: '11 月 3 日',
    sortKey: 20261103,
    actor: '系统',
    action: '终端验证阶段已归档',
    outcome: '已归档',
  },
  {
    id: 'p2-term-3',
    projectId: 'p2',
    stageId: 'terminal',
    timestamp: '11 月 1 日',
    sortKey: 20261101,
    actor: '区域商务',
    action: '完整性检查完成',
  },
  {
    id: 'p2-term-2',
    projectId: 'p2',
    stageId: 'terminal',
    timestamp: '10 月 28 日',
    sortKey: 20261028,
    actor: '区域商务',
    action: '医院反馈收口',
    relatedRecord: '反馈汇总表',
  },
  {
    id: 'p2-term-1',
    projectId: 'p2',
    stageId: 'terminal',
    timestamp: '10 月 20 日',
    sortKey: 20261020,
    actor: '中央商务',
    action: '发送终端验证邮件',
  },
  // p2 — policy (in progress)
  {
    id: 'p2-pol-2',
    projectId: 'p2',
    stageId: 'policy',
    timestamp: '今天 08:55',
    sortKey: 202611110855,
    actor: '赵晨',
    action: '提交华北区域指标草案',
    outcome: '进行中',
  },
  {
    id: 'p2-pol-1',
    projectId: 'p2',
    stageId: 'policy',
    timestamp: '11 月 5 日',
    sortKey: 20261105,
    actor: '中央商务',
    action: '启动政策及指标测算',
  },
  // p2 — contract (preparatory only — no send / return / stamp / archive events)
  {
    id: 'p2-con-2',
    projectId: 'p2',
    stageId: 'contract',
    timestamp: '11 月 7 日',
    sortKey: 20261107,
    actor: '王笑笑',
    action: '上传协议草稿 v2',
    relatedRecord: '协议草稿 v2',
    outcome: '评审中',
    category: '模板接收',
  },
  {
    id: 'p2-con-1',
    projectId: 'p2',
    stageId: 'contract',
    timestamp: '11 月 2 日',
    sortKey: 20261102,
    actor: '王笑笑',
    action: '上传协议草稿 v1',
    relatedRecord: '协议草稿 v1',
    outcome: '草稿',
    category: '模板接收',
  },
]

function mapSubsteps(labels: readonly string[], currentIndex: number, allDone: boolean): StageSubstep[] {
  return labels.map((label, i) => ({
    id: `${i}`,
    label,
    state: allDone ? 'completed' : i < currentIndex ? 'completed' : i === currentIndex ? 'current' : 'future',
  }))
}

/** Sub-stage progress for stages that have defined steps. Null = hide section. */
export function getStageSubsteps(
  _projectId: string,
  stageId: StageId,
  stage: ProjectStage,
): StageSubstep[] | null {
  if (stageId === 'terminal') {
    if (stage.status === '已完成') {
      return mapSubsteps(TERMINAL_SUBSTEP_LABELS, TERMINAL_SUBSTEP_LABELS.length, true)
    }
    if (stage.status === '未开始') return null
    // In progress / waiting — treat feedback collection as active mid-flow
    const done = Number(stage.metrics?.feedbackDone ?? 0)
    const total = Number(stage.metrics?.feedbackTotal ?? 0)
    const idx =
      total > 0 && done >= total
        ? 4
        : total > 0 && done > 0
          ? 3
          : stage.status === '进行中'
            ? 2
            : 3
    return mapSubsteps(TERMINAL_SUBSTEP_LABELS, idx, false)
  }

  if (stageId === 'policy') {
    if (stage.status === '已完成') {
      return mapSubsteps(POLICY_SUBSTEP_LABELS, POLICY_SUBSTEP_LABELS.length, true)
    }
    if (stage.status === '未开始') return null
    // Align with “指标拆分” progress label when present
    const idx = stage.progressLabel?.includes('指标') ? 1 : 1
    return mapSubsteps(POLICY_SUBSTEP_LABELS, idx, false)
  }

  return null
}

/** Calendar order for display timestamps such as “9 月 18 日” or “11 月 18 日 17:42”. */
export function compareActivitiesByTime(
  a: { id?: string; timestamp: string; sortKey: number },
  b: { id?: string; timestamp: string; sortKey: number },
): number {
  const diff = activityTimeValue(a) - activityTimeValue(b)
  if (diff !== 0) return diff
  if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey
  return sequenceOf(a) - sequenceOf(b)
}

function sequenceOf(activity: { id?: string; sortKey: number }): number {
  const match = activity.id?.match(/-(\d+)$/)
  return match ? Number(match[1]) : activity.sortKey
}

function activityTimeValue(activity: { timestamp: string; sortKey: number }): number {
  const match = activity.timestamp.match(/(\d+)\s*月\s*(\d+)\s*日(?:\s*(\d{1,2}):(\d{2}))?/)
  if (!match) return activity.sortKey
  const month = Number(match[1])
  const day = Number(match[2])
  const hour = match[3] ? Number(match[3]) : 0
  const minute = match[4] ? Number(match[4]) : 0
  return month * 1_000_000 + day * 10_000 + hour * 100 + minute
}

/** Newest-first activities for a project stage. Empty for not-started with no prep work. */
export function getStageActivities(
  projectId: string,
  stageId: StageId,
  status?: StageStatus,
): StageActivity[] {
  const specific = ACTIVITIES.filter((a) => a.projectId === projectId && a.stageId === stageId)
  if (specific.length > 0) {
    return [...specific].sort((a, b) => b.sortKey - a.sortKey)
  }
  // Completed stages without project-specific rows: one demo completion event from existing metadata.
  if (status === '已完成') {
    const demo = getStageCompletionDemo(projectId, stageId)
    return [
      {
        id: `${projectId}-${stageId}-complete`,
        projectId,
        stageId,
        timestamp: demo.completedAt,
        sortKey: 1,
        actor: demo.completedBy,
        action: demo.outcome,
        outcome: '已完成',
      },
    ]
  }
  return []
}

/** Completion summary helpers reused from existing demo completion metadata. */
export function getStageOutcomeSummary(projectId: string, stageId: StageId, stage: ProjectStage) {
  if (stage.status !== '已完成') return null
  const demo = getStageCompletionDemo(projectId, stageId)
  return {
    outcome: demo.outcome,
    completedAt: demo.completedAt,
    completedBy: demo.completedBy,
  }
}
