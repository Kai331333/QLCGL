import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { getProject } from '@/data/projects'
import type { WorkItem } from '@/data/workItems'
import type { Project, StageId } from '@/data/types'
import { usePortfolio } from '@/state/portfolio-context'
import {
  nearestMilestones,
  pickPulseProjects,
  portfolioHealthSummary,
  prioritizeWorkItems,
  attentionProjects,
  enteringMyStageSoon,
  type MilestoneMark,
} from './shared'

interface Command04ContextValue {
  pulseProjects: Project[]
  workItems: WorkItem[]
  milestones: MilestoneMark[]
  attention: Project[]
  incoming: Project[]
  summary: ReturnType<typeof portfolioHealthSummary>
  focusProjectId: string | null
  focusStageId?: StageId
  focusProject?: Project
  selectedWorkItemId: string | null
  selectPulseProject: (project: Project) => void
  selectPulseStage: (project: Project, stageId: StageId) => void
  selectMilestone: (m: MilestoneMark) => void
  selectTask: (item: WorkItem) => void
  openTask: (item: WorkItem) => void
  clearFocus: () => void
  /** Open Concept 04 All Projects workspace (not Concept 01). */
  openFullLifecycle: () => void
  openFullFocus: () => void
  /** Open All Projects → 层级时间线 inside Concept 04. */
  openTimeline: () => void
}

const Command04Context = createContext<Command04ContextValue | null>(null)

export function Command04Provider({
  children,
  onOpenAllProjects,
  onOpenTimeline,
  onOpenFullFocus,
}: {
  children: ReactNode
  onOpenAllProjects: () => void
  onOpenTimeline: () => void
  onOpenFullFocus: () => void
}) {
  const {
    filteredProjects,
    selection,
    selectedWorkItemId,
    highlightProject,
    clearSelection,
    selectWorkItem,
    selectStage,
    setInspectorOpen,
  } = usePortfolio()

  const focusProjectId = selection?.projectId ?? null
  const focusStageId = selection?.stageId
  const focusProject = focusProjectId ? getProject(focusProjectId) : undefined

  const value = useMemo<Command04ContextValue>(() => {
    const pulseProjects = pickPulseProjects(filteredProjects, 4)
    const workItems = prioritizeWorkItems(focusProjectId)
    const milestones = nearestMilestones(4)
    const attention = attentionProjects(filteredProjects).slice(0, 4)
    const incoming = enteringMyStageSoon(filteredProjects).slice(0, 4)
    const summary = portfolioHealthSummary(filteredProjects)

    return {
      pulseProjects,
      workItems,
      milestones,
      attention,
      incoming,
      summary,
      focusProjectId,
      focusStageId,
      focusProject,
      selectedWorkItemId,
      selectPulseProject: (project) => highlightProject(project.id, project.currentStageId),
      selectPulseStage: (project, stageId) => highlightProject(project.id, stageId),
      selectMilestone: (m) => {
        highlightProject(m.projectId, m.stageId)
        const related = workItems.find((w) => w.projectId === m.projectId)
        if (related) {
          selectWorkItem(related.id)
          setInspectorOpen(false)
        }
      },
      selectTask: (item) => {
        selectWorkItem(item.id)
        setInspectorOpen(false)
      },
      openTask: (item) => selectStage(item.projectId, item.stageId),
      clearFocus: () => clearSelection(),
      openFullLifecycle: onOpenAllProjects,
      openFullFocus: onOpenFullFocus,
      openTimeline: onOpenTimeline,
    }
  }, [
    filteredProjects,
    focusProjectId,
    focusStageId,
    focusProject,
    selectedWorkItemId,
    highlightProject,
    clearSelection,
    selectWorkItem,
    selectStage,
    setInspectorOpen,
    onOpenAllProjects,
    onOpenTimeline,
    onOpenFullFocus,
  ])

  return <Command04Context.Provider value={value}>{children}</Command04Context.Provider>
}

export function useCommand04() {
  const ctx = useContext(Command04Context)
  if (!ctx) throw new Error('useCommand04 must be used within Command04Provider')
  return ctx
}
