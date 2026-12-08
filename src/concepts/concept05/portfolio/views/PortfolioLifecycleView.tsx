import { useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { STAGES } from '@/data/stages'
import type { Project, ProjectStage, StageId } from '@/data/types'
import { getStageCompletionDemo } from '@/data/stageCompletionDemo'
import { daysUntil, cn } from '@/lib/utils'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ProgressIndicator } from '@/concepts/concept05/home/layoutA/primitives'
import {
  concept05CanOpenStage,
  concept05ShowsDeadlines,
} from '@/concepts/concept05/roleJourney/permissions'
import {
  isMyOwnedStage,
  stageHeaderLabelForRole,
} from '@/concepts/concept05/roleJourney/stageOwnership'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import {
  cycleSortDir,
  SortableColumnHeader,
} from '@/concepts/concept05/home/layoutA/SortableColumnHeader'
import { LifecycleSortHeader } from '../LifecycleSortMenu'
import {
  connectorClass,
  nodeTone as railNodeTone,
  type RailTone,
} from '@/concepts/concept05/home/layoutA/lifecycleRailVisual'
import { isProjectEnded, useDemandBucket } from '@/concepts/concept05/roleJourney/projectStore'
import {
  actionableStagesForRole,
  DEFAULT_LIFECYCLE_SORT,
  sortPortfolioProjects,
} from '../sortPortfolioProjects'

/** Single resting label under the current node — secondary detail lives in Tooltip. */
function restingStageLabel(stage: ProjectStage): string | null {
  if (stage.status === '已退回') {
    if (stage.progressLabel) return stage.progressLabel.split('·')[0].trim()
    return '审批退回'
  }
  return stage.progressLabel ?? null
}

function remainingDaysLabel(deadline?: string): string | null {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return null
  const left = daysUntil(deadline)
  if (Number.isNaN(left)) return null
  if (left < 0) return `逾期 ${Math.abs(left)} 天`
  return `剩余 ${left} 天`
}

/**
 * Concept 05 Portfolio Lifecycle — geometry preserved;
 * header + project identity aligned to Home Project Dynamics.
 * fitContainer: All Projects — fill available width (no forced H-scroll).
 */
export function PortfolioLifecycleView({ fitContainer = false }: { fitContainer?: boolean }) {
  const navigate = useNavigate()
  const {
    filteredProjects,
    selection,
    inspectorOpen,
    lifecycleSort,
    setLifecycleSort,
  } = useConcept05()
  const role = useConcept05Role()
  const scrollerRef = useRef<HTMLDivElement>(null)

  // Navigate into workspace (same as LayoutALifecycleRow / openTask).
  // selectProject / selectStage still open the inspector elsewhere — preserved for later.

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

  useEffect(() => {
    if (!inspectorOpen || !selection?.projectId || !scrollerRef.current) return
    const row = scrollerRef.current.querySelector<HTMLElement>(
      `[data-project-id="${selection.projectId}"]`,
    )
    row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [inspectorOpen, selection?.projectId, selection?.stageId])

  if (!filteredProjects.length) {
    return (
      <div className="grid h-full place-items-center text-sm text-[#71717A]">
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

  return (
    <div ref={scrollerRef} className="h-full overflow-auto">
      <div className={shell}>
        <div
          className={cn(
            'sticky top-0 z-[2] grid border-b border-[#E4E4E7] bg-white',
            rowGrid,
            'gap-2 pb-2',
          )}
        >
          <div className="flex items-center py-1">
            <LifecycleSortHeader sort={lifecycleSort} onChange={setLifecycleSort} />
          </div>
          <div className="relative grid min-w-0 grid-cols-7 py-1">
            {STAGES.map((s) => {
              const mine = isMyOwnedStage(s.id)
              const active = lifecycleSort.pinStageId === s.id
              const label = stageHeaderLabelForRole(s.short, mine)
              return (
                <div key={s.id} className="flex min-w-0 items-center justify-center px-0.5">
                  <SortableColumnHeader
                    label={label}
                    sorted={active ? lifecycleSort.direction : false}
                    onSort={() => {
                      const next = cycleSortDir(
                        active ? lifecycleSort.direction : false,
                        active,
                      )
                      setLifecycleSort({
                        field: DEFAULT_LIFECYCLE_SORT.field,
                        pinStageId: next ? s.id : null,
                        direction: next || DEFAULT_LIFECYCLE_SORT.direction,
                      })
                    }}
                    className={cn(
                      'mx-auto',
                      mine && !active && 'font-semibold text-[#18181B]',
                    )}
                  />
                </div>
              )
            })}
          </div>
        </div>

        <div className={cn(fitContainer && 'pt-1')}>
          {projects.map((project) => (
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
              onSelectProject={() =>
                navigate(
                  `/concept-05/projects/${project.id}?stage=${project.currentStageId}`,
                )
              }
              onSelectStage={(id) =>
                navigate(`/concept-05/projects/${project.id}?stage=${id}`)
              }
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
  const role = useConcept05Role()
  const currentIdx = STAGES.findIndex((s) => s.id === project.currentStageId)
  const currentStage = project.stages.find((s) => s.id === project.currentStageId)!
  const restingLabel = restingStageLabel(currentStage)
  const bucket = useDemandBucket(project.id)
  // 「已提交」under 终端 / 协议签署 is per-role — 王悦提交 ≠ 蘑菇提交.
  const terminalBizSubmitted =
    role.id === 'regional_commerce' && Boolean(bucket.meta?.terminalBizFeedbackLocked)
  const paymentSkipped = Boolean(project.stages.find((s) => s.id === 'payment')?.skipped)
  const projectEnded = Boolean(bucket.meta?.ended) || isProjectEnded(project.id)
  const contractEndedLabel =
    projectEnded && paymentSkipped
      ? '项目结束'
      : project.stages.find((s) => s.id === 'contract')?.progressLabel === '项目结束'
        ? '项目结束'
        : null
  const contractSubmittedForRole =
    !contractEndedLabel &&
    (role.id === 'regional_commerce'
      ? Boolean(bucket.meta?.wangYueAgreementLocked)
      : role.id === 'readonly_admin'
        ? Boolean(bucket.meta?.moguAgreementLocked)
        : role.id === 'demand_owner'
          ? Boolean(bucket.meta?.adminAgreementLocked)
          : false)

  return (
    <div
      data-project-id={project.id}
      className={cn(
        'grid gap-2 border-b border-[#E4E4E7] py-2 transition-colors duration-150',
        'hover:bg-[#FAFAFA]',
        rowGrid,
        selected && 'bg-[#F4F4F5]',
      )}
    >
      <button type="button" onClick={onSelectProject} className="min-w-0 pr-1 text-left">
        <div className="truncate text-[14px] font-medium leading-5 tracking-[-0.01em] text-[#18181B]">
          {project.name}
        </div>
        <div className="mt-1.5 flex flex-nowrap items-center gap-1 overflow-hidden">
          <span className="shrink-0 text-[12px] leading-[18px] text-[#71717A]">{project.region}</span>
          <ProgressIndicator value={project.progress} compact className="ml-0.5" />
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
            const tone = railNodeTone(st, isCurrent && !st.skipped, project)
            return (
              <div key={stage.id} className="relative flex min-w-0 flex-col items-center">
                {index > 0 ? (
                  <span
                    className={cn(
                      'absolute top-[7px] right-1/2 left-[-50%] h-px',
                      connectorClass(project, index, currentIdx),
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
                  isCurrent={isCurrent && !st.skipped}
                  selected={selectedStageId === stage.id}
                  nextStep={isCurrent ? project.nextStep : undefined}
                  deadline={st.deadline || (isCurrent ? project.deadline : undefined)}
                  onClick={() => {
                    if (!concept05CanOpenStage(stage.id)) return
                    onSelectStage(stage.id)
                  }}
                />
                {st.skipped ? (
                  <div className="absolute top-[22px] z-[1] w-full text-center text-[10px] font-medium leading-tight text-[#18181B]">
                    跳过
                  </div>
                ) : stage.id === 'terminal' ? (
                  terminalBizSubmitted ? (
                    <div className="absolute top-[22px] z-[1] w-full text-center text-[10px] font-medium leading-tight text-[#18181B]">
                      已提交
                    </div>
                  ) : null
                ) : stage.id === 'contract' ? (
                  contractEndedLabel ? (
                    <div className="absolute top-[22px] z-[1] w-full text-center text-[10px] font-medium leading-tight text-[#18181B]">
                      {contractEndedLabel}
                    </div>
                  ) : contractSubmittedForRole ? (
                    <div className="absolute top-[22px] z-[1] w-full text-center text-[10px] font-medium leading-tight text-[#18181B]">
                      已提交
                    </div>
                  ) : null
                ) : isCurrent && restingLabel ? (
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
  tone: RailTone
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
          aria-label={`${projectName} · ${stageName} · ${stage.skipped ? '跳过' : stage.status}`}
        >
          <span
            className={cn(
              'block rounded-full border-[1.5px]',
              isCurrent ? 'h-4 w-4' : 'h-3 w-3',
              tone === 'done' && 'border-[#166534] bg-[#166534]',
              tone === 'current' && 'border-[#166534] bg-white ring-2 ring-[#166534]/25',
              tone === 'todo' && 'border-[#D4D4D8] bg-card',
              tone === 'skipped' && 'border border-dashed border-[#EA580C] bg-white',
              tone === 'returned' && 'border-[#DC2626] bg-card',
              tone === 'blocked' && 'rounded-[2px] border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]',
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
  const remaining = concept05ShowsDeadlines()
    ? remainingDaysLabel(extras.deadline || stage.deadline)
    : null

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
    const owner = stage.owner || stage.pendingWith
    if (owner) lines.push(`当前责任方：${owner}`)
    if (extras.nextStep) lines.push(extras.nextStep)
    if (remaining) lines.push(remaining)
    return { title, lines }
  }

  // 进行中 / 等待反馈 / 待审批
  const lines: string[] = []
  if (stage.progressLabel) lines.push(stage.progressLabel)
  const pending = stage.owner || stage.pendingWith
  if (pending) lines.push(`等待${pending}`)
  if (remaining) lines.push(remaining)
  return { title, lines }
}
