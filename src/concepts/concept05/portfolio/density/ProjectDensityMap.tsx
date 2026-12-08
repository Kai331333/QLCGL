import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { STAGES } from '@/data/stages'
import type { Project, StageId } from '@/data/types'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { isMyOwnedStage } from '@/concepts/concept05/roleJourney/stageOwnership'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { cn } from '@/lib/utils'
import {
  layoutStageDensity,
  plotBand,
  type DensityDot,
  type DensityStatus,
} from './densityLayout'
import {
  axisScaleForMetric,
  expectedDurationForStage,
  formatDeadlineLabel,
  formatDays,
  metricValueToY,
  projectHasMetricData,
  readDaysRemaining,
  readElapsedDays,
  readPlannedDurationDays,
  type DensityAxisScale,
  type DensityYMetric,
} from './densityMetrics'

export type DensityDateRange = { from: string; to: string }
export type { DensityYMetric }

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Default density window: Jan 1 → Dec 31 of the current year.
 * Shared mock deadlines sit later in the year; year-end keeps them in the default set.
 */
export function defaultDensityDateRange(now = new Date()): DensityDateRange {
  const y = now.getFullYear()
  return {
    from: `${y}-01-01`,
    to: `${y}-12-31`,
  }
}

function projectInDateRange(project: Project, range: DensityDateRange) {
  const d = project.deadline
  // New / in-flight projects often have no deadline yet — still plot them.
  // Only apply the window when a real ISO deadline exists.
  if (!ISO_DATE.test(d)) return true
  return d >= range.from && d <= range.to
}

/** Shared Portfolio projects only — no density-demo synthetic pool. */
function projectsInDateRange(projects: Project[], range: DensityDateRange): Project[] {
  return [...projects]
    .filter((p) => projectInDateRange(p, range))
    .sort((a, b) => a.id.localeCompare(b.id))
}

function DotShape({
  status,
  highlighted,
  selected,
}: {
  status: DensityStatus
  highlighted: boolean
  selected: boolean
}) {
  const base =
    'pointer-events-none block transition-[transform,box-shadow] duration-100'
  if (status === 'blocked') {
    return (
      <span
        className={cn(
          base,
          'size-[6px] rotate-45 border border-[#303741] bg-white',
          highlighted && 'scale-125',
          selected && 'ring-2 ring-[#303741] ring-offset-1',
        )}
      />
    )
  }
  if (status === 'risk') {
    return (
      <span
        className={cn(
          base,
          'size-[6px] rounded-[1px] bg-[#303741]',
          highlighted && 'scale-125',
          selected && 'ring-2 ring-[#303741] ring-offset-1',
        )}
      />
    )
  }
  if (status === 'attention') {
    return (
      <span
        className={cn(
          base,
          'size-[6px] rounded-full border border-[#71717A] bg-[#A1A1AA]',
          highlighted && 'scale-125',
          selected && 'ring-2 ring-[#303741] ring-offset-1',
        )}
      />
    )
  }
  return (
    <span
      className={cn(
        base,
        'size-[6px] rounded-full bg-[#52525B]',
        highlighted && 'scale-125',
        selected && 'ring-2 ring-[#303741] ring-offset-1',
      )}
    />
  )
}

function ProjectTooltipBody({
  project,
  metric,
}: {
  project: Project
  metric: DensityYMetric
}) {
  const stage = STAGES.find((s) => s.id === project.currentStageId)
  const elapsed = readElapsedDays(project)
  const planned = readPlannedDurationDays(project)
  const remaining = readDaysRemaining(project)

  return (
    <div className="w-[220px] rounded-md border border-[#E3E7EA] bg-white px-2.5 py-2 text-left shadow-[0_6px_18px_rgba(16,24,40,0.12)]">
      <div className="text-[12px] font-semibold text-[#303741]">{project.name}</div>
      <div className="mt-1.5 space-y-0.5 text-[11px] leading-[16px] text-[#4B5563]">
        <div>
          <span className="text-[#8A95A0]">当前阶段：</span>
          {stage?.name ?? project.currentStageId}
        </div>
        {metric === 'dwell' || metric === 'variance' ? (
          <div>
            <span className="text-[#8A95A0]">阶段停留：</span>
            {elapsed != null ? `${formatDays(elapsed)} 天` : '—'}
          </div>
        ) : null}
        {metric === 'variance' ? (
          <>
            <div>
              <span className="text-[#8A95A0]">预期：</span>
              {planned != null ? `${formatDays(planned)} 天` : '—'}
              <span className="text-[#A1A1AA]">（演示）</span>
            </div>
            <div>
              <span className="text-[#8A95A0]">超出计划：</span>
              {elapsed != null && planned != null
                ? `${elapsed - planned > 0 ? '+' : ''}${formatDays(elapsed - planned)} 天`
                : '—'}
            </div>
          </>
        ) : null}
        {metric === 'deadline' ? (
          <div>
            <span className="text-[#8A95A0]">距离截止：</span>
            {remaining != null ? formatDeadlineLabel(remaining) : '—'}
          </div>
        ) : null}
        <div>
          <span className="text-[#8A95A0]">Pending：</span>
          {project.pendingWith}
        </div>
        {project.nextStep ? (
          <div>
            <span className="text-[#8A95A0]">下一步：</span>
            {project.nextStep}
          </div>
        ) : null}
      </div>
    </div>
  )
}

const DensityDotButton = memo(function DensityDotButton({
  marker,
  metric,
  query,
  selectedProjectId,
  dimmed,
  onSelectProject,
}: {
  marker: DensityDot
  metric: DensityYMetric
  query: string
  selectedProjectId?: string
  dimmed: boolean
  onSelectProject: (project: Project) => void
}) {
  const q = query.trim().toLowerCase()
  const style: CSSProperties = {
    left: marker.x,
    top: marker.y,
  }
  const highlighted =
    !!q &&
    (marker.project.name.toLowerCase().includes(q) ||
      marker.project.owner.toLowerCase().includes(q))
  const selected = selectedProjectId === marker.project.id

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          style={style}
          className={cn(
            'absolute z-[2] flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center transition-[left,top] duration-200',
            dimmed && !highlighted && 'opacity-30',
            highlighted && 'z-[3]',
          )}
          aria-label={marker.project.name}
          onClick={() => onSelectProject(marker.project)}
        >
          <DotShape status={marker.status} highlighted={highlighted} selected={selected} />
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <ProjectTooltipBody project={marker.project} metric={metric} />
      </TooltipContent>
    </Tooltip>
  )
})

/** Slightly deeper than grid `#ECECEE` — neutral, no accent color. */
const EXPECTED_LINE_COLOR = '#C4C4C8'

function ExpectedDurationMarker({
  stageId,
  height,
  scale,
}: {
  stageId: StageId
  height: number
  scale: DensityAxisScale
}) {
  if (height <= 0) return null
  const expected = expectedDurationForStage(stageId)
  const { plotTop, plotHeight } = plotBand(height)
  const y = metricValueToY(expected, plotTop, plotHeight, scale)

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="absolute right-1.5 left-1.5 z-[1] h-4 -translate-y-1/2 opacity-80 hover:opacity-100"
          style={{ top: y }}
          aria-label={`阶段预期停留时间 ${expected} 天`}
        >
          <span
            className="pointer-events-none absolute inset-x-0 top-1/2"
            style={{ borderTop: `1.5px dashed ${EXPECTED_LINE_COLOR}` }}
          />
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <div className="rounded-md border border-[#E3E7EA] bg-white px-2.5 py-1.5 text-left shadow-[0_6px_18px_rgba(16,24,40,0.12)]">
          <div className="text-[11px] font-medium text-[#303741]">阶段预期停留时间</div>
          <div className="mt-0.5 text-[11px] text-[#4B5563]">{expected} 天</div>
          <div className="mt-0.5 text-[10px] text-[#A1A1AA]">演示假设，非业务 SLA</div>
        </div>
      </TooltipContent>
    </Tooltip>
  )
}

function ZeroReferenceLine({
  height,
  scale,
  label,
}: {
  height: number
  scale: DensityAxisScale
  label: string
}) {
  if (height <= 0) return null
  if (scale.min > 0 || scale.max < 0) return null
  const { plotTop, plotHeight } = plotBand(height)
  const y = metricValueToY(0, plotTop, plotHeight, scale)
  return (
    <div
      className="pointer-events-none absolute right-0 left-0 z-[1]"
      style={{ top: y }}
      aria-hidden
    >
      <div className="border-t border-dashed border-[#A1A1AA]" />
      <span className="absolute top-0.5 right-1 text-[8px] leading-none text-[#A1A1AA]">
        {label}
      </span>
    </div>
  )
}

/** Home compact Density headers only — full Portfolio keeps stage.name. */
const HOME_DENSITY_SHORT: Record<StageId, string> = {
  demand: '需求',
  feasibility: '可行',
  terminal: '终端',
  policy: '政策测算',
  approval: '政策审批',
  contract: '协议签署',
  payment: '返利支付',
}

function StageTerritory({
  stageId,
  title,
  fullTitle,
  compactHeader = false,
  projects,
  stageCount,
  isMine,
  query,
  selectedProjectId,
  metric,
  scale,
  onSelectProject,
  onPlotHeight,
}: {
  stageId: StageId
  title: string
  /** Hover/Tooltip full name when header uses a short label. */
  fullTitle?: string
  /** Home compact — no ellipsis; short labels. */
  compactHeader?: boolean
  /** Projects with valid metric data — plotted as dots. */
  projects: Project[]
  /** Filtered projects in this stage (includes missing-metric). */
  stageCount: number
  isMine: boolean
  query: string
  selectedProjectId?: string
  metric: DensityYMetric
  scale: DensityAxisScale
  onSelectProject: (project: Project) => void
  onPlotHeight?: (h: number) => void
}) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      const next = { w: Math.floor(rect.width), h: Math.floor(rect.height) }
      setSize(next)
      onPlotHeight?.(next.h)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [onPlotHeight])

  const markers = useMemo(() => {
    if (size.w <= 0 || size.h <= 0) return [] as DensityDot[]
    return layoutStageDensity(stageId, projects, size.w, size.h, metric, scale)
  }, [metric, projects, scale, size.h, size.w, stageId])

  const q = query.trim()

  return (
    <section
      className={cn(
        'relative flex min-h-0 min-w-0 flex-col border-r border-[#E4E4E7] last:border-r-0',
        isMine && 'bg-[#F1F1EF]',
      )}
    >
      <div
        className={cn(
          'flex shrink-0 flex-col justify-center px-1.5',
          compactHeader ? 'h-10' : 'h-11 px-2',
        )}
      >
        <div className="flex items-start justify-between gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <h2
                className={cn(
                  compactHeader
                    ? 'text-[11px] font-medium leading-[1.25] text-[#303741]'
                    : 'truncate text-[12px] font-semibold text-[#303741]',
                )}
              >
                {title}
              </h2>
            </TooltipTrigger>
            <TooltipContent
              side="top"
              sideOffset={6}
              className="rounded-md border border-[#E4E4E7] bg-white px-2 py-1 text-[12px] text-[#18181B] shadow-sm"
            >
              {fullTitle ?? title}
            </TooltipContent>
          </Tooltip>
          <span
            className={cn(
              'shrink-0 tabular-nums text-[#8A95A0]',
              compactHeader ? 'text-[10px]' : 'text-[11px]',
            )}
          >
            {stageCount}
          </span>
        </div>
        {isMine && !compactHeader ? (
          <div className="text-[10px] leading-tight text-[#6B7280]">我的环节</div>
        ) : null}
      </div>

      <div ref={bodyRef} className="relative min-h-0 flex-1">
        <DensityYAxisGuides height={size.h} scale={scale} />
        {metric === 'dwell' ? (
          <ExpectedDurationMarker stageId={stageId} height={size.h} scale={scale} />
        ) : null}
        {metric === 'variance' ? (
          <ZeroReferenceLine height={size.h} scale={scale} label="0" />
        ) : null}
        {metric === 'deadline' ? (
          <ZeroReferenceLine height={size.h} scale={scale} label="今天截止" />
        ) : null}
        {markers.map((marker) => (
          <DensityDotButton
            key={marker.project.id}
            marker={marker}
            metric={metric}
            query={query}
            selectedProjectId={selectedProjectId}
            dimmed={!!q}
            onSelectProject={onSelectProject}
          />
        ))}
      </div>
    </section>
  )
}

function DensityYAxisGuides({
  height,
  scale,
}: {
  height: number
  scale: DensityAxisScale
}) {
  if (height <= 0) return null
  const { plotTop, plotHeight } = plotBand(height)

  return (
    <div className="pointer-events-none absolute inset-0 z-[0]" aria-hidden>
      {scale.ticks.map((tick) => {
        const y = metricValueToY(tick, plotTop, plotHeight, scale)
        return (
          <div key={tick} className="absolute right-0 left-0" style={{ top: y }}>
            <div className="border-t border-dashed border-[#ECECEE]" />
          </div>
        )
      })}
    </div>
  )
}

function DensityYAxisGutter({
  height,
  scale,
}: {
  height: number
  scale: DensityAxisScale
}) {
  if (height <= 0) return null
  const { plotTop, plotHeight } = plotBand(height)

  return (
    <div className="pointer-events-none relative h-full w-full" aria-hidden>
      {scale.ticks.map((tick) => {
        const y = metricValueToY(tick, plotTop, plotHeight, scale)
        const label = scale.tickLabel?.(tick) ?? String(tick)
        return (
          <span
            key={tick}
            className="absolute right-1 max-w-full -translate-y-1/2 text-right text-[8px] leading-tight tabular-nums text-[#A1A1AA]"
            style={{ top: y }}
          >
            {label}
          </span>
        )
      })}
    </div>
  )
}

/** Concept 05 — Project Density Map (项目密度). */
export function ProjectDensityMap({
  dateRange,
  yMetric = 'dwell',
  compact = false,
}: {
  dateRange: DensityDateRange
  yMetric?: DensityYMetric
  /** Home embed — fill parent height; Portfolio keeps default min height. */
  compact?: boolean
}) {
  useConcept05Role()
  const { filteredProjects, query, selection, selectProject } = useConcept05()

  const scale = useMemo(() => axisScaleForMetric(yMetric), [yMetric])

  const densityProjects = useMemo(
    () => projectsInDateRange(filteredProjects, dateRange),
    [filteredProjects, dateRange],
  )

  const { plottable, missingCount } = useMemo(() => {
    const plottableProjects = densityProjects.filter((p) =>
      projectHasMetricData(p, yMetric),
    )
    return {
      plottable: plottableProjects,
      missingCount: densityProjects.length - plottableProjects.length,
    }
  }, [densityProjects, yMetric])

  const byStage = useMemo(
    () =>
      STAGES.map((stage) => {
        const inStage = densityProjects.filter((p) => p.currentStageId === stage.id)
        return {
          stage,
          stageCount: inStage.length,
          projects: plottable.filter((p) => p.currentStageId === stage.id),
        }
      }),
    [densityProjects, plottable],
  )

  const onSelectProject = useCallback(
    (project: Project) => {
      selectProject(project.id)
    },
    [selectProject],
  )

  const [plotHeight, setPlotHeight] = useState(0)
  const onPlotHeight = useCallback((h: number) => {
    setPlotHeight((prev) => (prev === h ? prev : h))
  }, [])

  const gutterWide = yMetric === 'deadline'

  return (
    <TooltipProvider delayDuration={80}>
      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col overflow-hidden',
          compact ? 'px-2 pb-2' : 'px-5 pb-4',
        )}
      >
        <div
          className={cn(
            'relative min-h-0 flex-1 overflow-hidden bg-white',
            !compact && 'border border-[#E4E4E7]',
          )}
        >
          <div
            data-density-plot
            className={cn('flex h-full', compact ? 'min-h-0' : 'min-h-[520px]')}
          >
            <div
              className={cn(
                'flex shrink-0 flex-col border-r border-[#E4E4E7]',
                gutterWide ? 'w-14' : 'w-10',
              )}
            >
              <div className={cn('shrink-0', compact ? 'h-10' : 'h-11')} aria-hidden />
              <div className="relative min-h-0 flex-1">
                <DensityYAxisGutter height={plotHeight} scale={scale} />
              </div>
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-7">
              {byStage.map(({ stage, projects, stageCount }) => (
                <StageTerritory
                  key={`${stage.id}:${yMetric}`}
                  stageId={stage.id}
                  title={compact ? HOME_DENSITY_SHORT[stage.id] : stage.name}
                  fullTitle={stage.name}
                  compactHeader={compact}
                  projects={projects}
                  stageCount={stageCount}
                  isMine={isMyOwnedStage(stage.id)}
                  query={query}
                  selectedProjectId={selection?.projectId}
                  metric={yMetric}
                  scale={scale}
                  onSelectProject={onSelectProject}
                  onPlotHeight={stage.id === 'demand' ? onPlotHeight : undefined}
                />
              ))}
            </div>
          </div>
        </div>

        <div
          className={cn(
            'mt-2 flex flex-wrap items-center gap-4 text-[11px] text-[#8A95A0]',
            compact && 'hidden',
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="size-[6px] rounded-full bg-[#52525B]" /> 正常
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-[6px] rotate-45 border border-[#303741] bg-white" /> 退回
          </span>
          {yMetric === 'dwell' ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block w-4 opacity-80"
                style={{ borderTop: '1.5px dashed #C4C4C8' }}
              />{' '}
              阶段预期
            </span>
          ) : null}
          {missingCount > 0 ? (
            <span className="text-[10px] text-[#A1A1AA]">缺数据未绘制 {missingCount}</span>
          ) : null}
          <span className="ml-auto text-[10px] text-[#A1A1AA]">{scale.footerHint}</span>
        </div>
      </div>
    </TooltipProvider>
  )
}
