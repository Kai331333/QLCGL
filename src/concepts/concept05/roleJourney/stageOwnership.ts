import type { Project, ProjectStage, StageId } from '@/data/types'
import { getConcept05Role } from './roleStore'
import type { Concept05Role } from './roles'

/**
 * Role-based stage ownership for Concept 05.
 * Steven Li (demand_owner) owns/reviews demand + feasibility.
 * Agreement owner owns contract.
 * Prefer project-specific stage.owner when present.
 */

export function ownedStageIdsForRole(role: Concept05Role = getConcept05Role()): StageId[] {
  return role.ownedStageIds?.length
    ? role.ownedStageIds
    : [role.primaryStageId]
}

/** Whether this stage is one of the current persona's responsibilities. */
export function isMyOwnedStage(
  stageId: StageId,
  project?: Project | null,
): boolean {
  const role = getConcept05Role()
  const owned = ownedStageIdsForRole(role)
  if (!owned.includes(stageId)) return false
  if (!project) return true
  const stage = project.stages.find((s) => s.id === stageId)
  if (!stage) return owned.includes(stageId)
  // Prefer assignment when present; still treat declared owned stages as mine
  // when owner is empty or matches 中央商务 / actor.
  if (!stage.owner) return true
  return (
    stage.owner === role.actorName ||
    stage.pendingWith === role.actorName ||
    stage.owner === '中央商务' ||
    stage.pendingWith === '中央商务'
  )
}

/** Short header label — mine stages keep full short name (not forced 协议签署). */
export function stageHeaderLabelForRole(short: string, mine: boolean): string {
  if (mine) {
    if (short === '返利支付') return '支付'
    return short
  }
  if (short === '返利支付') return '支付'
  if (short === '协议签署') return '协议'
  return short
}

/**
 * Who the stage is pending with — prefer named owner over org label「中央商务」.
 * Unsubmitted demand / feasibility owned by Steven Li should show Steven Li.
 */
export function resolveStagePendingWith(
  stage: ProjectStage,
  project?: Project | null,
): string {
  return (
    stage.owner ||
    stage.pendingWith ||
    project?.pendingWith ||
    project?.owner ||
    '—'
  )
}
