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
import type { WorkItem } from '@/data/workItems'
import type { StageId } from '@/data/types'
import { usePortfolio } from '@/state/portfolio-context'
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
}

const LayoutAContext = createContext<LayoutAContextValue | null>(null)

/**
 * Layout A interaction state — local drawer; syncs portfolio highlight without
 * opening the global Inspector (keeps Concepts 01–03 / B–D behavior intact).
 */
export function LayoutAProvider({ children }: { children: ReactNode }) {
  const { highlightProject, clearSelection, setInspectorOpen, setSelectedWorkItemId } = usePortfolio()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [mode, setMode] = useState<LayoutADrawerMode>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [selectedStageId, setSelectedStageId] = useState<StageId | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null)
  const [projectFilterId, setProjectFilterId] = useState<string | null>(null)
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

  const openTask = useCallback(
    (item: WorkItem) => {
      setMode('task')
      setSelectedTaskId(item.id)
      setSelectedProjectId(item.projectId)
      setSelectedStageId(item.stageId)
      setSelectedMilestoneId(null)
      setDrawerOpen(true)
      syncHighlight(item.projectId, item.stageId)
    },
    [syncHighlight],
  )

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
    // Keep project highlight only if user had explicit filter; otherwise clear stage emphasis
    if (!projectFilterId) {
      setSelectedStageId(null)
      // soft clear — leave project row unselected after close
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
    ],
  )

  return <LayoutAContext.Provider value={value}>{children}</LayoutAContext.Provider>
}

export function useLayoutA() {
  const ctx = useContext(LayoutAContext)
  if (!ctx) throw new Error('useLayoutA must be used within LayoutAProvider')
  return ctx
}
