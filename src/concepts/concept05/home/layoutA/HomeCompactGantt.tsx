import { useMemo } from 'react'
import { getStage } from '@/data/stages'
import type { Project, ProjectStage, StageId, StageStatus } from '@/data/types'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn, PROTOTYPE_TODAY } from '@/lib/utils'
import { useLayoutA } from './LayoutAContext'
import { a04 } from './tokens'

const IDENTITY_W = 196
const COL_W = 72
const ROW_H = 52
const BAR_H = 12
/** Current month + next 3 months. */
const VISIBLE_MONTHS = 4

type MonthCol = { year: number; month: number; key: string; label: string }

function buildMonthWindow(today = PROTOTYPE_TODAY): MonthCol[] {
  const months: MonthCol[] = []
  let y = today.getFullYear()
  let m = today.getMonth()
  for (let i = 0; i < VISIBLE_MONTHS; i++) {
    months.push({
      year: y,
      month: m,
      key: `${y}-${m}`,
      label: `${m + 1}月`,
    })
    m += 1
    if (m > 11) {
      m = 0
      y += 1
    }
  }
  return months
}

/** Map stage range (month index 0–11 in project.year) into the visible window. */
function stageWindowGeometry(
  stage: ProjectStage,
  projectYear: number,
  months: MonthCol[],
): { left: number; width: number } | null {
  if (stage.rangeStart == null || stage.rangeEnd == null) return null
  const start = months[0]
  const end = months[months.length - 1]
  const winStart = start.year * 12 + start.month
  const winEnd = end.year * 12 + end.month + 1
  const winLen = winEnd - winStart
  const s = projectYear * 12 + stage.rangeStart
  const e = projectYear * 12 + stage.rangeEnd
  const left = ((s - winStart) / winLen) * 100
  const right = ((e - winStart) / winLen) * 100
  const clippedLeft = Math.max(left, 0)
  const clippedRight = Math.min(right, 100)
  const width = clippedRight - clippedLeft
  if (width <= 0) return null
  return { left: clippedLeft, width }
}

function barTone(status: StageStatus, isCurrent: boolean) {
  if (status === '已退回') return 'border border-dashed border-[#18181B] bg-white'
  if (status === '已完成') return 'bg-[#18181B]'
  if (isCurrent || ['进行中', '等待反馈', '待审批'].includes(status)) return 'bg-[#52525B]'
  return 'bg-[#D4D4D8]'
}

function rangeLabel(stage: ProjectStage) {
  if (stage.rangeStart == null || stage.rangeEnd == null) return undefined
  const s = Math.floor(stage.rangeStart) + 1
  const e = Math.max(s, Math.ceil(stage.rangeEnd))
  return `${s}月 – ${e}月`
}

/**
 * Home-only compact Gantt preview.
 * Does not modify Portfolio ExpandableGanttView.
 */
export function HomeCompactGantt() {
  const { filteredProjects } = useConcept05()
  const { openProject, openStage, drawerOpen, selectedProjectId, selectedStageId, setReturnFocus } =
    useLayoutA()

  const months = useMemo(() => buildMonthWindow(), [])
  const timelineW = months.length * COL_W

  const todayPct = useMemo(() => {
    const start = months[0]
    const winStart = start.year * 12 + start.month
    const winLen = months.length
    const t =
      PROTOTYPE_TODAY.getFullYear() * 12 +
      PROTOTYPE_TODAY.getMonth() +
      PROTOTYPE_TODAY.getDate() / 30
    return ((t - winStart) / winLen) * 100
  }, [months])

  if (!filteredProjects.length) {
    return <div className={cn('grid h-full place-items-center', a04.meta)}>当前筛选下没有项目</div>
  }

  return (
    <div
      className={cn(
        'h-full min-h-0 overflow-auto',
        '[scrollbar-width:none] [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-0',
      )}
    >
      <div style={{ minWidth: IDENTITY_W + timelineW }}>
        <div className="sticky top-0 z-[2] flex border-b border-[#E4E4E7] bg-white">
          <div
            className="sticky left-0 z-[3] shrink-0 border-r border-[#E4E4E7] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#A1A1AA]"
            style={{ width: IDENTITY_W }}
          >
            项目
          </div>
          <div className="relative flex" style={{ width: timelineW }}>
            {months.map((m) => (
              <div
                key={m.key}
                className="shrink-0 border-r border-[#F4F4F5] py-1.5 text-center text-[11px] font-medium tabular-nums text-[#71717A] last:border-r-0"
                style={{ width: COL_W }}
              >
                {m.label}
              </div>
            ))}
            {todayPct >= 0 && todayPct <= 100 ? (
              <span
                className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#18181B]/35"
                style={{ left: `${todayPct}%` }}
                aria-hidden
              />
            ) : null}
          </div>
        </div>

        {filteredProjects.map((project) => {
          const selected = drawerOpen && selectedProjectId === project.id
          return (
            <GanttRow
              key={project.id}
              project={project}
              selected={selected}
              selectedStageId={selected ? selectedStageId ?? undefined : undefined}
              months={months}
              timelineW={timelineW}
              todayPct={todayPct}
              onSelectProject={(el) => {
                setReturnFocus(el)
                openProject(project.id)
              }}
              onSelectStage={(stageId, el) => {
                setReturnFocus(el)
                openStage(project.id, stageId)
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

function GanttRow({
  project,
  selected,
  selectedStageId,
  months,
  timelineW,
  todayPct,
  onSelectProject,
  onSelectStage,
}: {
  project: Project
  selected: boolean
  selectedStageId?: StageId
  months: MonthCol[]
  timelineW: number
  todayPct: number
  onSelectProject: (el: HTMLElement) => void
  onSelectStage: (stageId: StageId, el: HTMLElement) => void
}) {
  const stagesWithRange = project.stages.filter((s) => s.rangeStart != null && s.rangeEnd != null)

  return (
    <div
      className={cn('flex border-b border-[#F4F4F5]', selected && 'bg-[#F4F4F5]')}
      style={{ height: ROW_H }}
    >
      <button
        type="button"
        onClick={(e) => onSelectProject(e.currentTarget)}
        className={cn(
          'sticky left-0 z-[1] flex shrink-0 flex-col justify-center border-r border-[#E4E4E7] bg-white px-2.5 text-left',
          'hover:bg-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#18181B]/20',
          selected && 'bg-[#F4F4F5]',
        )}
        style={{ width: IDENTITY_W }}
      >
        <div className="line-clamp-2 text-[13px] font-medium leading-[1.25] text-[#18181B]">
          {project.name}
        </div>
        <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[11px] text-[#71717A]">
            {getStage(project.currentStageId).short}
          </span>
        </div>
      </button>

      <div className="relative shrink-0" style={{ width: timelineW }}>
        {todayPct >= 0 && todayPct <= 100 ? (
          <span
            className="pointer-events-none absolute inset-y-0 z-0 w-px bg-[#18181B]/20"
            style={{ left: `${todayPct}%` }}
            aria-hidden
          />
        ) : null}
        <div className="absolute inset-0">
          {stagesWithRange.map((stage, i) => {
            const geo = stageWindowGeometry(stage, project.year, months)
            if (!geo) return null
            const isCurrent = stage.id === project.currentStageId
            return (
              <Tooltip key={stage.id}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={`${project.name} · ${getStage(stage.id).name} · ${stage.status}`}
                    className={cn(
                      'absolute rounded-[2px] transition-opacity hover:opacity-90',
                      barTone(stage.status, isCurrent),
                      selectedStageId === stage.id &&
                        'outline outline-1 outline-offset-1 outline-[#18181B]',
                      isCurrent && 'ring-1 ring-[#18181B]/25',
                    )}
                    style={{
                      left: `${geo.left}%`,
                      width: `${geo.width}%`,
                      height: BAR_H,
                      top: '50%',
                      marginTop: -(BAR_H / 2),
                      zIndex: 1 + i,
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectStage(stage.id, e.currentTarget)
                    }}
                  />
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={8} className="p-0">
                  <div className="w-[200px] rounded-md border border-[#E4E4E7] bg-white px-2.5 py-2 text-left shadow-sm">
                    <div className="text-[12px] font-semibold text-[#18181B]">{project.name}</div>
                    <div className="mt-0.5 text-[12px] text-[#3F3F46]">{getStage(stage.id).name}</div>
                    <div className="mt-1.5 space-y-0.5 text-[11px] text-[#71717A]">
                      <div>状态 · {stage.status}</div>
                      {rangeLabel(stage) ? <div>区间 · {rangeLabel(stage)}</div> : null}
                      {stage.pendingWith || stage.owner ? (
                        <div>Pending · {stage.pendingWith || stage.owner}</div>
                      ) : null}
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            )
          })}
        </div>
      </div>
    </div>
  )
}
