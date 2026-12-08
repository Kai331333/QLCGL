import { useEffect, useRef } from 'react'
import { STAGES } from '@/data/stages'
import type { Project, ProjectStage, StageId, StageStatus } from '@/data/types'
import { getStageCompletionDemo } from '@/data/stageCompletionDemo'
import { daysUntil, cn } from '@/lib/utils'
import { usePortfolio } from '@/state/portfolio-context'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { HealthBadge } from '../HealthBadge'

/** Single resting label under the current node — secondary detail lives in Tooltip. */
function restingStageLabel(stage: ProjectStage): string | null {
  if (stage.status === '已退回') {
    if (stage.progressLabel) return stage.progressLabel.split('·')[0].trim()
    return '审批退回'
  }
  return stage.progressLabel ?? null
}

function remainingDaysLabel(deadline?: string): string | null {
  if (!deadline) return null
  const left = daysUntil(deadline)
  if (Number.isNaN(left)) return null
  if (left < 0) return `逾期 ${Math.abs(left)} 天`
  return `剩余 ${left} 天`
}

function nodeTone(status: StageStatus, isCurrent: boolean) {
  if (status === '已退回') return 'blocked'
  if (isCurrent || ['进行中', '等待反馈', '待审批'].includes(status)) return 'current'
  if (status === '已完成') return 'done'
  return 'todo'
}

/**
 * Approved Portfolio Lifecycle baseline.
 * Composition locked — do not redesign this view for visual experiments.
 * fitContainer: Concept 04 All Projects — fill available width (no forced H-scroll).
 */
export function PortfolioLifecycleView({ fitContainer = false }: { fitContainer?: boolean }) {
  const { filteredProjects, selection, inspectorOpen, selectProject, selectStage } =
    usePortfolio()
  const scrollerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!inspectorOpen || !selection?.projectId || !scrollerRef.current) return
    const row = scrollerRef.current.querySelector<HTMLElement>(
      `[data-project-id="${selection.projectId}"]`,
    )
    row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [inspectorOpen, selection?.projectId, selection?.stageId])

  if (!filteredProjects.length) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted-foreground">
        当前筛选下没有项目
      </div>
    )
  }

  const shell = fitContainer
    ? 'w-full min-w-0 px-5 pb-3'
    : 'min-w-[1180px] px-6 pb-2'
  const rowGrid = fitContainer
    ? 'grid-cols-[200px_minmax(0,1fr)]'
    : 'grid-cols-[200px_1fr]'
  const headerPad = fitContainer ? 'py-2.5' : 'py-2'

  return (
    <div ref={scrollerRef} className="h-full overflow-auto">
      <div className={shell}>
        <div
          className={cn(
            'sticky top-0 z-[2] grid bg-[#f6f6f4]/95 backdrop-blur-[2px]',
            rowGrid,
          )}
        >
          <div className={cn(headerPad, 'text-[11px] font-medium text-muted-foreground')}>
            项目
          </div>
          <div
            className={cn(
              'grid min-w-0 grid-cols-7 text-[11px] font-medium text-muted-foreground',
              headerPad,
            )}
          >
            {STAGES.map((s) => (
              <div
                key={s.id}
                className={cn(
                  'relative min-w-0 px-0.5 text-center',
                  s.id === 'contract' && 'font-semibold text-foreground',
                )}
              >
                <span className="block truncate">{s.short}</span>
                {s.id === 'contract' ? (
                  <div className="mt-0.5 truncate text-[10px] font-normal text-muted-foreground">
                    我的环节
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className={cn('divide-y divide-border', fitContainer && 'pt-2')}>
          {filteredProjects.map((project) => (
            <LifecycleRow
              key={project.id}
              project={project}
              selected={
                inspectorOpen && selection?.projectId === project.id
              }
              selectedStageId={
                inspectorOpen && selection?.projectId === project.id
                  ? selection.stageId
                  : undefined
              }
              onSelectProject={() => selectProject(project.id)}
              onSelectStage={(id) => selectStage(project.id, id)}
              rowGrid={rowGrid}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function LifecycleRow({
  project,
  selected,
  selectedStageId,
  onSelectProject,
  onSelectStage,
  rowGrid,
}: {
  project: Project
  selected: boolean
  selectedStageId?: StageId
  onSelectProject: () => void
  onSelectStage: (stageId: StageId) => void
  rowGrid: string
}) {
  const currentIdx = STAGES.findIndex((s) => s.id === project.currentStageId)
  const currentStage = project.stages.find((s) => s.id === project.currentStageId)!
  const restingLabel = restingStageLabel(currentStage)

  return (
    <div
      data-project-id={project.id}
      className={cn('grid py-3', rowGrid, selected && 'bg-[#f1f1ef]')}
    >
      <button type="button" onClick={onSelectProject} className="min-w-0 pr-4 text-left">
        <div className="truncate text-[13px] font-semibold leading-snug">{project.name}</div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span>{project.region}</span>
          <HealthBadge health={project.health} />
          <span className="tabular-nums">{project.progress}%</span>
        </div>
      </button>

      <div className="relative min-w-0 pt-1 pb-5">
        <div
          className="pointer-events-none absolute inset-y-0 bg-[#f1f1ef]/80"
          style={{ left: `${(5 / 7) * 100}%`, width: `${(1 / 7) * 100}%` }}
          aria-hidden
        />
        <div className="relative grid min-w-0 grid-cols-7">
          {STAGES.map((stage, index) => {
            const st = project.stages.find((s) => s.id === stage.id)!
            const isCurrent = project.currentStageId === stage.id
            const tone = nodeTone(st.status, isCurrent)
            return (
              <div key={stage.id} className="relative flex min-w-0 flex-col items-center">
                {index > 0 ? (
                  <span
                    className={cn(
                      'absolute top-[7px] right-1/2 left-[-50%] h-px',
                      index - 1 < currentIdx ? 'bg-[#181818]' : 'bg-[#d8d8d4]',
                    )}
                    aria-hidden
                  />
                ) : null}
                <StageNode
                  projectId={project.id}
                  projectName={project.name}
                  stageName={stage.name}
                  stage={st}
                  tone={tone}
                  isCurrent={isCurrent}
                  selected={selectedStageId === stage.id}
                  nextStep={isCurrent ? project.nextStep : undefined}
                  deadline={st.deadline || (isCurrent ? project.deadline : undefined)}
                  onClick={() => onSelectStage(stage.id)}
                />
                {isCurrent && restingLabel ? (
                  <div className="absolute top-[22px] z-[1] w-[min(132px,100%)] max-w-[132px] text-center">
                    <div className="mt-1 truncate text-[10px] font-medium leading-tight text-foreground">
                      {restingLabel}
                    </div>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function StageNode({
  projectId,
  projectName,
  stageName,
  stage,
  tone,
  isCurrent,
  selected,
  nextStep,
  deadline,
  onClick,
}: {
  projectId: string
  projectName: string
  stageName: string
  stage: ProjectStage
  tone: string
  isCurrent: boolean
  selected: boolean
  nextStep?: string
  deadline?: string
  onClick: () => void
}) {
  const tip = lifecycleTooltipContent(projectId, stageName, stage, { nextStep, deadline })

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          className="relative z-[2] flex h-4 w-4 items-center justify-center"
          aria-label={`${projectName} · ${stageName} · ${stage.status}`}
        >
          <span
            className={cn(
              'block rounded-full border-[1.5px]',
              isCurrent ? 'h-4 w-4' : 'h-3 w-3',
              tone === 'done' && 'border-[#181818] bg-[#181818]',
              tone === 'current' && 'border-[#181818] bg-[#181818] ring-2 ring-[#181818]/15',
              tone === 'todo' && 'border-[#bdbdb8] bg-card',
              tone === 'blocked' && 'rounded-[2px] border-[#181818] bg-card',
              selected && 'outline outline-1 outline-offset-2 outline-[#181818]',
            )}
          >
            {tone === 'blocked' ? (
              <span className="grid h-full place-items-center text-[9px] font-bold leading-none">!</span>
            ) : null}
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={10} collisionPadding={16} className="p-0">
        <div className="max-w-[220px] w-max rounded-md border border-[#E4E4E7] bg-white px-2.5 py-2 text-left shadow-[0_4px_12px_rgba(24,24,27,0.06)]">
          <div className="text-[12px] font-medium leading-snug text-[#27272A]">{tip.title}</div>
          {tip.lines.map((line) => (
            <div key={line} className="mt-0.5 text-[11px] font-normal leading-snug text-[#71717A]">
              {line}
            </div>
          ))}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}

/** Compact hint for every stage node — never suppress by status. */
function lifecycleTooltipContent(
  projectId: string,
  stageName: string,
  stage: ProjectStage,
  extras: { nextStep?: string; deadline?: string },
): { title: string; lines: string[] } {
  const title = `${stageName} · ${stage.status}`
  const remaining = remainingDaysLabel(extras.deadline || stage.deadline)

  if (stage.status === '已完成') {
    const demo = getStageCompletionDemo(projectId, stage.id)
    return {
      title,
      lines: [`${demo.completedAt}完成 · ${demo.completedBy}`, demo.outcome],
    }
  }

  if (stage.status === '未开始') {
    const lines: string[] = []
    if (stage.owner) lines.push(stage.owner)
    return { title, lines }
  }

  if (stage.status === '已退回') {
    const lines: string[] = []
    if (stage.progressLabel) lines.push(stage.progressLabel)
    if (stage.blocker) lines.push(stage.blocker)
    const owner = stage.pendingWith || stage.owner
    if (owner) lines.push(`当前责任方：${owner}`)
    if (extras.nextStep) lines.push(extras.nextStep)
    if (remaining) lines.push(remaining)
    return { title, lines }
  }

  // 进行中 / 等待反馈 / 待审批
  const lines: string[] = []
  if (stage.progressLabel) lines.push(stage.progressLabel)
  if (stage.pendingWith) lines.push(`等待${stage.pendingWith}`)
  if (remaining) lines.push(remaining)
  return { title, lines }
}
