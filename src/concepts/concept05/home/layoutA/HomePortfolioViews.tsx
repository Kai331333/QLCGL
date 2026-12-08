import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { STAGES } from '@/data/stages'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import {
  defaultDensityDateRange,
  ProjectDensityMap,
} from '@/concepts/concept05/portfolio/density/ProjectDensityMap'
import {
  actionableStagesForRole,
  sortPortfolioProjects,
} from '@/concepts/concept05/portfolio/sortPortfolioProjects'
import { isProjectEnded } from '@/concepts/concept05/roleJourney/projectStore'
import { ownedStageIdsForRole } from '@/concepts/concept05/roleJourney/stageOwnership'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { cn } from '@/lib/utils'
import { useLayoutA } from './LayoutAContext'
import { LayoutALifecycleRow, LayoutAStageHeader } from './LayoutALifecycleRow'
import { HomeCompactGantt } from './HomeCompactGantt'
import { HomeCompactProjectList } from './HomeCompactProjectList'
import { a04, ownershipColStyle } from './tokens'

export type HomePortfolioViewId = 'lifecycle' | 'density' | 'timeline' | 'list'

function usePrefersReducedMotion() {
  return useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])
}

/** Content-only enter transition — outer container stays fixed. */
function ViewEnterTransition({ id, children }: { id: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = usePrefersReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || reduce) return
    const anim = el.animate(
      [
        { opacity: 0, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 180, easing: 'ease-out', fill: 'both' },
    )
    return () => anim.cancel()
  }, [id, reduce])

  return (
    <div ref={ref} className="flex h-full min-h-0 flex-1 flex-col">
      {children}
    </div>
  )
}

/** Density Map still uses Portfolio selectProject — redirect to Home Drawer. */
function HomeDensitySelectBridge() {
  const { selection, inspectorOpen, setInspectorOpen } = useConcept05()
  const { openProject, openStage } = useLayoutA()

  useEffect(() => {
    if (!inspectorOpen || !selection?.projectId) return
    const projectId = selection.projectId
    const stageId = selection.stageId
    setInspectorOpen(false)
    if (stageId) openStage(projectId, stageId)
    else openProject(projectId)
  }, [inspectorOpen, selection?.projectId, selection?.stageId, setInspectorOpen, openProject, openStage])

  return null
}

function LifecycleHomeView() {
  const role = useConcept05Role()
  const { filteredProjects, lifecycleSort } = useConcept05()
  const projects = useMemo(
    () =>
      sortPortfolioProjects(
        filteredProjects,
        lifecycleSort.field,
        lifecycleSort.direction,
        lifecycleSort.pinStageId,
        {
          actionableStages: actionableStagesForRole(role.id),
          isEnded: isProjectEnded,
        },
      ),
    [
      filteredProjects,
      lifecycleSort.field,
      lifecycleSort.direction,
      lifecycleSort.pinStageId,
      role.id,
    ],
  )
  /** Ambient bands under this persona’s owned stages (Steven → 需求 + 可行). */
  const mineStageIndexes = useMemo(() => {
    const owned = new Set(ownedStageIdsForRole(role))
    return STAGES.map((s, i) => (owned.has(s.id) ? i : -1)).filter((i) => i >= 0)
  }, [role])

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        className="pointer-events-none absolute inset-0 z-0 grid gap-2"
        style={{ gridTemplateColumns: 'minmax(156px, 176px) minmax(0, 1fr)' }}
        aria-hidden
      >
        <div />
        <div className="relative min-w-0">
          {mineStageIndexes.map((index) => {
            const style = ownershipColStyle(index)
            return (
              <div
                key={STAGES[index].id}
                className={cn('absolute inset-y-0', a04.mineCol)}
                style={{ left: style.left, width: style.width }}
              />
            )
          })}
        </div>
      </div>

      <div className="relative z-[1] flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 bg-white">
          <LayoutAStageHeader />
        </div>
        {!projects.length ? (
          <div className={cn('py-8 text-center', a04.meta)}>当前筛选下没有优先项目</div>
        ) : (
          <div
            className={cn(
              'relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto',
              '[scrollbar-width:none] [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-0',
            )}
          >
            {projects.map((project) => (
              <LayoutALifecycleRow key={project.id} project={project} />
            ))}
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-white/80 to-transparent"
              aria-hidden
            />
          </div>
        )}
      </div>
    </div>
  )
}

function CompactDensityView() {
  const dateRange = useMemo(() => defaultDensityDateRange(), [])
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <ProjectDensityMap dateRange={dateRange} yMetric="dwell" compact />
    </div>
  )
}

export function HomePortfolioActiveView({ view }: { view: HomePortfolioViewId }) {
  let body: ReactNode
  switch (view) {
    case 'density':
      body = (
        <>
          <HomeDensitySelectBridge />
          <CompactDensityView />
        </>
      )
      break
    case 'timeline':
      body = <HomeCompactGantt />
      break
    case 'list':
      body = <HomeCompactProjectList />
      break
    default:
      body = <LifecycleHomeView />
  }

  return (
    <ViewEnterTransition id={view} key={view}>
      {body}
    </ViewEnterTransition>
  )
}
