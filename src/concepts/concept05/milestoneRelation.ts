import type { Milestone, Project, StageId } from '@/data/types'
import {
  MY_FOCUS_APPROACHING,
  MY_FOCUS_MINE,
  MY_FOCUS_WAITING,
} from '@/data/workItems'

/** Shared milestone ↔ lifecycle relation for cross-highlighting (not display-string matching). */
export type MilestoneRelation = {
  projectId: string
  stageId?: StageId
  taskId?: string
  milestoneId: string
}

const MY_PROJECT_STAGE = new Set(
  [...MY_FOCUS_MINE, ...MY_FOCUS_WAITING, ...MY_FOCUS_APPROACHING].map(
    (w) => `${w.projectId}:${w.stageId}`,
  ),
)

/**
 * My-relevant only when the agreement-signing actor is responsible,
 * assigned, entering 协议签署, or explicitly required — not every update.
 */
export function isMyRelevantMilestone(project: Project, milestone: Milestone): boolean {
  if (milestone.stageId === 'contract' || milestone.kind === 'contract') return true
  if (milestone.stageId && MY_PROJECT_STAGE.has(`${project.id}:${milestone.stageId}`)) {
    return true
  }
  if (
    project.currentStageId === 'contract' &&
    project.pendingWith === '中央商务' &&
    milestone.stageId === 'contract'
  ) {
    return true
  }
  return false
}

export function relationsMatch(
  a: Pick<MilestoneRelation, 'projectId' | 'stageId'> | null | undefined,
  b: Pick<MilestoneRelation, 'projectId' | 'stageId'> | null | undefined,
): boolean {
  if (!a || !b) return false
  if (a.projectId !== b.projectId) return false
  if (a.stageId && b.stageId) return a.stageId === b.stageId
  return true
}
