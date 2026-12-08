import { useNavigate } from 'react-router-dom'
import { Check } from '@/icons/lucide'
import { STAGES } from '@/data/stages'
import type { Project, ProjectStage, StageId } from '@/data/types'
import { formatDeadline, cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import {
  concept05CanOpenStage,
  concept05ShowsDeadlines,
} from '@/concepts/concept05/roleJourney/permissions'
import {
  isMyOwnedStage,
  resolveStagePendingWith,
  stageHeaderLabelForRole,
} from '@/concepts/concept05/roleJourney/stageOwnership'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { LifecycleSortHeader } from '@/concepts/concept05/portfolio/LifecycleSortMenu'
import { DEFAULT_LIFECYCLE_SORT } from '@/concepts/concept05/portfolio/sortPortfolioProjects'
import { useDemandBucket } from '@/concepts/concept05/roleJourney/projectStore'
import { useLayoutA } from './LayoutAContext'
import {
  connectorClass,
  nodeTone,
  type RailTone,
} from './lifecycleRailVisual'
import { LifecycleTooltipPanel, ProgressIndicator } from './primitives'
import {
  cycleSortDir,
  SortableColumnHeader,
} from './SortableColumnHeader'
import { a04 } from './tokens'

/** Project workspace URL — same pattern as openTask / ContextDetailDrawer footer. */
function projectWorkspaceHref(projectId: string, stageId: StageId) {
  return `/concept-05/projects/${projectId}?stage=${stageId}`
}

/** Single resting label under the current node — same as PortfolioLifecycleView. */
function restingStageLabel(stage: ProjectStage): string | null {
  if (stage.status === '已退回') {
    if (stage.progressLabel) return stage.progressLabel.split('·')[0].trim()
    return '审批退回'
  }
  return stage.progressLabel ?? null
}

function milestoneIdForStage(project: Project, stageId: StageId): string | null {
  return project.milestones.find((m) => m.stageId === stageId)?.id ?? null
}

export function LayoutALifecycleRow({ project }: { project: Project }) {
  const navigate = useNavigate()
  const {
    selectedProjectId,
    selectedStageId,
    drawerOpen,
    hoveredRelation,
    setHoveredRelation,
  } = useLayoutA()
  // Drawer highlight still reacts if ContextDetailDrawer is opened elsewhere
  // (openProject / openStage preserved in LayoutAContext for later / other views).
  const selected = drawerOpen && selectedProjectId === project.id
  const role = useConcept05Role()
  const bucket = useDemandBucket(project.id)
  const currentIdx = STAGES.findIndex((s) => s.id === project.currentStageId)
  const currentStage = project.stages.find((s) => s.id === project.currentStageId)!
  const restingLabel = restingStageLabel(currentStage)
  // 「已提交」under 终端 / 协议签署 is per-role — 王悦提交 ≠ 蘑菇提交.
  const terminalBizSubmitted =
    role.id === 'regional_commerce' && Boolean(bucket.meta?.terminalBizFeedbackLocked)
  const paymentSkipped = Boolean(project.stages.find((s) => s.id === 'payment')?.skipped)
  const projectEnded = Boolean(bucket.meta?.ended)
  // 跳过返利 + 项目结束后，协议签署小字统一为「项目结束」（替换已提交）.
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

  const linked = !!hoveredRelation && hoveredRelation.projectId === project.id

  return (
    <div
      data-project-id={project.id}
      className={cn(
        'group relative grid w-full items-center gap-2 border-b py-2 transition-colors duration-150',
        a04.border,
        'hover:bg-[#F4F7F9]',
        (selected || linked) && 'bg-[#E8EEF4]',
      )}
      style={{ gridTemplateColumns: 'minmax(156px, 176px) minmax(0, 1fr)' }}
    >
      <button
        type="button"
        onClick={() => {
          navigate(projectWorkspaceHref(project.id, project.currentStageId))
        }}
        className="min-w-0 pr-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002D54]/25 focus-visible:ring-offset-1"
      >
        <div className={cn('truncate', a04.itemTitle)}>{project.name}</div>
        <div className="mt-1.5 flex flex-nowrap items-center gap-1 overflow-hidden">
          <span className={cn('shrink-0', a04.meta)}>{project.region}</span>
          <ProgressIndicator value={project.progress} compact className="ml-0.5" />
        </div>
      </button>

      {/* Portfolio Lifecycle Rail — match style sheet: green check / blue current / gray todo */}
      <div className="relative min-w-0 pt-1.5 pb-6">
        <div className="relative grid min-w-0 grid-cols-7">
          {STAGES.map((stage, index) => {
            const st = project.stages.find((s) => s.id === stage.id)!
            const isCurrent = project.currentStageId === stage.id
            const tone = nodeTone(st, isCurrent && !st.skipped, project)
            const stageSelected = selected && selectedStageId === stage.id
            const stageLinked =
              linked && !!hoveredRelation?.stageId && hoveredRelation.stageId === stage.id
            return (
              <div key={stage.id} className="relative flex min-w-0 flex-col items-center">
                {index > 0 ? (
                  <span
                    className={cn(
                      'absolute top-[11px] right-1/2 left-[-50%] h-[2px]',
                      connectorClass(project, index, currentIdx, 'signal'),
                    )}
                    aria-hidden
                  />
                ) : null}
                <StageNode
                  project={project}
                  stageName={stage.name}
                  stage={st}
                  tone={tone}
                  isCurrent={isCurrent && !st.skipped}
                  selected={stageSelected}
                  linked={stageLinked}
                  onClick={() => {
                    if (!concept05CanOpenStage(stage.id)) return
                    navigate(projectWorkspaceHref(project.id, stage.id))
                  }}
                  onHoverStart={() => {
                    const mid = milestoneIdForStage(project, stage.id)
                    setHoveredRelation({
                      projectId: project.id,
                      stageId: stage.id,
                      milestoneId: mid ?? `stage:${project.id}:${stage.id}`,
                    })
                  }}
                  onHoverEnd={() => setHoveredRelation(null)}
                />
                {st.skipped ? (
                  <div className="absolute top-[26px] z-[1] w-full px-0.5 text-center text-[10px] font-medium leading-[1.25] text-[#002D54]">
                    跳过
                  </div>
                ) : stage.id === 'terminal' ? (
                  terminalBizSubmitted ? (
                    <div className="absolute top-[26px] z-[1] w-full px-0.5 text-center text-[10px] font-medium leading-[1.25] text-[#002D54]">
                      已提交
                    </div>
                  ) : null
                ) : stage.id === 'contract' ? (
                  contractEndedLabel ? (
                    <div className="absolute top-[26px] z-[1] w-full px-0.5 text-center text-[10px] font-medium leading-[1.25] text-[#002D54]">
                      {contractEndedLabel}
                    </div>
                  ) : contractSubmittedForRole ? (
                    <div className="absolute top-[26px] z-[1] w-full px-0.5 text-center text-[10px] font-medium leading-[1.25] text-[#002D54]">
                      已提交
                    </div>
                  ) : null
                ) : isCurrent && restingLabel ? (
                  <div className="absolute top-[26px] z-[1] w-[min(168%,148px)] max-w-[148px] px-0.5 text-center">
                    <div
                      className="mt-0.5 text-[10px] font-medium leading-[1.25] text-[#4A69BD] line-clamp-2 break-words"
                      title={restingLabel}
                    >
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

/** Exact match to style sheet: done=green+✓, current=blue+white dot+halo, todo=gray ring. */
function StageNode({
  project,
  stageName,
  stage,
  tone,
  isCurrent,
  selected,
  linked,
  onClick,
  onHoverStart,
  onHoverEnd,
}: {
  project: Project
  stageName: string
  stage: ProjectStage
  tone: RailTone
  isCurrent: boolean
  selected: boolean
  linked?: boolean
  onClick: () => void
  onHoverStart: () => void
  onHoverEnd: () => void
}) {
  const showDeadline = concept05ShowsDeadlines()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onClick()
          }}
          onMouseEnter={onHoverStart}
          onMouseLeave={onHoverEnd}
          className="relative z-[2] flex h-6 w-6 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A69BD]/35"
          aria-label={`${project.name} · ${stageName} · ${stage.skipped ? '跳过' : stage.status}`}
        >
          {tone === 'current' || isCurrent ? (
            <span
              className={cn(
                'relative flex size-[22px] items-center justify-center rounded-full bg-[#4A69BD]/18',
                (selected || linked) && 'outline outline-1 outline-offset-1 outline-[#4A69BD]',
              )}
            >
              <span className="flex size-[14px] items-center justify-center rounded-full bg-[#4A69BD]">
                <span className="block size-[5px] rounded-full bg-white" />
              </span>
            </span>
          ) : tone === 'done' ? (
            <span
              className={cn(
                'flex size-[14px] items-center justify-center rounded-full bg-[#82AD24]',
                (selected || linked) && 'outline outline-1 outline-offset-1 outline-[#4A69BD]',
              )}
            >
              <Check size={9} strokeWidth={3} className="text-white" aria-hidden />
            </span>
          ) : tone === 'blocked' ? (
            <span className="flex size-[14px] items-center justify-center rounded-[3px] border border-[#DC2626] bg-[#FEF2F2] text-[9px] font-bold leading-none text-[#DC2626]">
              !
            </span>
          ) : tone === 'skipped' ? (
            <span className="block size-[14px] rounded-full border border-dashed border-[#EA580C] bg-white" />
          ) : tone === 'returned' ? (
            <span className="block size-[14px] rounded-full border-[1.5px] border-[#DC2626] bg-white" />
          ) : (
            <span
              className={cn(
                'block size-[14px] rounded-full border-[1.5px] border-[#D1D1D1] bg-white',
                (selected || linked) && 'outline outline-1 outline-offset-1 outline-[#4A69BD]',
              )}
            />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={9} collisionPadding={14} className="p-0">
        <LifecycleTooltipPanel
          stageName={stageName}
          status={stage.status}
          metric={stage.progressLabel}
          pendingWith={resolveStagePendingWith(stage, project)}
          showDeadline={showDeadline}
          deadline={
            showDeadline && stage.deadline ? formatDeadline(stage.deadline) : undefined
          }
          dwellDays={stage.dwellDays}
        />
      </TooltipContent>
    </Tooltip>
  )
}

export function LayoutAStageHeader() {
  const { lifecycleSort, setLifecycleSort } = useConcept05()
  useConcept05Role()

  return (
    <div className={cn('relative border-b pb-2', a04.border)}>
      <div
        className="relative grid gap-2"
        style={{ gridTemplateColumns: 'minmax(156px, 176px) minmax(0, 1fr)' }}
      >
        <div className="flex items-center py-1">
          <LifecycleSortHeader sort={lifecycleSort} onChange={setLifecycleSort} />
        </div>
        <div className="relative grid grid-cols-7 py-1">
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
                    mine && !active && 'font-semibold text-[#002D54]',
                    active && 'font-semibold text-[#E20044]',
                  )}
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
