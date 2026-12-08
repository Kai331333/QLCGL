import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import type { Project, ProjectStage, StageId } from '@/data/types'
import { STAGES, getStage } from '@/data/stages'
import {
  getAgreementWorkspace,
  PAYMENT_SUMMARY,
  readonlyTooltip,
  stageAccess,
  type AgreementDocVersion,
  type AgreementTask,
} from '@/data/projectWorkspace'
import { cn } from '@/lib/utils'
import { Check } from '@/icons/lucide'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { OwnerContact } from '@/concepts/concept05/contacts/OwnerContact'
import {
  concept05CanOpenStage,
  concept05ShowsDeadlines,
} from '@/concepts/concept05/roleJourney/permissions'
import {
  isReturnDestination,
  workspaceSegmentClass,
} from '@/concepts/concept05/home/layoutA/lifecycleRailVisual'

/** Task → left-panel section mapping (Layout A agreement canvas). */
const TASK_FOCUS_SECTION: Record<string, 'prerequisites' | 'versions' | 'entity'> = {
  t1: 'entity',
  t2: 'versions',
  t3: 'prerequisites',
  t4: 'prerequisites',
}

function scrollSectionIntoContainer(
  container: HTMLElement | null,
  section: HTMLElement | null,
) {
  if (!container || !section) return
  const cRect = container.getBoundingClientRect()
  const sRect = section.getBoundingClientRect()
  const top = container.scrollTop + (sRect.top - cRect.top) - 8
  container.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
}

function ContextualAction({
  label,
  onClick,
  disabled,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onClick}>
      {label}
    </Button>
  )
}

export function ReadonlyMark({ stageId }: { stageId: StageId }) {
  if (stageAccess(stageId) === 'edit') return null
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex cursor-default items-center rounded px-1 py-0.5 text-[10px] font-medium text-[#71717A]">
          只读
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6} collisionPadding={12} className="p-0">
        <div className="max-w-[220px] rounded-md border border-[#E4E4E7] bg-white px-2.5 py-2 text-[11px] text-[#52525B] shadow-sm">
          {readonlyTooltip(stageId)}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">{children}</div>
  )
}

export function MetaRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-[13px] font-medium text-[#18181B]">{value}</div>
    </div>
  )
}

export function StageStatusLine({ stage }: { stage: ProjectStage }) {
  return (
    <span className="text-[12px] text-muted-foreground">
      {stage.status}
      {stage.progressLabel ? ` · ${stage.progressLabel}` : ''}
    </span>
  )
}

/** Read-only stage canvas — viewable content, no edit controls. */
export function StageReadPanel({
  project,
  stageId,
  onRequestInfo,
}: {
  project: Project
  stageId: StageId
  onRequestInfo?: () => void
}) {
  const meta = getStage(stageId)
  const stage = project.stages.find((s) => s.id === stageId)!
  const done = Number(stage.metrics?.feedbackDone ?? 0)
  const total = Number(stage.metrics?.feedbackTotal ?? 0)
  const waiting = Number(stage.metrics?.waiting ?? 0)
  const incomplete = Number(stage.metrics?.incomplete ?? 0)

  if (stageId === 'payment') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-[#18181B]">{meta.name}</h2>
          <ReadonlyMark stageId={stageId} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <MetaRow label="支付频率" value={PAYMENT_SUMMARY.frequency} />
          <MetaRow label="计划周期" value={PAYMENT_SUMMARY.plannedCycle} />
          <MetaRow label="负责团队" value={PAYMENT_SUMMARY.owner} />
          <MetaRow label="状态" value={PAYMENT_SUMMARY.status} />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#18181B]">{meta.name}</h2>
          <StageStatusLine stage={stage} />
        </div>
        <ReadonlyMark stageId={stageId} />
      </div>

      {stageId === 'terminal' && total > 0 ? (
        <section className="border border-border bg-[#fafafa] px-3 py-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[22px] font-semibold tabular-nums tracking-tight">
                {done} <span className="text-[13px] font-medium text-muted-foreground">/ {total}</span>
              </div>
              <div className="text-[12px] text-muted-foreground">医院已反馈</div>
            </div>
            <div className="text-right text-[12px] text-muted-foreground">
              <div>{waiting} 家等待中</div>
              <div>{incomplete} 家资料不完整</div>
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden bg-[#E4E4E7]">
            <div
              className="h-full bg-[#181818]"
              style={{ width: `${Math.round((done / total) * 100)}%` }}
            />
          </div>
        </section>
      ) : stage.progressLabel ? (
        <div className="border border-border px-3 py-2.5 text-[13px] font-medium">{stage.progressLabel}</div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <MetaRow
          label="阶段负责人"
          value={
            <OwnerContact
              name={stage.owner || stage.pendingWith || project.pendingWith || '—'}
            />
          }
        />
        <MetaRow label="状态" value={stage.status} />
        {stage.dwellDays != null ? <MetaRow label="阶段停留" value={`${stage.dwellDays} 天`} /> : null}
        {concept05ShowsDeadlines() && stage.deadline ? (
          <MetaRow label="节点" value={stage.deadline} />
        ) : null}
      </div>

      {stage.blocker ? (
        <p className="border border-border bg-[#f1f1ef] px-3 py-2 text-[12px] leading-relaxed">
          {stage.blocker}
        </p>
      ) : stage.notes ? (
        <p className="text-[12px] leading-relaxed text-muted-foreground">{stage.notes}</p>
      ) : null}

      <section>
        <SectionLabel>相关摘要</SectionLabel>
        <ul className="space-y-1.5 text-[12px] text-[#3F3F46]">
          <li>结果 / 进度可查看，不可直接改写业务数据</li>
          <li>如缺材料，可向阶段负责人请求补充</li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onRequestInfo}>
          请求补充
        </Button>
      </div>
    </div>
  )
}

/** Editable agreement-signing workspace — shared across layouts. */
export function AgreementPanel({
  projectId,
  selectedVersionId,
  onSelectVersion,
  selectedTaskId,
  onSelectTask,
  onAction,
  presentation = 'full',
  scrollParentRef,
}: {
  projectId: string
  selectedVersionId: string | null
  onSelectVersion: (id: string) => void
  selectedTaskId: string | null
  onSelectTask: (id: string) => void
  onAction: (actionId: string) => void
  /** `canvas` = Layout A left panel (no task list; contextual actions). */
  presentation?: 'full' | 'canvas'
  scrollParentRef?: RefObject<HTMLElement | null>
}) {
  const data = getAgreementWorkspace(projectId)
  const activeVersion =
    data.versions.find((v) => v.id === selectedVersionId) ?? data.versions[1] ?? data.versions[0]
  const isCanvas = presentation === 'canvas'
  const actionById = (id: string) => data.primaryActions.find((a) => a.id === id)
  const completeAction = actionById('complete')
  const prerequisitesRef = useRef<HTMLElement>(null)
  const versionsRef = useRef<HTMLElement>(null)
  const entityRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!isCanvas || !selectedTaskId) return
    const key = TASK_FOCUS_SECTION[selectedTaskId]
    if (!key) return
    const section =
      key === 'prerequisites'
        ? prerequisitesRef.current
        : key === 'versions'
          ? versionsRef.current
          : entityRef.current
    scrollSectionIntoContainer(scrollParentRef?.current ?? null, section)
  }, [isCanvas, selectedTaskId, scrollParentRef])

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#18181B]">协议签署</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            状态 {data.status} · 当前项目仍在上游阶段，可先完成准备工作
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isCanvas && completeAction?.enabled ? (
            <ContextualAction label={completeAction.label} onClick={() => onAction('complete')} />
          ) : null}
          <span className="rounded bg-[#181818] px-1.5 py-0.5 text-[10px] font-medium text-white">
            可编辑
          </span>
        </div>
      </div>

      <section ref={prerequisitesRef}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">前置条件</div>
          {isCanvas ? (
            <ContextualAction
              label="请求补充材料"
              onClick={() => onAction('request-info')}
              disabled={!actionById('request-info')?.enabled}
            />
          ) : null}
        </div>
        <ul className="divide-y divide-border border border-border">
          {data.prerequisites.map((p) => (
            <li key={p.id} className="flex items-start justify-between gap-3 px-3 py-2">
              <div>
                <div className="text-[13px] font-medium">{p.label}</div>
                <div className="text-[11px] text-muted-foreground">{p.detail}</div>
              </div>
              <span
                className={cn(
                  'shrink-0 text-[11px] font-medium',
                  p.met ? 'text-[#3F6B4C]' : 'text-[#8A6A3C]',
                )}
              >
                {p.met ? '已满足' : '未满足'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section ref={versionsRef}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">协议版本</div>
          {isCanvas ? (
            <ContextualAction
              label="上传协议版本"
              onClick={() => onAction('upload')}
              disabled={!actionById('upload')?.enabled}
            />
          ) : null}
        </div>
        <ul className="space-y-1">
          {data.versions.map((v) => (
            <VersionRow
              key={v.id}
              version={v}
              selected={activeVersion?.id === v.id}
              onSelect={() => onSelectVersion(v.id)}
            />
          ))}
        </ul>
        {activeVersion ? (
          <p className="mt-2 text-[11px] text-muted-foreground">
            已选 {activeVersion.name} {activeVersion.version} · {activeVersion.reviewStatus}
          </p>
        ) : null}
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div ref={entityRef} className="border border-border px-3 py-2.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">签署主体</div>
            {isCanvas ? (
              <ContextualAction
                label="确认签署主体"
                onClick={() => onAction('confirm-entity')}
                disabled={!actionById('confirm-entity')?.enabled}
              />
            ) : null}
          </div>
          <div className="text-[13px] font-medium">{data.entity.name}</div>
          <div className="mt-1 text-[11px] text-muted-foreground">
            授权代表 {data.entity.representative}
          </div>
          <div className="mt-1 text-[11px] font-medium">{data.entity.status}</div>
        </div>
        <div className="border border-border px-3 py-2.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">评审状态</div>
            {isCanvas ? (
              <ContextualAction
                label="发起法务确认"
                onClick={() => onAction('legal-review')}
                disabled={!actionById('legal-review')?.enabled}
              />
            ) : null}
          </div>
          <ul className="space-y-1">
            {data.reviews.map((r) => (
              <li key={r.party} className="flex justify-between text-[12px]">
                <span>{r.party}</span>
                <span className="text-muted-foreground">{r.status}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {!isCanvas ? (
        <>
          <section>
            <SectionLabel>我的任务</SectionLabel>
            <ul className="space-y-1">
              {data.tasks.map((t) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  selected={selectedTaskId === t.id}
                  onSelect={() => onSelectTask(t.id)}
                />
              ))}
            </ul>
          </section>

          <div className="flex flex-wrap gap-2">
            {data.primaryActions.map((a) => (
              <Button
                key={a.id}
                type="button"
                size="sm"
                variant={a.enabled ? 'default' : 'outline'}
                disabled={!a.enabled}
                onClick={() => onAction(a.id)}
              >
                {a.label}
              </Button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}

function VersionRow({
  version,
  selected,
  onSelect,
}: {
  version: AgreementDocVersion
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full items-center justify-between gap-3 border px-3 py-2 text-left transition-colors',
        selected ? 'border-[#181818] bg-[#f1f1ef]' : 'border-border hover:bg-[#fafafa]',
      )}
    >
      <div>
        <div className="text-[13px] font-medium">
          {version.name} {version.version}
        </div>
        <div className="text-[11px] text-muted-foreground">
          {version.uploader} · {version.updatedAt}
        </div>
      </div>
      <span className="text-[11px] text-muted-foreground">{version.reviewStatus}</span>
    </button>
  )
}

function TaskRow({
  task,
  selected,
  onSelect,
}: {
  task: AgreementTask
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full items-center justify-between gap-3 border px-3 py-2 text-left',
        selected ? 'border-[#181818] bg-[#f1f1ef]' : 'border-border hover:bg-[#fafafa]',
      )}
    >
      <span className="text-[13px] font-medium">{task.title}</span>
      <span className="text-[11px] text-muted-foreground">
        {task.status}
        {task.due ? ` · ${task.due}` : ''}
      </span>
    </button>
  )
}

export function ActivityRail({ project }: { project: Project }) {
  return (
    <section>
      <SectionLabel>最近动态</SectionLabel>
      <ul className="space-y-2.5">
        {project.recentActivity.map((a) => (
          <li key={a.title + a.meta}>
            <div className="text-[12px] font-medium">{a.title}</div>
            <div className="text-[11px] text-muted-foreground">{a.meta}</div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function MyWorkRail({
  projectId,
  selectedTaskId,
  onSelectTask,
}: {
  projectId: string
  selectedTaskId: string | null
  onSelectTask: (id: string) => void
}) {
  const tasks = getAgreementWorkspace(projectId).tasks
  return (
    <section>
      <SectionLabel>我的协议工作</SectionLabel>
      <ul className="space-y-1">
        {tasks.map((t) => (
          <TaskRow
            key={t.id}
            task={t}
            selected={selectedTaskId === t.id}
            onSelect={() => onSelectTask(t.id)}
          />
        ))}
      </ul>
    </section>
  )
}

export function LifecycleRail({
  project,
  selectedStageId,
  onSelect,
  compact,
}: {
  project: Project
  selectedStageId: StageId
  onSelect: (id: StageId) => void
  compact?: boolean
}) {
  const currentIdx = STAGES.findIndex((s) => s.id === project.currentStageId)

  // Layout B keeps the compact card grid. Layout A uses the stepper below.
  if (compact) {
    return (
      <div className="grid grid-cols-7 gap-1">
        {STAGES.map((s, i) => {
          const st = project.stages.find((x) => x.id === s.id)!
          const selected = selectedStageId === s.id
          const isCurrent = project.currentStageId === s.id && !st.skipped
          const returnedDest = isReturnDestination(project, s.id)
          return (
            <button
              key={s.id}
              type="button"
              disabled={!concept05CanOpenStage(s.id)}
              onClick={() => {
                if (!concept05CanOpenStage(s.id)) return
                onSelect(s.id)
              }}
              className={cn(
                'relative min-w-0 border px-1.5 py-2 text-left transition-colors',
                selected ? 'border-[#181818] bg-[#f1f1ef]' : 'border-border bg-white hover:bg-[#fafafa]',
                !concept05CanOpenStage(s.id) && 'cursor-default opacity-60 hover:bg-white',
              )}
            >
              <div className="flex items-center gap-1">
                <span
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    st.skipped
                      ? 'border border-dashed border-[#EA580C] bg-white'
                      : returnedDest
                        ? 'rounded-[1px] border border-[#DC2626] bg-[#FEF2F2]'
                        : isCurrent
                          ? 'border border-[#E20044] bg-white'
                          : st.status === '已完成'
                            ? 'bg-[#002D54]'
                            : 'bg-[#D7DCE2]',
                  )}
                />
                <span className="truncate text-[11px] font-medium">{s.short}</span>
              </div>
              <div
                className={cn(
                  'mt-1 truncate text-[10px]',
                  st.skipped ? 'text-[#18181B]' : 'text-muted-foreground',
                )}
              >
                {st.skipped ? '跳过' : st.status}
              </div>
              {isCurrent ? (
                <div className="mt-1 text-[10px] font-medium text-[#18181B]">当前</div>
              ) : null}
            </button>
          )
        })}
      </div>
    )
  }

  /** Layout A — horizontal lifecycle nav (no ownership marks on this rail). */
  return (
    <nav aria-label="项目生命周期阶段" className="w-full">
      <ol className="flex w-full items-start">
        {STAGES.map((s, i) => {
          const st = project.stages.find((item) => item.id === s.id)
          const skipped = Boolean(st?.skipped)
          const selected = selectedStageId === s.id
          const isActual = i === currentIdx && !skipped
          const completed = Boolean(st && !skipped && st.status === '已完成')
          const returnedDest = isReturnDestination(project, s.id)
          const returnedSource = st?.status === '已退回' && !isActual && !returnedDest

          return (
            <li key={s.id} className="min-w-0 flex-1">
              <button
                type="button"
                disabled={!concept05CanOpenStage(s.id)}
                onClick={() => {
                  if (!concept05CanOpenStage(s.id)) return
                  onSelect(s.id)
                }}
                aria-current={isActual ? 'step' : undefined}
                aria-pressed={selected}
                title={
                  !concept05CanOpenStage(s.id) ? '当前角色不可进入该节点' : undefined
                }
                className={cn(
                  'group flex w-full flex-col items-center justify-start gap-1.5 px-0.5 py-1',
                  'transition-[color,transform] duration-150 ease-out',
                  'active:scale-[0.97]',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A69BD]/30 focus-visible:ring-offset-1',
                  !concept05CanOpenStage(s.id) && 'cursor-default opacity-50 active:scale-100',
                )}
              >
                <span className="flex h-[22px] w-full items-center" aria-hidden>
                  <span
                    className={cn(
                      'h-[2px] min-w-0 flex-1 transition-colors duration-200 ease-out',
                      workspaceSegmentClass(project, i, 'left', currentIdx, 'signal'),
                    )}
                  />
                  {returnedDest ? (
                    <span className="relative z-[1] flex size-[14px] shrink-0 items-center justify-center rounded-[3px] border border-[#DC2626] bg-[#FEF2F2] text-[9px] font-bold leading-none text-[#DC2626]">
                      !
                    </span>
                  ) : isActual ? (
                    <span className="relative z-[1] flex size-[22px] shrink-0 items-center justify-center rounded-full bg-[#4A69BD]/18">
                      <span className="flex size-[14px] items-center justify-center rounded-full bg-[#4A69BD]">
                        <span className="block size-[5px] rounded-full bg-white" />
                      </span>
                    </span>
                  ) : skipped ? (
                    <span className="relative z-[1] block size-[14px] shrink-0 rounded-full border border-dashed border-[#EA580C] bg-white" />
                  ) : returnedSource ? (
                    <span className="relative z-[1] block size-[14px] shrink-0 rounded-full border-[1.5px] border-[#DC2626] bg-white" />
                  ) : completed ? (
                    <span className="relative z-[1] flex size-[14px] shrink-0 items-center justify-center rounded-full bg-[#82AD24]">
                      <Check size={9} strokeWidth={3} className="text-white" aria-hidden />
                    </span>
                  ) : (
                    <span className="relative z-[1] block size-[14px] shrink-0 rounded-full border-[1.5px] border-[#D1D1D1] bg-white" />
                  )}
                  <span
                    className={cn(
                      'h-[2px] min-w-0 flex-1 transition-colors duration-200 ease-out',
                      workspaceSegmentClass(project, i, 'right', currentIdx, 'signal'),
                    )}
                  />
                </span>

                <span
                  className={cn(
                    'max-w-full px-0.5 text-center text-[11px] leading-[13px]',
                    'transition-colors duration-150 ease-out',
                    selected
                      ? 'font-semibold text-[#4A69BD]'
                      : isActual
                        ? 'font-medium text-[#4A69BD]'
                        : 'font-medium text-[#71717A] group-hover:text-[#4A69BD]',
                  )}
                >
                  {s.name}
                  {skipped ? (
                    <span className="mt-0.5 block text-[10px] text-[#18181B]">跳过</span>
                  ) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function ToastBanner({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  if (!message) return null
  return (
    <div className="flex items-center justify-between gap-3 border border-border bg-[#f1f1ef] px-3 py-2 text-[12px]">
      <span>{message}</span>
      <button type="button" className="text-muted-foreground hover:text-foreground" onClick={onDismiss}>
        关闭
      </button>
    </div>
  )
}

export function useWorkspaceActions() {
  const [message, setMessage] = useState<string | null>(null)
  const [versionId, setVersionId] = useState<string | null>('v2')
  const [taskId, setTaskId] = useState<string | null>('t1')

  const onAction = (actionId: string) => {
    const labels: Record<string, string> = {
      upload: '已模拟：打开上传协议版本（原型）',
      'confirm-entity': '已模拟：标记签署主体待确认流程',
      'legal-review': '已模拟：已发起法务确认请求',
      'request-info': '已模拟：已向阶段负责人发送补充请求',
      'view-draft': '已模拟：打开协议草稿预览（原型）',
      'request-sign-info': '已模拟：已请求补充签署信息',
      complete: '前置条件未满足，无法完成签署',
      contact: '已模拟：已提醒阶段负责人',
    }
    setMessage(labels[actionId] ?? '已记录操作（原型）')
  }

  return {
    message,
    dismiss: () => setMessage(null),
    versionId,
    setVersionId,
    taskId,
    setTaskId,
    onAction,
    requestInfo: () => onAction('request-info'),
  }
}

export function StageWorkspaceBody({
  project,
  stageId,
  actions,
  agreementPresentation = 'full',
  scrollParentRef,
}: {
  project: Project
  stageId: StageId
  actions: ReturnType<typeof useWorkspaceActions>
  agreementPresentation?: 'full' | 'canvas'
  scrollParentRef?: RefObject<HTMLElement | null>
}) {
  if (stageAccess(stageId) === 'edit') {
    return (
      <AgreementPanel
        projectId={project.id}
        selectedVersionId={actions.versionId}
        onSelectVersion={actions.setVersionId}
        selectedTaskId={actions.taskId}
        onSelectTask={actions.setTaskId}
        onAction={actions.onAction}
        presentation={agreementPresentation}
        scrollParentRef={scrollParentRef}
      />
    )
  }
  return (
    <StageReadPanel project={project} stageId={stageId} onRequestInfo={actions.requestInfo} />
  )
}
