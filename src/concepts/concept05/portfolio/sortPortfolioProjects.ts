import { STAGES } from '@/data/stages'
import type { Project, StageId } from '@/data/types'
import type { Concept05RoleId } from '@/concepts/concept05/roleJourney/roles'

/** Home / 项目全景 — only these three sort keys. */
export type LifecycleSortField = 'name' | 'dwell' | 'stage'
export type LifecycleSortDirection = 'asc' | 'desc'

export type LifecycleSortState = {
  field: LifecycleSortField
  direction: LifecycleSortDirection
  /**
   * When set (via stage column header sort), projects currently at this stage
   * float to the top (asc) or bottom (desc); secondary order still uses field + direction.
   */
  pinStageId?: StageId | null
}

export const DEFAULT_LIFECYCLE_SORT: LifecycleSortState = {
  field: 'stage',
  direction: 'asc',
  pinStageId: null,
}

const STAGE_RANK = Object.fromEntries(STAGES.map((s, i) => [s.id, i])) as Record<
  string,
  number
>

/** Stages the persona can / should act on (for 项目动态 pin order). */
export function actionableStagesForRole(roleId: Concept05RoleId): StageId[] {
  if (roleId === 'regional_commerce') return ['terminal', 'contract']
  if (roleId === 'readonly_admin') return ['contract']
  if (roleId === 'demand_owner') {
    return ['demand', 'feasibility', 'terminal', 'policy', 'approval', 'contract', 'payment']
  }
  if (roleId === 'agreement_owner') return ['contract']
  return []
}

/**
 * 0 = 需当前角色处理（置顶）
 * 1 = 角色尚未处理（未到其节点）
 * 2 = 角色已处理过 / 已越过其节点
 */
export function roleProcessBucket(
  project: Project,
  actionableStages: StageId[],
  ended?: boolean,
): 0 | 1 | 2 {
  if (ended || project.status === '已完成') return 2
  if (!actionableStages.length) return 1
  if (actionableStages.includes(project.currentStageId)) return 0
  const currentRank = STAGE_RANK[project.currentStageId] ?? 99
  const ownedRanks = actionableStages
    .map((id) => STAGE_RANK[id])
    .filter((rank): rank is number => rank != null)
  if (!ownedRanks.length) return 1
  const minOwned = Math.min(...ownedRanks)
  if (currentRank < minOwned) return 1
  return 2
}

function stageRank(project: Project) {
  return STAGE_RANK[project.currentStageId] ?? 99
}

function dwellDaysOf(project: Project): number {
  const stage = project.stages.find((s) => s.id === project.currentStageId)
  return stage?.dwellDays ?? project.dwellDays ?? 0
}

function comparePrimary(
  a: Project,
  b: Project,
  field: LifecycleSortField,
  direction: LifecycleSortDirection,
): number {
  const dir = direction === 'asc' ? 1 : -1
  switch (field) {
    case 'name': {
      const c = a.name.localeCompare(b.name, 'zh-CN')
      return c * dir
    }
    case 'dwell': {
      const c = dwellDaysOf(a) - dwellDaysOf(b)
      return c * dir
    }
    case 'stage': {
      const c = stageRank(a) - stageRank(b)
      return c * dir
    }
    default:
      return 0
  }
}

/** Coerce older session values (health / progress / deadline) → stage. */
export function resolveLifecycleSortField(field: string): LifecycleSortField {
  if (field === 'name' || field === 'dwell' || field === 'stage') return field
  return 'stage'
}

/** Pure stable sort — does not mutate input. */
export function sortPortfolioProjects(
  projects: Project[],
  sortField: LifecycleSortField,
  sortDirection: LifecycleSortDirection,
  pinStageId?: StageId | null,
  options?: {
    actionableStages?: StageId[]
    isEnded?: (projectId: string) => boolean
  },
): Project[] {
  const field = resolveLifecycleSortField(sortField)
  const actionable = options?.actionableStages
  const indexed = projects.map((project, index) => ({ project, index }))
  indexed.sort((a, b) => {
    if (actionable) {
      const aBucket = roleProcessBucket(
        a.project,
        actionable,
        options?.isEnded?.(a.project.id),
      )
      const bBucket = roleProcessBucket(
        b.project,
        actionable,
        options?.isEnded?.(b.project.id),
      )
      if (aBucket !== bBucket) return aBucket - bBucket
    }
    if (pinStageId) {
      const aPin = a.project.currentStageId === pinStageId ? 0 : 1
      const bPin = b.project.currentStageId === pinStageId ? 0 : 1
      if (aPin !== bPin) {
        // asc: at-stage first; desc: at-stage last (mirrors column sort direction)
        return sortDirection === 'desc' ? bPin - aPin : aPin - bPin
      }
    }
    const primary = comparePrimary(a.project, b.project, field, sortDirection)
    if (primary !== 0) return primary
    const byName = a.project.name.localeCompare(b.project.name, 'zh-CN')
    if (byName !== 0) return byName
    return a.index - b.index
  })
  return indexed.map((x) => x.project)
}

export function directionLabelForField(
  field: LifecycleSortField,
  direction: LifecycleSortDirection,
): string {
  if (field === 'dwell') return direction === 'asc' ? '停留短优先' : '停留长优先'
  if (field === 'stage') return direction === 'asc' ? '靠前阶段优先' : '靠后阶段优先'
  return direction === 'asc' ? '名称 A→Z' : '名称 Z→A'
}

export const LIFECYCLE_SORT_FIELDS: Array<{ id: LifecycleSortField; label: string }> = [
  { id: 'name', label: '项目名称' },
  { id: 'dwell', label: '停留时长' },
  { id: 'stage', label: '当前阶段' },
]

