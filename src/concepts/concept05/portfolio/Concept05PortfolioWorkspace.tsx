import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import type { PortfolioViewId } from '@/data/types'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ExpandableGanttView } from './views/ExpandableGanttView'
import { PortfolioLifecycleView } from './views/PortfolioLifecycleView'
import { ProjectLandscapeCanvas } from './views/ProjectLandscapeCanvas'
import { ProjectListView } from './views/ProjectListView'
import { StageBoardView } from './views/StageBoardView'
import {
  defaultDensityDateRange,
  ProjectDensityMap,
  type DensityDateRange,
  type DensityYMetric,
} from './density/ProjectDensityMap'
import { DENSITY_Y_METRIC_OPTIONS } from './density/densityMetrics'
import { NotificationBell } from '../notifications/NotificationBell'
import { ExportEntryButton } from '@/concepts/concept05/export'
import { canCreateConcept05Project } from '../roleJourney/permissions'
import { CreateProjectDialog } from '../roleJourney/CreateProjectDialog'
import { cn } from '@/lib/utils'

const PORTFOLIO_VIEWS: Array<{ id: PortfolioViewId; label: string }> = [
  { id: 'lifecycle', label: '项目全景' },
  { id: 'landscape', label: '项目地图' },
  { id: 'density', label: '项目密度' },
  { id: 'timeline', label: '层级时间线' },
  { id: 'stage-board', label: '阶段分布' },
  { id: 'list', label: '项目列表' },
]

type ScrollEdges = { left: boolean; right: boolean; bottom: boolean }
type FadeBox = { top: number; height: number; width: number; left: number }

const EMPTY_EDGES: ScrollEdges = { left: false, right: false, bottom: false }
const EMPTY_BOX: FadeBox = { top: 0, height: 0, width: 0, left: 0 }

function readScrollEdges(el: HTMLElement, axes: { x?: boolean; y?: boolean }): ScrollEdges {
  const eps = 1
  const { scrollLeft, scrollTop, scrollWidth, scrollHeight, clientWidth, clientHeight } = el
  return {
    left: !!axes.x && scrollLeft > eps,
    right: !!axes.x && scrollLeft + clientWidth < scrollWidth - eps,
    bottom: !!axes.y && scrollTop + clientHeight < scrollHeight - eps,
  }
}

/** Tracks overflow edges + scroller box (relative to host) for overlay fades. */
function useNestedScrollEdges(
  hostRef: RefObject<HTMLElement | null>,
  selector: string,
  axes: { x?: boolean; y?: boolean },
  active: boolean,
  contentKey?: string | number,
) {
  const [edges, setEdges] = useState<ScrollEdges>(EMPTY_EDGES)
  const [box, setBox] = useState<FadeBox>(EMPTY_BOX)

  useLayoutEffect(() => {
    if (!active) {
      setEdges(EMPTY_EDGES)
      setBox(EMPTY_BOX)
      return
    }
    const host = hostRef.current
    if (!host) return

    const scroller = host.querySelector<HTMLElement>(selector)
    if (!scroller) {
      setEdges(EMPTY_EDGES)
      setBox(EMPTY_BOX)
      return
    }

    const update = () => {
      setEdges(readScrollEdges(scroller, axes))
      const hostRect = host.getBoundingClientRect()
      const scrollerRect = scroller.getBoundingClientRect()
      setBox({
        top: scrollerRect.top - hostRect.top,
        left: scrollerRect.left - hostRect.left,
        height: scrollerRect.height,
        width: scrollerRect.width,
      })
    }
    update()
    scroller.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(scroller)
    ro.observe(host)
    if (scroller.firstElementChild instanceof HTMLElement) {
      ro.observe(scroller.firstElementChild)
    }
    return () => {
      scroller.removeEventListener('scroll', update)
      ro.disconnect()
    }
  }, [hostRef, selector, axes.x, axes.y, active, contentKey])

  return { edges, box }
}

function ScrollEdgeFades({
  edges,
  box,
  fadeColor,
  showBottom,
}: {
  edges: ScrollEdges
  box: FadeBox
  fadeColor: string
  showBottom?: boolean
}) {
  if (box.height <= 0 || box.width <= 0) return null

  return (
    <>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute z-[3] w-6 transition-opacity duration-150',
          edges.left ? 'opacity-100' : 'opacity-0',
        )}
        style={{
          top: box.top,
          left: box.left,
          height: box.height,
          background: `linear-gradient(to right, ${fadeColor}, transparent)`,
        }}
      />
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute z-[3] w-6 transition-opacity duration-150',
          edges.right ? 'opacity-100' : 'opacity-0',
        )}
        style={{
          top: box.top,
          left: box.left + box.width - 24,
          height: box.height,
          background: `linear-gradient(to left, ${fadeColor}, transparent)`,
        }}
      />
      {showBottom ? (
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute z-[3] h-4 transition-opacity duration-150',
            edges.bottom ? 'opacity-100' : 'opacity-0',
          )}
          style={{
            top: box.top + box.height - 16,
            left: box.left,
            width: box.width,
            background: `linear-gradient(to top, ${fadeColor}, transparent)`,
          }}
        />
      ) : null}
    </>
  )
}

function ChartScrollHost({
  children,
  active,
  contentKey,
}: {
  children: ReactNode
  active: boolean
  contentKey: string | number
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const { edges, box } = useNestedScrollEdges(
    hostRef,
    '.c04-portfolio-chart-host > .h-full.overflow-auto',
    { x: true, y: true },
    active,
    contentKey,
  )

  return (
    <div ref={hostRef} className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {children}
      {active ? (
        <ScrollEdgeFades edges={edges} box={box} fadeColor="#ffffff" showBottom />
      ) : null}
    </div>
  )
}

/**
 * Concept 04 only — All Projects workspace.
 * Reuses portfolio view components as read-only render targets.
 * Does not modify Concept 01 shell / ViewToolbar / PortfolioHeader.
 */
export function Concept05PortfolioWorkspace({
  view,
  onViewChange,
  onBackHome,
}: {
  view: PortfolioViewId
  onViewChange: (id: PortfolioViewId) => void
  onBackHome: () => void
}) {
  const { query, setQuery, region, setRegion, filteredProjects } = useConcept05()
  const [createOpen, setCreateOpen] = useState(false)
  const canCreate = canCreateConcept05Project()
  const [densityDateRange, setDensityDateRange] = useState<DensityDateRange>(() =>
    defaultDensityDateRange(),
  )
  const [densityYMetric, setDensityYMetric] = useState<DensityYMetric>('dwell')
  const isLifecycle = view === 'lifecycle'
  const isDensity = view === 'density'
  const scrollContentKey = `${filteredProjects.length}:${region}:${query}`

  return (
    <div className="c04-portfolio-workspace flex h-full min-h-0 flex-col bg-white">
      <header className="shrink-0 border-b border-[#E3E7EA] px-8">
        <div className="flex h-14 items-center gap-x-4">
          <nav
            aria-label="面包屑"
            className="flex min-w-0 items-center gap-1.5 text-[18px] leading-[26px] tracking-tight"
          >
            <button
              type="button"
              onClick={onBackHome}
              className="shrink-0 text-[18px] leading-[26px] font-normal text-[#71717A] hover:text-[#3F3F46] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
            >
              工作总览
            </button>
            <span className="shrink-0 font-normal text-[#D4D4D8]" aria-hidden>
              /
            </span>
            <h1 className="min-w-0 truncate text-[18px] leading-[26px] font-semibold text-[#303741]">
              项目组合
            </h1>
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="区域筛选"
              className="h-9 min-w-[112px] rounded-lg border-[#E3E7EA] bg-white px-2.5 text-[13px] text-[#303741]"
            >
              <option value="全部">全部区域</option>
              <option value="全国">全国</option>
              <option value="华北">华北</option>
              <option value="华东">华东</option>
              <option value="华南">华南</option>
            </Select>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索项目…"
              className="h-9 w-[168px] rounded-lg border-[#E3E7EA] bg-white text-[13px] text-[#303741] placeholder:text-[#8A95A0]"
              aria-label="项目搜索"
            />
            <ExportEntryButton className="h-9 rounded-lg px-3 text-[13px]" />
            {canCreate ? (
              <Button
                type="button"
                size="lg"
                onClick={() => setCreateOpen(true)}
                className="h-9 shrink-0 rounded-lg bg-[#202020] px-2.5 text-[13px] font-medium text-white hover:bg-[#303030] active:bg-[#111111]"
              >
                发起项目
              </Button>
            ) : null}
            <NotificationBell />
          </div>
        </div>
        <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
      </header>

      <div className="flex shrink-0 items-center gap-3 px-5 pt-3 pb-1.5">
        <Tabs
          value={view}
          onValueChange={(next) => onViewChange(next as PortfolioViewId)}
          className="min-w-0 flex-1 gap-0"
        >
          <TabsList
            variant="line"
            aria-label="项目组合视图"
            className="h-auto w-full justify-start gap-0 rounded-none bg-transparent p-0"
          >
            {PORTFOLIO_VIEWS.map((item) => (
              <TabsTrigger
                key={item.id}
                value={item.id}
                className="flex-none rounded-none px-3 pt-2 pb-3 text-[13px] font-medium"
              >
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {isDensity ? (
          <div className="flex shrink-0 items-center gap-2">
            <label className="flex shrink-0 items-center gap-1.5 text-[11px] text-[#6B7280]">
              <span className="shrink-0">纵轴指标</span>
              <Select
                value={densityYMetric}
                onChange={(e) => setDensityYMetric(e.target.value as DensityYMetric)}
                aria-label="纵轴指标"
                className="h-7 min-w-[132px] rounded border-[#E3E7EA] bg-[#FAFAFA] px-1.5 text-[11px] text-[#303741]"
              >
                {DENSITY_Y_METRIC_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </label>
            <div
              className="flex shrink-0 items-center gap-1 rounded border border-[#E3E7EA] bg-[#FAFAFA] px-1.5 py-0.5"
              aria-label="密度时间范围"
              title="按项目截止日期筛选密度图数据"
            >
              <input
                type="date"
                value={densityDateRange.from}
                max={densityDateRange.to}
                onChange={(e) => {
                  const from = e.target.value
                  if (!from) return
                  setDensityDateRange((prev) => ({
                    from,
                    to: from > prev.to ? from : prev.to,
                  }))
                }}
                className="h-6 w-[118px] rounded border-0 bg-transparent px-0.5 text-[11px] tabular-nums text-[#303741] outline-none focus-visible:ring-1 focus-visible:ring-[#D7DCE2]"
                aria-label="开始日期"
              />
              <span className="shrink-0 text-[11px] text-[#8A95A0]" aria-hidden>
                至
              </span>
              <input
                type="date"
                value={densityDateRange.to}
                min={densityDateRange.from}
                onChange={(e) => {
                  const to = e.target.value
                  if (!to) return
                  setDensityDateRange((prev) => ({
                    from: to < prev.from ? to : prev.from,
                    to,
                  }))
                }}
                className="h-6 w-[118px] rounded border-0 bg-transparent px-0.5 text-[11px] tabular-nums text-[#303741] outline-none focus-visible:ring-1 focus-visible:ring-[#D7DCE2]"
                aria-label="结束日期"
              />
            </div>
          </div>
        ) : null}
      </div>

      <div
        key={view}
        className="ui-page-enter flex min-h-0 flex-1 flex-col overflow-hidden pt-2"
      >
        <ChartScrollHost active={isLifecycle} contentKey={scrollContentKey}>
          <div
            className={cn(
              'flex min-h-0 flex-1 flex-col overflow-hidden',
              isLifecycle && 'c04-portfolio-chart-host',
            )}
          >
            {view === 'lifecycle' ? <PortfolioLifecycleView fitContainer /> : null}
            {view === 'landscape' ? <ProjectLandscapeCanvas /> : null}
            {view === 'density' ? (
              <ProjectDensityMap dateRange={densityDateRange} yMetric={densityYMetric} />
            ) : null}
            {view === 'timeline' ? <ExpandableGanttView /> : null}
            {view === 'stage-board' ? <StageBoardView /> : null}
            {view === 'list' ? <ProjectListView /> : null}
          </div>
        </ChartScrollHost>
      </div>
    </div>
  )
}
