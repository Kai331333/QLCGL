import { STAGES } from '@/data/stages'
import type { Project, ProjectStage, StageId } from '@/data/types'

export type RailTone = 'done' | 'current' | 'todo' | 'blocked' | 'skipped' | 'returned'

/** Shared lifecycle rail colors (home + project page) — DM navy / magenta. */
export const RAIL_GREEN = '#002D54'
export const RAIL_DONE = '#002D54'
export const RAIL_CURRENT = '#E20044'
export const RAIL_ORANGE = '#EA580C'
export const RAIL_RED = '#DC2626'
export const RAIL_MUTED = '#D7DCE2'

/** Connector between STAGES[index-1] → STAGES[index] is a return edge. */
export function isReturnConnector(project: Project, index: number): boolean {
  if (index <= 0) return false
  const prevMeta = STAGES[index - 1]
  const currMeta = STAGES[index]
  if (!prevMeta || !currMeta) return false
  const prev = project.stages.find((s) => s.id === prevMeta.id)
  const curr = project.stages.find((s) => s.id === currMeta.id)
  if (!prev || !curr || prev.skipped || curr.skipped) return false
  // Later stage was returned-from; earlier is current destination (or also 已退回).
  return (
    curr.status === '已退回' &&
    (project.currentStageId === prevMeta.id || prev.status === '已退回')
  )
}

/** Destination node of a cross-stage return — show ! here. */
export function isReturnDestination(project: Project, stageId: StageId): boolean {
  if (project.currentStageId !== stageId) return false
  const idx = STAGES.findIndex((s) => s.id === stageId)
  if (idx < 0) return false
  for (let i = idx + 1; i < STAGES.length; i += 1) {
    const st = project.stages.find((s) => s.id === STAGES[i]!.id)
    if (!st || st.skipped) continue
    return st.status === '已退回'
  }
  return false
}

export function nodeTone(
  stage: ProjectStage,
  isCurrent: boolean,
  project: Project,
): RailTone {
  if (stage.skipped) return 'skipped'
  if (isReturnDestination(project, stage.id) || (isCurrent && stage.status === '已退回')) {
    return 'blocked'
  }
  if (stage.status === '已退回') return 'returned'
  // Only the live current node uses "current" (hollow). Past nodes need 已完成 for solid green.
  if (isCurrent) return 'current'
  if (stage.status === '已完成') return 'done'
  return 'todo'
}

function stageCompleted(stage: ProjectStage | undefined): boolean {
  return Boolean(stage && !stage.skipped && stage.status === '已完成')
}

export function connectorClass(
  project: Project,
  index: number,
  _currentIdx: number,
  palette: 'navy' | 'signal' = 'navy',
): string {
  if (index <= 0) return ''
  const prev = project.stages.find((s) => s.id === STAGES[index - 1]?.id)
  const curr = project.stages.find((s) => s.id === STAGES[index]?.id)
  const done = palette === 'signal' ? 'bg-[#A8C96A]' : 'bg-[#002D54]'
  const muted = palette === 'signal' ? 'bg-[#D1D1D1]' : 'bg-[#D7DCE2]'
  // Skipped node: no connector on either side.
  if (prev?.skipped || curr?.skipped) {
    return 'bg-transparent'
  }
  if (isReturnConnector(project, index)) {
    return 'bg-[#DC2626]'
  }
  // Completed stretch stays soft green on 项目动态, navy elsewhere.
  if (stageCompleted(prev)) {
    return done
  }
  return muted
}

/** Left/right segment next to a node on the project-page rail. */
export function workspaceSegmentClass(
  project: Project,
  index: number,
  side: 'left' | 'right',
  _currentIdx: number,
  palette: 'navy' | 'signal' = 'navy',
): string {
  const done = palette === 'signal' ? 'bg-[#A8C96A]' : 'bg-[#002D54]'
  const muted = palette === 'signal' ? 'bg-[#D1D1D1]' : 'bg-[#D7DCE2]'
  const st = project.stages.find((s) => s.id === STAGES[index]?.id)
  if (st?.skipped) return 'bg-transparent'

  if (side === 'left') {
    if (index === 0) return 'bg-transparent'
    const prev = project.stages.find((s) => s.id === STAGES[index - 1]?.id)
    if (prev?.skipped) return 'bg-transparent'
    if (isReturnConnector(project, index)) return 'bg-[#DC2626]'
    if (stageCompleted(prev)) return done
    return muted
  }

  // right
  if (index === STAGES.length - 1) return 'bg-transparent'
  const next = project.stages.find((s) => s.id === STAGES[index + 1]?.id)
  if (next?.skipped) return 'bg-transparent'
  if (isReturnConnector(project, index + 1)) return 'bg-[#DC2626]'
  if (stageCompleted(st)) return done
  return muted
}
