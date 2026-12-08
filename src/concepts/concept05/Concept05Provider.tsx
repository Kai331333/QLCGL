import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { filterProjects } from '@/data/projects'
import type {
  InspectorSelection,
  PortfolioViewId,
  Project,
  StageId,
} from '@/data/types'
import type { ListSortKey } from '@/state/portfolio-context'
import {
  DEFAULT_LIFECYCLE_SORT,
  type LifecycleSortState,
} from './portfolio/sortPortfolioProjects'
import { isSessionCreatedProject, useConcept05Projects } from './roleJourney/projectStore'
import { sharesStevenPortfolio } from './roleJourney/permissions'
import { useConcept05Role } from './roleJourney/roleStore'
import { findConcept05WorkItem } from './roleJourney/workItems'

export type Concept05Zone = 'home' | 'portfolio'

interface Concept05ContextValue {
  projects: Project[]
  filteredProjects: Project[]
  query: string
  setQuery: (v: string) => void
  region: string
  setRegion: (v: string) => void
  view: PortfolioViewId
  setView: (v: PortfolioViewId) => void
  zone: Concept05Zone
  setZone: (v: Concept05Zone) => void
  selectedWorkItemId: string | null
  setSelectedWorkItemId: (v: string | null) => void
  selectWorkItem: (workItemId: string) => void
  selection: InspectorSelection | null
  inspectorOpen: boolean
  setInspectorOpen: (open: boolean) => void
  selectProject: (projectId: string) => void
  selectStage: (projectId: string, stageId: StageId) => void
  highlightProject: (projectId: string, stageId?: StageId) => void
  clearSelection: () => void
  listSort: { key: ListSortKey; dir: 'asc' | 'desc' }
  toggleSort: (key: ListSortKey) => void
  /** Shared Home + All Projects → 项目全景 sort (does not affect other views). */
  lifecycleSort: LifecycleSortState
  setLifecycleSort: (next: LifecycleSortState) => void
}

const Concept05Context = createContext<Concept05ContextValue | null>(null)

/** Isolated Concept 05 UI state — does not share mutable state with Concept 04. */
export function Concept05Provider({ children }: { children: ReactNode }) {
  const allProjects = useConcept05Projects()
  const role = useConcept05Role()
  // Steven / 蘑菇 / 王悦 share session projects; 王悦仅在可行性评估通过后可见.
  const projects = useMemo(() => {
    if (!sharesStevenPortfolio()) return allProjects
    const session = allProjects.filter((p) => isSessionCreatedProject(p.id))
    if (role.id !== 'regional_commerce') return session
    return session.filter((p) => {
      const feasibility = p.stages.find((s) => s.id === 'feasibility')
      // 未通过可行性评估（含进行中 / 退回 / 未开始）商务均不可见.
      return feasibility?.status === '已完成'
    })
  }, [allProjects, role.id])
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('全部')
  const [view, setView] = useState<PortfolioViewId>('lifecycle')
  const [zone, setZone] = useState<Concept05Zone>('home')
  const [selectedWorkItemId, setSelectedWorkItemId] = useState<string | null>(null)
  const [selection, setSelection] = useState<InspectorSelection | null>(null)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [listSort, setListSort] = useState<{ key: ListSortKey; dir: 'asc' | 'desc' }>({
    key: 'updatedAt',
    dir: 'desc',
  })
  const [lifecycleSort, setLifecycleSort] = useState<LifecycleSortState>(DEFAULT_LIFECYCLE_SORT)

  const filteredProjects = useMemo(
    () => filterProjects(projects, { query, region, health: '全部' }),
    [projects, query, region],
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
    const item = findConcept05WorkItem(workItemId)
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
      projects,
      filteredProjects,
      query,
      setQuery,
      region,
      setRegion,
      view,
      setView,
      zone,
      setZone,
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
      lifecycleSort,
      setLifecycleSort,
    }),
    [
      projects,
      filteredProjects,
      query,
      region,
      view,
      zone,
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
      lifecycleSort,
    ],
  )

  return <Concept05Context.Provider value={value}>{children}</Concept05Context.Provider>
}

export function useConcept05() {
  const ctx = useContext(Concept05Context)
  if (!ctx) throw new Error('useConcept05 must be used within Concept05Provider')
  return ctx
}
