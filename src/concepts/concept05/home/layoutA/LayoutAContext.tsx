import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { useNavigate } from 'react-router-dom'
import type { WorkItem } from '@/data/workItems'
import type { StageId } from '@/data/types'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import type { MilestoneRelation } from '@/concepts/concept05/milestoneRelation'
import type { MilestoneMark } from '../shared'

export type LayoutADrawerMode = 'project' | 'stage' | 'task' | 'milestone' | null

interface LayoutAContextValue {
  drawerOpen: boolean
  mode: LayoutADrawerMode
  selectedProjectId: string | null
  selectedStageId: StageId | null
  selectedTaskId: string | null
  selectedMilestoneId: string | null
  openTask: (item: WorkItem) => void
  openProject: (projectId: string) => void
  openStage: (projectId: string, stageId: StageId) => void
  openMilestone: (m: MilestoneMark) => void
  closeDrawer: () => void
  clearProjectFilter: () => void
  projectFilterId: string | null
  setProjectFilter: (projectId: string | null) => void
  returnFocusRef: RefObject<HTMLElement | null>
  setReturnFocus: (el: HTMLElement | null) => void
  /** Transient hover link between milestone cards and Project Dynamics — not selection. */
  hoveredRelation: MilestoneRelation | null
  setHoveredRelation: (rel: MilestoneRelation | null) => void
}

const LayoutAContext = createContext<LayoutAContextValue | null>(null)

/**
 * Layout A interaction state — local drawer; syncs portfolio highlight without
 * opening the global Inspector (keeps Concepts 01–03 / B–D behavior intact).
 */
export function LayoutAProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { highlightProject, clearSelection, setInspectorOpen, setSelectedWorkItemId } = useConcept05()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [mode, setMode] = useState<LayoutADrawerMode>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [selectedStageId, setSelectedStageId] = useState<StageId | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null)
  const [projectFilterId, setProjectFilterId] = useState<string | null>(null)
  const [hoveredRelation, setHoveredRelation] = useState<MilestoneRelation | null>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const setReturnFocus = useCallback((el: HTMLElement | null) => {
    returnFocusRef.current = el
  }, [])

  const syncHighlight = useCallback(
    (projectId: string, stageId?: StageId) => {
      setInspectorOpen(false)
      setSelectedWorkItemId(null)
      highlightProject(projectId, stageId)
    },
    [highlightProject, setInspectorOpen, setSelectedWorkItemId],
  )

  /** Task click → enter the stage workspace (no intermediate blank drawer). */
  const openTask = useCallback(
    (item: WorkItem) => {
      setDrawerOpen(false)
      setMode(null)
      setSelectedTaskId(null)
      setInspectorOpen(false)
      setSelectedWorkItemId(null)
      navigate(`/concept-05/projects/${item.projectId}?stage=${item.stageId}`)
    },
    [navigate, setInspectorOpen, setSelectedWorkItemId],
  )

  /**
   * Open ContextDetailDrawer for a project.
   * Preserved for later / non-lifecycle entry points (compact list, gantt, density).
   * LayoutALifecycleRow navigates to workspace instead of calling this.
   */
  const openProject = useCallback(
    (projectId: string) => {
      setMode('project')
      setSelectedTaskId(null)
      setSelectedMilestoneId(null)
      setSelectedProjectId(projectId)
      setSelectedStageId(null)
      setDrawerOpen(true)
      syncHighlight(projectId)
    },
    [syncHighlight],
  )

  /**
   * Open ContextDetailDrawer focused on a stage.
   * Preserved for later / non-lifecycle entry points.
   * LayoutALifecycleRow navigates with ?stage= instead of calling this.
   */
  const openStage = useCallback(
    (projectId: string, stageId: StageId) => {
      setMode('stage')
      setSelectedTaskId(null)
      setSelectedMilestoneId(null)
      setSelectedProjectId(projectId)
      setSelectedStageId(stageId)
      setDrawerOpen(true)
      syncHighlight(projectId, stageId)
    },
    [syncHighlight],
  )

  const openMilestone = useCallback(
    (m: MilestoneMark) => {
      setMode('milestone')
      setSelectedMilestoneId(m.id)
      setSelectedTaskId(null)
      setSelectedProjectId(m.projectId)
      setSelectedStageId(m.stageId ?? null)
      setDrawerOpen(true)
      syncHighlight(m.projectId, m.stageId)
    },
    [syncHighlight],
  )

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    setMode(null)
    setSelectedTaskId(null)
    setSelectedMilestoneId(null)
    if (!projectFilterId) {
      setSelectedStageId(null)
      setSelectedProjectId(null)
      clearSelection()
    }
    requestAnimationFrame(() => {
      returnFocusRef.current?.focus()
    })
  }, [projectFilterId, clearSelection])

  const clearProjectFilter = useCallback(() => {
    setProjectFilterId(null)
  }, [])

  const setProjectFilter = useCallback((projectId: string | null) => {
    setProjectFilterId(projectId)
  }, [])

  const value = useMemo(
    () => ({
      drawerOpen,
      mode,
      selectedProjectId,
      selectedStageId,
      selectedTaskId,
      selectedMilestoneId,
      openTask,
      openProject,
      openStage,
      openMilestone,
      closeDrawer,
      clearProjectFilter,
      projectFilterId,
      setProjectFilter,
      returnFocusRef,
      setReturnFocus,
      hoveredRelation,
      setHoveredRelation,
    }),
    [
      drawerOpen,
      mode,
      selectedProjectId,
      selectedStageId,
      selectedTaskId,
      selectedMilestoneId,
      openTask,
      openProject,
      openStage,
      openMilestone,
      closeDrawer,
      clearProjectFilter,
      projectFilterId,
      setProjectFilter,
      setReturnFocus,
      hoveredRelation,
    ],
  )

  return <LayoutAContext.Provider value={value}>{children}</LayoutAContext.Provider>
}

export function useLayoutA() {
  const ctx = useContext(LayoutAContext)
  if (!ctx) throw new Error('useLayoutA must be used within LayoutAProvider')
  return ctx
}
