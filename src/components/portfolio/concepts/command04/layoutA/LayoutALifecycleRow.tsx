import { STAGES } from '@/data/stages'
import type { Project, ProjectStage, StageStatus } from '@/data/types'
import { formatDeadline, cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { shortStageMetric } from '../shared'
import { useLayoutA } from './LayoutAContext'
import { LifecycleTooltipPanel, ProgressIndicator, StatusBadge } from './primitives'
import { a04 } from './tokens'

const TRACK_H = 32
const TRACK_CENTER = TRACK_H / 2
const LINE_H = 1.75
const NODE_DONE = 8
const NODE_FUTURE = 8
const NODE_CURRENT = 13
/** Blocked / 已退回 — larger than done so the "!" reads clearly */
const NODE_BLOCKED = 14
const HALO = 24

type RailTone = 'done' | 'current' | 'todo' | 'blocked'

function stageHeaderLabel(short: string, mine: boolean) {
  if (mine) return '协议签署'
  if (short === '返利支付') return '支付'
  if (short === '协议签署') return '协议'
  return short
}

function railTone(status: StageStatus, isCurrent: boolean): RailTone {
  if (status === '已退回') return 'blocked'
  if (status === '已完成') return 'done'
  if (isCurrent) return 'current'
  return 'todo'
}

/** Neutral rail only — no green / red connectors. */
function segmentColor(from: RailTone, to: RailTone): string {
  if (from === 'done' && (to === 'done' || to === 'current' || to === 'blocked')) return a04.pathDone
  return a04.pathFuture
}

function restingMetric(project: Project, stage: ProjectStage, isCurrent: boolean, tone: RailTone) {
  if (tone === 'blocked') return '退回'
  if (!isCurrent) return null
  return shortStageMetric(project, stage)
}

export function LayoutALifecycleRow({ project }: { project: Project }) {
  const { selectedProjectId, selectedStageId, drawerOpen, openProject, openStage, setReturnFocus } =
    useLayoutA()
  const selected = drawerOpen && selectedProjectId === project.id
  const currentStage = project.stages.find((s) => s.id === project.currentStageId)!

  const tones = STAGES.map((stage) => {
    const st = project.stages.find((s) => s.id === stage.id)!
    return railTone(st.status, project.currentStageId === stage.id)
  })

  return (
    <div
      data-project-id={project.id}
      className={cn(
        'group relative grid items-center gap-3 border-b py-2 transition-colors duration-150',
        a04.border,
        a04.rowHover,
        selected && a04.selected,
      )}
      style={{ gridTemplateColumns: 'minmax(200px, 236px) minmax(0, 1fr)', minHeight: 68 }}
    >
      {selected ? (
        <span className={cn('absolute inset-y-0 left-0 w-0.5', a04.inset)} aria-hidden />
      ) : null}

      <button
        type="button"
        onClick={(e) => {
          setReturnFocus(e.currentTarget)
          openProject(project.id)
        }}
        className="min-w-0 pr-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6AD2]/35 focus-visible:ring-offset-1"
      >
        <div className={cn('truncate', a04.itemTitle)}>{project.name}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className={a04.meta}>{project.region}</span>
          <StatusBadge health={project.health} />
          <ProgressIndicator value={project.progress} className="ml-0.5" />
        </div>
      </button>

      <div className="relative min-w-0">
        <div className="relative grid grid-cols-7" style={{ height: TRACK_H }}>
          <div
            className="pointer-events-none absolute z-0"
            style={{
              left: 'calc(100% / 14)',
              right: 'calc(100% / 14)',
              top: TRACK_CENTER - LINE_H / 2,
              height: LINE_H,
            }}
            aria-hidden
          >
            <div className="flex h-full w-full">
              {STAGES.slice(0, -1).map((_, index) => (
                <div
                  key={index}
                  className="h-full flex-1"
                  style={{ backgroundColor: segmentColor(tones[index], tones[index + 1]) }}
                />
              ))}
            </div>
          </div>

          {STAGES.map((stage, index) => {
            const st = project.stages.find((s) => s.id === stage.id)!
            const isCurrent = project.currentStageId === stage.id
            const tone = tones[index]
            const stageSelected = selected && selectedStageId === stage.id
            return (
              <div key={stage.id} className="relative z-[1] flex items-center justify-center">
                <StageNode
                  projectName={project.name}
                  stageName={stage.name}
                  stage={st}
                  tone={tone}
                  selected={stageSelected}
                  metric={restingMetric(project, st, isCurrent, tone) ?? undefined}
                  onClick={(el) => {
                    setReturnFocus(el)
                    openStage(project.id, stage.id)
                  }}
                />
              </div>
            )
          })}
        </div>

        <div className="mt-1 grid grid-cols-7">
          {STAGES.map((stage, index) => {
            const st = project.stages.find((s) => s.id === stage.id)!
            const isCurrent = project.currentStageId === stage.id
            const tone = tones[index]
            const label = restingMetric(project, st, isCurrent, tone)
            const showReturnBadge = tone === 'blocked'
            return (
              <div key={stage.id} className="min-w-0 px-0.5 text-center">
                {showReturnBadge ? (
                  <span className="inline-flex h-[16px] items-center rounded px-1 text-[10px] font-medium text-[#B45353] bg-[#FEF2F2]">
                    审批退回
                  </span>
                ) : label ? (
                  <div className="truncate text-[11px] font-medium tabular-nums leading-4 text-[#71717A]">
                    {label}
                  </div>
                ) : (
                  <div className="h-4" aria-hidden />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function StageNode({
  projectName,
  stageName,
  stage,
  tone,
  selected,
  metric,
  onClick,
}: {
  projectName: string
  stageName: string
  stage: ProjectStage
  tone: RailTone
  selected: boolean
  metric?: string
  onClick: (el: HTMLElement) => void
}) {
  const size =
    tone === 'current' ? NODE_CURRENT : tone === 'blocked' ? NODE_BLOCKED : tone === 'done' ? NODE_DONE : NODE_FUTURE

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onClick(e.currentTarget)
          }}
          className={cn(
            'group/node relative flex h-8 w-8 cursor-pointer items-center justify-center',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6AD2]/40',
          )}
          aria-label={`${projectName} · ${stageName} · ${stage.status}`}
        >
          {(tone === 'current' || selected) && (
            <span
              className="pointer-events-none absolute rounded-full transition-transform duration-150 ease-out group-hover/node:scale-105"
              style={{
                width: HALO,
                height: HALO,
                boxShadow: `0 0 0 3px ${selected ? a04.accentSoft : 'rgba(94,106,210,0.18)'}`,
              }}
              aria-hidden
            />
          )}
          <span
            className={cn(
              'relative z-[1] block transition-transform duration-150 ease-out group-hover/node:scale-110',
              tone === 'blocked' ? 'rounded-[2.5px]' : 'rounded-full',
              tone === 'done' && 'border-0 bg-[#18181B]',
              tone === 'current' && 'border-0 bg-[#5E6AD2]',
              tone === 'todo' && 'border-[1.5px] border-[#D4D4D8] bg-white',
              tone === 'blocked' && 'border-[1.5px] border-[#18181B] bg-white',
              selected && tone !== 'current' && 'outline outline-1 outline-offset-[2px] outline-[#5E6AD2]',
            )}
            style={{ width: size, height: size }}
          >
            {tone === 'blocked' ? (
              <span className="grid h-full place-items-center text-[12px] font-black leading-none text-[#B45353]">
                !
              </span>
            ) : null}
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={9} collisionPadding={14} className="p-0">
        <LifecycleTooltipPanel
          stageName={stageName}
          status={stage.status}
          metric={metric || stage.progressLabel}
          pendingWith={stage.pendingWith || stage.owner}
          deadline={stage.deadline ? formatDeadline(stage.deadline) : undefined}
          dwellDays={stage.dwellDays}
        />
      </TooltipContent>
    </Tooltip>
  )
}

export function LayoutAStageHeader() {
  return (
    <div
      className={cn('relative grid gap-3 border-b pb-2', a04.border)}
      style={{ gridTemplateColumns: 'minmax(200px, 236px) minmax(0, 1fr)' }}
    >
      <div className={cn('py-1', a04.label)}>项目</div>
      <div className="relative grid grid-cols-7 py-1">
        {STAGES.map((s) => {
          const mine = s.id === 'contract'
          return (
            <div key={s.id} className="min-w-0 px-0.5 text-center" title={s.name}>
              {mine ? (
                <div className="truncate text-[11px] font-semibold text-[#18181B]">
                  {stageHeaderLabel(s.short, true)}
                </div>
              ) : (
                <div className="truncate text-[11px] font-normal text-[#A1A1AA]">
                  {stageHeaderLabel(s.short, false)}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
