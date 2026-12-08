import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { filterProjects, PROJECTS } from '@/data/projects'
import { MY_FOCUS_TODAY, MY_FOCUS_UPCOMING } from '@/data/workItems'
import type {
  HomepageConceptId,
  InspectorSelection,
  PortfolioViewId,
  Project,
  ProjectHealth,
  StageId,
} from '@/data/types'

interface PortfolioContextValue {
  projects: Project[]
  filteredProjects: Project[]
  query: string
  setQuery: (v: string) => void
  region: string
  setRegion: (v: string) => void
  health: ProjectHealth | '全部'
  setHealth: (v: ProjectHealth | '全部') => void
  view: PortfolioViewId
  setView: (v: PortfolioViewId) => void
  homepageConcept: HomepageConceptId
  setHomepageConcept: (v: HomepageConceptId) => void
  /** Concept 04 only: home overview vs All Projects workspace. */
  commandZone: 'home' | 'portfolio'
  setCommandZone: (v: 'home' | 'portfolio') => void
  focusTerritory: StageId | null
  setFocusTerritory: (v: StageId | null) => void
  selectedWorkItemId: string | null
  setSelectedWorkItemId: (v: string | null) => void
  selectWorkItem: (workItemId: string) => void
  selection: InspectorSelection | null
  inspectorOpen: boolean
  setInspectorOpen: (open: boolean) => void
  selectProject: (projectId: string) => void
  selectStage: (projectId: string, stageId: StageId) => void
  /** Highlight project/stage without opening Inspector — used by Concept 04 linking. */
  highlightProject: (projectId: string, stageId?: StageId) => void
  clearSelection: () => void
  listSort: { key: ListSortKey; dir: 'asc' | 'desc' }
  toggleSort: (key: ListSortKey) => void
}

export type ListSortKey =
  | 'name'
  | 'region'
  | 'stage'
  | 'progress'
  | 'pendingWith'
  | 'health'
  | 'nextStep'
  | 'deadline'
  | 'updatedAt'

const PortfolioContext = createContext<PortfolioContextValue | null>(null)

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('全部')
  const [health, setHealth] = useState<ProjectHealth | '全部'>('全部')
  const [view, setView] = useState<PortfolioViewId>('lifecycle')
  const [homepageConcept, setHomepageConcept] = useState<HomepageConceptId>('lifecycle')
  const [commandZone, setCommandZone] = useState<'home' | 'portfolio'>('home')
  const [focusTerritory, setFocusTerritory] = useState<StageId | null>(null)
  const [selectedWorkItemId, setSelectedWorkItemId] = useState<string | null>(null)
  const [selection, setSelection] = useState<InspectorSelection | null>(null)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [listSort, setListSort] = useState<{ key: ListSortKey; dir: 'asc' | 'desc' }>({
    key: 'deadline',
    dir: 'asc',
  })

  const filteredProjects = useMemo(
    () => filterProjects(PROJECTS, { query, region, health }),
    [query, region, health],
  )

  const selectProject = useCallback((projectId: string) => {
    setSelectedWorkItemId(null)
    setSelection({ projectId })
    setInspectorOpen(true)
  }, [])

  const selectStage = useCallback((projectId: string, stageId: StageId) => {
    setSelectedWorkItemId(null)
    setSelection({ projectId, stageId })
    setInspectorOpen(true)
  }, [])

  const highlightProject = useCallback((projectId: string, stageId?: StageId) => {
    setSelectedWorkItemId(null)
    setSelection(stageId ? { projectId, stageId } : { projectId })
    setInspectorOpen(false)
  }, [])

  const clearSelection = useCallback(() => {
    setSelection(null)
    setSelectedWorkItemId(null)
    setInspectorOpen(false)
  }, [])

  const selectWorkItem = useCallback((workItemId: string) => {
    const item = [...MY_FOCUS_TODAY, ...MY_FOCUS_UPCOMING].find((w) => w.id === workItemId)
    setSelectedWorkItemId(workItemId)
    if (item) {
      setSelection({ projectId: item.projectId, stageId: item.stageId })
      setInspectorOpen(true)
    }
  }, [])

  const toggleSort = useCallback((key: ListSortKey) => {
    setListSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    )
  }, [])

  const value = useMemo(
    () => ({
      projects: PROJECTS,
      filteredProjects,
      query,
      setQuery,
      region,
      setRegion,
      health,
      setHealth,
      view,
      setView,
      homepageConcept,
      setHomepageConcept,
      commandZone,
      setCommandZone,
      focusTerritory,
      setFocusTerritory,
      selectedWorkItemId,
      setSelectedWorkItemId,
      selectWorkItem,
      selection,
      inspectorOpen,
      setInspectorOpen,
      selectProject,
      selectStage,
      highlightProject,
      clearSelection,
      listSort,
      toggleSort,
    }),
    [
      filteredProjects,
      query,
      region,
      health,
      view,
      homepageConcept,
      commandZone,
      focusTerritory,
      selectedWorkItemId,
      selectWorkItem,
      selection,
      inspectorOpen,
      selectProject,
      selectStage,
      highlightProject,
      clearSelection,
      listSort,
      toggleSort,
    ],
  )

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext)
  if (!ctx) throw new Error('usePortfolio must be used within PortfolioProvider')
  return ctx
}
