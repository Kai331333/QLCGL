import { Link } from 'react-router-dom'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { getProjectStage } from '@/data/projects'
import { getStage } from '@/data/stages'
import type { WorkItem } from '@/data/workItems'
import { getConcept05Project } from '@/concepts/concept05/roleJourney/projectStore'
import { getConcept05WorkItems } from '@/concepts/concept05/roleJourney/workItems'
import type { Project, ProjectStage, StageId } from '@/data/types'
import { formatDeadline, cn } from '@/lib/utils'
import { OwnerContact } from '@/concepts/concept05/contacts/OwnerContact'
import { concept05ShowsDeadlines } from '@/concepts/concept05/roleJourney/permissions'
import { resolveStagePendingWith } from '@/concepts/concept05/roleJourney/stageOwnership'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { useLayoutA } from './LayoutAContext'
import { DeadlineBadge } from './primitives'
import { a04 } from './tokens'
import type { ReactNode } from 'react'

function projectWorkItems(projectId: string): WorkItem[] {
  return [
    ...getConcept05WorkItems('mine'),
    ...getConcept05WorkItems('waiting'),
    ...getConcept05WorkItems('approaching'),
  ].filter((w) => w.projectId === projectId)
}

function deadlineLabel(item: WorkItem) {
  const raw = (item.deadline || '').trim()
  if (!raw || raw === '—') {
    if (item.dateLabel) return { label: item.dateLabel, urgency: 'later' as const }
    return { label: '', urgency: 'neutral' as const }
  }
  if (raw.includes('今天')) return { label: '今天', urgency: 'today' as const }
  if (raw.includes('明天')) return { label: '明天', urgency: 'soon' as const }
  if (item.dateLabel) return { label: item.dateLabel, urgency: 'later' as const }
  if (raw.includes('本周')) return { label: '本周', urgency: 'later' as const }
  return { label: raw.slice(0, 8), urgency: 'neutral' as const }
}

/**
 * Unified Project Context Drawer.
 * Entry point (stage / task / milestone / project) only changes focus — not IA.
 */
export function ContextDetailDrawer() {
  const {
    drawerOpen,
    mode,
    selectedProjectId,
    selectedStageId,
    selectedTaskId,
    selectedMilestoneId,
    closeDrawer,
  } = useLayoutA()

  const project = selectedProjectId ? getConcept05Project(selectedProjectId) : undefined
  const tasks = project ? projectWorkItems(project.id) : []
  const focusTaskId = mode === 'task' ? selectedTaskId : null
  const stageId =
    selectedStageId ??
    tasks.find((t) => t.id === selectedTaskId)?.stageId ??
    project?.currentStageId
  const stage = project && stageId ? getProjectStage(project, stageId) : undefined
  const stageMeta = stageId ? getStage(stageId) : undefined

  // Preserve the drawer-focused stage into Workspace (never drop to role default).
  const footerHref = project
    ? stageId
      ? `/concept-05/projects/${project.id}?stage=${stageId}`
      : `/concept-05/projects/${project.id}?stage=${project.currentStageId}`
    : '/concept-05/projects'

  return (
    <Sheet
      open={drawerOpen}
      onOpenChange={(next) => {
        if (!next) closeDrawer()
      }}
    >
      <SheetContent
        className={cn(
          'w-[min(540px,42vw)] min-w-[460px] max-w-[560px] border-l border-[#E4E4E7] bg-white',
        )}
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          const title = (e.currentTarget as HTMLElement).querySelector<HTMLElement>(
            '[data-c05-drawer-title]',
          )
          title?.focus()
        }}
      >
        {!project || !stage || !stageMeta || !stageId ? null : (
          <>
            <SheetHeader className="space-y-2 border-b border-[#E4E4E7] px-5 pt-5 pb-4">
              <SheetTitle
                data-c05-drawer-title
                tabIndex={-1}
                className="pr-8 text-[16px] leading-6 font-semibold tracking-[-0.015em] text-[#18181B] outline-none"
              >
                {project.name}
              </SheetTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusChip status={stage.status} />
              </div>
              <SheetDescription className={cn(a04.meta, 'mt-1')}>
                {project.region}
                <span className="mx-1.5 text-[#E4E4E7]">·</span>
                {stageMeta.name}
                <span className="mx-1.5 text-[#E4E4E7]">·</span>
                <span className="tabular-nums">{project.progress}%</span>
                {selectedMilestoneId ? (
                  <>
                    <span className="mx-1.5 text-[#E4E4E7]">·</span>
                    里程碑聚焦
                  </>
                ) : null}
              </SheetDescription>
            </SheetHeader>

            <SheetBody className="space-y-6 px-5 py-4">
              <CurrentStageSection stage={stage} stageName={stageMeta.name} project={project} />
              <MyItemsSection
                tasks={tasks}
                focusTaskId={focusTaskId}
                stageId={stageId}
              />
              <ActivitySection project={project} />
              <MaterialsSection project={project} />
            </SheetBody>

            <SheetFooter className="border-t border-[#E4E4E7] px-5 py-4">
              <Link
                to={footerHref}
                className={cn(
                  'inline-flex h-9 w-full items-center justify-center rounded-md text-[13px] font-medium text-white transition-colors duration-150',
                  'bg-[#202124] hover:bg-[#34363A] active:bg-[#111111]',
                  'aria-disabled:bg-[#D4D4D8] aria-disabled:text-white',
                )}
              >
                进入阶段工作区
              </Link>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function StatusChip({ status }: { status: string }) {
  const tone =
    status === '已退回'
      ? 'bg-[#FEF2F2] text-[#B45353]'
      : status === '已完成'
        ? 'bg-[#F4F4F5] text-[#52525B]'
        : status === '等待反馈' || status === '待审批'
          ? 'bg-[#FFF7ED] text-[#B45309]'
          : 'bg-[#E8EEF4] text-[#002D54]'
  return (
    <span className={cn('inline-flex h-[18px] items-center rounded px-1.5 text-[11px] font-medium', tone)}>
      {status}
    </span>
  )
}

function CurrentStageSection({
  stage,
  stageName,
  project,
}: {
  stage: ProjectStage
  stageName: string
  project: Project
}) {
  useConcept05Role()
  const showDeadline = concept05ShowsDeadlines()
  return (
    <section>
      <div className={cn(a04.label, 'mb-2')}>当前环节</div>
      <div className="text-[14px] font-semibold tracking-[-0.01em] text-[#18181B]">{stageName}</div>
      {stage.progressLabel ? (
        <div className="mt-1 text-[13px] font-medium text-[#3F3F46]">{stage.progressLabel}</div>
      ) : null}
      <div
        className={cn(
          'mt-3 grid gap-3 border-t border-[#F4F4F5] pt-3',
          showDeadline ? 'grid-cols-3' : 'grid-cols-2',
        )}
      >
        <Meta
          label="Pending"
          value={
            <OwnerContact name={resolveStagePendingWith(stage, project)} />
          }
        />
        {showDeadline ? (
          <Meta
            label="Deadline"
            value={formatDeadline(stage.deadline || project.deadline)}
          />
        ) : null}
        <Meta label="阶段停留" value={`${stage.dwellDays ?? project.dwellDays} 天`} />
      </div>
      {stage.blocker ? (
        <p className="mt-3 text-[12px] leading-relaxed text-[#B45353]">{stage.blocker}</p>
      ) : null}
    </section>
  )
}

function MyItemsSection({
  tasks,
  focusTaskId,
  stageId,
}: {
  tasks: WorkItem[]
  focusTaskId: string | null
  stageId: StageId
}) {
  const ordered = [...tasks].sort((a, b) => {
    const aFocus = a.id === focusTaskId ? 0 : a.stageId === stageId ? 1 : 2
    const bFocus = b.id === focusTaskId ? 0 : b.stageId === stageId ? 1 : 2
    return aFocus - bFocus
  })

  return (
    <section>
      <div className={cn(a04.label, 'mb-2')}>我的事项</div>
      {!ordered.length ? (
        <div className={a04.meta}>本项目暂无相关事项</div>
      ) : (
        <ul className="space-y-0.5">
          {ordered.map((item) => {
            const focused = focusTaskId === item.id
            const showDeadline = concept05ShowsDeadlines()
            const due = showDeadline ? deadlineLabel(item) : { label: '', urgency: 'neutral' as const }
            const urgent = due.urgency === 'today' || due.urgency === 'soon' || due.urgency === 'overdue'
            return (
              <li
                key={item.id}
                className={cn(
                  'flex items-start gap-2.5 rounded-md px-2 py-2 transition-colors',
                  focused && 'bg-[#E8EEF4]',
                )}
              >
                <span
                  className={cn(
                    'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                    focused ? 'bg-[#E20044]' : 'border border-[#D7DCE2] bg-white',
                  )}
                  aria-hidden
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-[#18181B]">{item.action}</span>
                    {showDeadline && due.label ? (
                      urgent ? (
                        <DeadlineBadge label={due.label} urgency={due.urgency} className="shrink-0" />
                      ) : (
                        <span className={cn('shrink-0 tabular-nums', a04.metaSm)}>{due.label}</span>
                      )
                    ) : null}
                  </span>
                  <span className={cn('mt-0.5 block truncate', a04.metaSm)}>
                    {item.dependency || item.why}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function ActivitySection({ project }: { project: Project }) {
  return (
    <section>
      <div className={cn(a04.label, 'mb-3')}>项目动态</div>
      <ol className="relative space-y-0 pl-0">
        {project.recentActivity.map((a, i) => {
          const last = i === project.recentActivity.length - 1
          const [when, actor] = splitActivityMeta(a.meta)
          return (
            <li key={a.title + a.meta} className="relative flex gap-3 pb-4 last:pb-0">
              <div className="relative flex w-3 shrink-0 flex-col items-center">
                <span className="mt-1 h-2 w-2 rounded-full bg-[#002D54]" aria-hidden />
                {!last ? (
                  <span className="mt-1 w-px flex-1 bg-[#E4E4E7]" aria-hidden />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className={cn('tabular-nums', a04.metaSm)}>{when}</div>
                <div className="mt-0.5 text-[13px] font-medium text-[#18181B]">{a.title}</div>
                {actor ? <div className={cn('mt-0.5', a04.metaSm)}>{actor}</div> : null}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function MaterialsSection({ project }: { project: Project }) {
  const rows = [
    { title: '协议材料', meta: project.currentStageId === 'contract' ? '最终候选版本 · 今天 10:02' : '阶段材料包' },
    {
      title: '审批记录',
      meta:
        project.stages.find((s) => s.id === project.currentStageId)?.status === '已退回'
          ? '已退回 · 待补件'
          : '已通过',
    },
    {
      title: '签署附件',
      meta: `${Math.max(1, project.workObjects?.length ?? 2)} 个文件`,
    },
  ]
  return (
    <section>
      <div className={cn(a04.label, 'mb-2')}>相关资料</div>
      <ul className="divide-y divide-[#F4F4F5]">
        {rows.map((r) => (
          <li key={r.title} className="flex items-baseline justify-between gap-3 py-2.5">
            <span className="text-[13px] font-medium text-[#18181B]">{r.title}</span>
            <span className={cn('truncate text-right', a04.metaSm)}>{r.meta}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className={a04.label}>{label}</div>
      <div className="mt-0.5 text-[12px] font-medium text-[#3F3F46]">{value}</div>
    </div>
  )
}

function splitActivityMeta(meta: string): [string, string | null] {
  const parts = meta.split('·').map((s) => s.trim())
  if (parts.length >= 2) return [parts[0], parts.slice(1).join(' · ')]
  return [meta, null]
}
