import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { getConcept05Project } from '../roleJourney/projectStore'
import type { WorkItem } from '@/data/workItems'
import type { Project, StageId } from '@/data/types'
import { useConcept05 } from '../Concept05Provider'
import {
  nearestMilestones,
  pickPulseProjects,
  prioritizeWorkItems,
  attentionProjects,
  enteringMyStageSoon,
  type MilestoneMark,
} from './shared'

interface Concept05HomeNavValue {
  pulseProjects: Project[]
  workItems: WorkItem[]
  milestones: MilestoneMark[]
  attention: Project[]
  incoming: Project[]
  summary: { active: number }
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
  openFullLifecycle: () => void
  openFullFocus: () => void
  openTimeline: () => void
}

const Concept05HomeNavContext = createContext<Concept05HomeNavValue | null>(null)

export function Concept05HomeNavProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const {
    filteredProjects,
    selection,
    selectedWorkItemId,
    highlightProject,
    clearSelection,
    selectWorkItem,
    selectStage,
    setInspectorOpen,
  } = useConcept05()

  const focusProjectId = selection?.projectId ?? null
  const focusStageId = selection?.stageId
  const focusProject = focusProjectId ? getConcept05Project(focusProjectId) : undefined

  const value = useMemo<Concept05HomeNavValue>(() => {
    const pulseProjects = pickPulseProjects(filteredProjects, filteredProjects.length)
    const workItems = prioritizeWorkItems(focusProjectId)
    const milestones = nearestMilestones(4)
    const attention = attentionProjects(filteredProjects).slice(0, 4)
    const incoming = enteringMyStageSoon(filteredProjects).slice(0, 4)
    const summary = {
      active: filteredProjects.filter((p) => p.status === '进行中').length,
    }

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
      selectPulseProject: (project) => {
        setInspectorOpen(false)
        highlightProject(project.id)
      },
      selectPulseStage: (project, stageId) => {
        setInspectorOpen(false)
        highlightProject(project.id, stageId)
      },
      selectMilestone: (m) => {
        setInspectorOpen(false)
        highlightProject(m.projectId, m.stageId)
      },
      selectTask: (item) => selectWorkItem(item.id),
      openTask: (item) => selectWorkItem(item.id),
      clearFocus: () => clearSelection(),
      openFullLifecycle: () => navigate('/concept-05/projects'),
      openFullFocus: () => navigate('/concept-05/projects'),
      openTimeline: () => {
        navigate('/concept-05/projects')
      },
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
    navigate,
  ])

  return <Concept05HomeNavContext.Provider value={value}>{children}</Concept05HomeNavContext.Provider>
}

/** Alias kept so copied Layout A modules can import useCommand04 → remapped to this. */
export function useCommand04() {
  const ctx = useContext(Concept05HomeNavContext)
  if (!ctx) throw new Error('useCommand04 must be used within Concept05HomeNavProvider')
  return ctx
}

export function useConcept05HomeNav() {
  return useCommand04()
}
