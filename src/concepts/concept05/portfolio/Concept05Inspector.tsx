import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { getProjectStage } from '@/data/projects'
import { STAGE_SUBSTEPS, STAGES, getStage } from '@/data/stages'
import type { WorkItem } from '@/data/workItems'
import type { Project, ProjectStage, StageId } from '@/data/types'
import { formatDeadline, cn } from '@/lib/utils'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { getConcept05Project } from '@/concepts/concept05/roleJourney/projectStore'
import { concept05ShowsDeadlines } from '@/concepts/concept05/roleJourney/permissions'
import {
  isMyOwnedStage,
  resolveStagePendingWith,
} from '@/concepts/concept05/roleJourney/stageOwnership'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { findConcept05WorkItem } from '@/concepts/concept05/roleJourney/workItems'
import { OwnerContact } from '@/concepts/concept05/contacts/OwnerContact'

export function Concept05Inspector() {
  const navigate = useNavigate()
  const {
    selection,
    selectProject,
    selectStage,
    selectedWorkItemId,
    inspectorOpen,
    clearSelection,
  } = useConcept05()
  const open = inspectorOpen && (!!selection || !!selectedWorkItemId)
  const workItem = selectedWorkItemId ? findConcept05WorkItem(selectedWorkItemId) : undefined
  const project = selection
    ? getConcept05Project(selection.projectId)
    : workItem
      ? getConcept05Project(workItem.projectId)
      : undefined
  const stageId = selection?.stageId ?? workItem?.stageId
  const stage = project && stageId ? getProjectStage(project, stageId) : undefined
  /** Project Overview SheetBody scroll — restored when returning from Stage Detail. */
  const projectBodyScrollRef = useRef(0)

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        // Close via X / Escape / outside must clear selection — not leave a stale highlight.
        if (!next) {
          projectBodyScrollRef.current = 0
          clearSelection()
        }
      }}
    >
      <SheetContent
        className="w-[min(500px,36vw)] min-w-[430px] max-w-[520px]"
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          const title = (e.currentTarget as HTMLElement).querySelector<HTMLElement>(
            '[data-c05-drawer-title]',
          )
          title?.focus()
        }}
      >
        {!project ? null : workItem ? (
          <WorkItemInspector workItem={workItem} project={project} stage={stage} stageId={stageId!} />
        ) : stage && stageId ? (
          <StageInspector
            project={project}
            stage={stage}
            stageId={stageId}
            onBackToProject={() => selectProject(project.id)}
          />
        ) : (
          <ProjectInspector
            project={project}
            scrollTop={projectBodyScrollRef.current}
            onScrollTopChange={(top) => {
              projectBodyScrollRef.current = top
            }}
            onSelectStage={(id) => selectStage(project.id, id)}
            onEnterProject={() => {
              const id = project.id
              // Project overview → workspace at project's actual current stage (no forced role stage).
              const stage = project.currentStageId
              clearSelection()
              navigate(`/concept-05/projects/${id}?stage=${stage}`)
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function WorkItemInspector({
  workItem,
  project,
  stage,
  stageId,
}: {
  workItem: WorkItem
  project: Project
  stage?: ProjectStage
  stageId: StageId
}) {
  useConcept05Role()
  const showDeadline = concept05ShowsDeadlines()
  return (
    <>
      <SheetHeader className="space-y-2 border-b-0 px-5 pt-5 pb-3">
        <div className="text-[11px] text-muted-foreground">工作事项 · {getStage(stageId).name}</div>
        <SheetTitle
          data-c05-drawer-title
          tabIndex={-1}
          className="pr-8 text-[17px] leading-snug outline-none"
        >
          {workItem.action}
        </SheetTitle>
        <SheetDescription className="text-[12px]">{workItem.projectName}</SheetDescription>
      </SheetHeader>

      <SheetBody className="space-y-5 px-5 pt-1">
        <p className="text-[13px] leading-relaxed">{workItem.why}</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
          {showDeadline ? (
            <Meta label="截止 / 时间" value={workItem.dateLabel || workItem.deadline} />
          ) : null}
          <Meta label="依赖" value={workItem.dependency || '—'} />
          <Meta label="项目区域" value={project.region} />
          <Meta
            label="Pending"
            value={
              <OwnerContact
                name={stage ? resolveStagePendingWith(stage, project) : project.pendingWith || '—'}
              />
            }
          />
        </div>
        {stage?.blocker ? (
          <p className="border border-border bg-[#f1f1ef] px-3 py-2 text-[12px] leading-relaxed">
            {stage.blocker}
          </p>
        ) : null}
      </SheetBody>

      <SheetFooter className="border-t-0 px-5 pb-5">
        <Button asChild className="w-full">
          <Link to={`/concept-05/projects/${project.id}?stage=${stageId}`}>打开全流程管理</Link>
        </Button>
      </SheetFooter>
    </>
  )
}

function ProjectInspector({
  project,
  scrollTop,
  onScrollTopChange,
  onSelectStage,
  onEnterProject,
}: {
  project: Project
  scrollTop: number
  onScrollTopChange: (top: number) => void
  onSelectStage: (id: StageId) => void
  onEnterProject: () => void
}) {
  const bodyRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    const el = bodyRef.current
    if (!el) return
    el.scrollTop = scrollTop
  }, [project.id, scrollTop])

  return (
    <>
      <SheetHeader className="space-y-2 border-b-0 px-5 pt-5 pb-3">
        <SheetTitle
          data-c05-drawer-title
          tabIndex={-1}
          className="pr-8 text-[17px] leading-snug outline-none"
        >
          {project.name}
        </SheetTitle>
        <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
          <span>{project.region}</span>
          <span>{project.progress}%</span>
          <span className="inline-flex items-center gap-1">
            负责人 <OwnerContact name={project.owner} />
          </span>
        </SheetDescription>
      </SheetHeader>

      <SheetBody
        ref={bodyRef}
        className="space-y-5 px-5 pt-1"
        onScroll={(e) => onScrollTopChange(e.currentTarget.scrollTop)}
      >
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
          <Meta label="当前阶段" value={getStage(project.currentStageId).name} />
          <Meta
            label="Pending with"
            value={
              <OwnerContact
                name={resolveStagePendingWith(
                  project.stages.find((s) => s.id === project.currentStageId)!,
                  project,
                )}
              />
            }
          />
          <Meta label="阶段停留" value={`${project.dwellDays} 天`} />
          {concept05ShowsDeadlines() ? (
            <Meta label="Deadline" value={formatDeadline(project.deadline)} />
          ) : null}
        </div>

        <section>
          <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">生命周期</div>
          <ol className="space-y-0">
            {STAGES.map((s, i) => {
              const st = project.stages.find((x) => x.id === s.id)!
              const current = project.currentStageId === s.id
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStage(s.id)}
                    className={cn(
                      'flex w-full items-start gap-3 py-2 text-left hover:bg-[#f1f1ef]',
                      current && 'bg-[#f1f1ef]',
                    )}
                  >
                    <span className="relative mt-0.5 flex w-3 shrink-0 justify-center">
                      {i < STAGES.length - 1 ? (
                        <span className="absolute top-3 bottom-[-10px] w-px bg-border" aria-hidden />
                      ) : null}
                      <span
                        className={cn(
                          'relative z-[1] h-2.5 w-2.5 border-[1.5px]',
                          st.status === '已完成' && 'rounded-full border-[#181818] bg-[#181818]',
                          current && 'rounded-full border-[#181818] bg-[#181818]',
                          st.status === '已退回' && 'rounded-[2px] border-[#181818] bg-card',
                          !current &&
                            st.status !== '已完成' &&
                            st.status !== '已退回' &&
                            'rounded-full border-[#bdbdb8] bg-card',
                        )}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block text-[13px] font-medium',
                          isMyOwnedStage(s.id, project) &&
                            'underline decoration-1 underline-offset-2',
                        )}
                      >
                        {s.name}
                        {isMyOwnedStage(s.id, project) ? ' · 我的环节' : ''}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {st.status}
                        {current ? ` · ${project.pendingWith}` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>

        <section>
          <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">最近动态</div>
          <ul className="space-y-2.5">
            {project.recentActivity.map((a) => (
              <li key={a.title + a.meta}>
                <div className="text-[12px] font-medium">{a.title}</div>
                <div className="text-[11px] text-muted-foreground">{a.meta}</div>
              </li>
            ))}
          </ul>
        </section>
      </SheetBody>

      <SheetFooter className="border-t-0 px-5 pb-5">
        <Button type="button" className="w-full" onClick={onEnterProject}>
          进入项目
        </Button>
      </SheetFooter>
    </>
  )
}

function StageInspector({
  project,
  stage,
  stageId,
  onBackToProject,
}: {
  project: Project
  stage: ProjectStage
  stageId: StageId
  onBackToProject: () => void
}) {
  const meta = getStage(stageId)
  const done = Number(stage.metrics?.feedbackDone ?? 0)
  const total = Number(stage.metrics?.feedbackTotal ?? 0)
  const waiting = Number(stage.metrics?.waiting ?? 0)
  const incomplete = Number(stage.metrics?.incomplete ?? 0)
  const ratio = total > 0 ? Math.round((done / total) * 100) : null
  const substeps = STAGE_SUBSTEPS[stageId] || []
  const activeSubstep =
    stageId === 'terminal' ? 3 : stage.status === '已完成' ? substeps.length : Math.min(2, substeps.length - 1)

  return (
    <>
      <SheetHeader className="space-y-1 border-b-0 px-5 pt-5 pb-2">
        <button
          type="button"
          onClick={onBackToProject}
          className="-ml-0.5 inline-flex max-w-full items-center gap-1 text-left text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <span aria-hidden className="shrink-0">
            ←
          </span>
          <span className="truncate">{project.name}</span>
        </button>
        <SheetTitle
          data-c05-drawer-title
          tabIndex={-1}
          className="pr-8 text-[18px] outline-none"
        >
          {meta.name}
          {isMyOwnedStage(stageId, project) ? ' · 我的环节' : ''}
        </SheetTitle>
        <SheetDescription className="sr-only">{stage.status}</SheetDescription>
      </SheetHeader>

      <SheetBody className="space-y-5 px-5 pt-1">
        {ratio != null ? (
          <section>
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-[22px] font-semibold tracking-tight tabular-nums">
                  {done} <span className="text-[14px] font-medium text-muted-foreground">/ {total}</span>
                </div>
                <div className="text-[12px] text-muted-foreground">已反馈</div>
              </div>
              <div className="text-right text-[12px] text-muted-foreground">
                <div>{waiting} 家待反馈</div>
                <div>{incomplete} 家资料不完整</div>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden bg-[#f1f1ef]">
              <div className="h-full bg-[#181818]" style={{ width: `${ratio}%` }} />
            </div>
          </section>
        ) : stage.progressLabel ? (
          <section>
            <div className="text-[16px] font-semibold">{stage.progressLabel}</div>
            <div className="mt-1 text-[12px] text-muted-foreground">{stage.status}</div>
          </section>
        ) : null}

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
          <Meta label="当前状态" value={`等待${resolveStagePendingWith(stage, project)}`} />
          {concept05ShowsDeadlines() ? (
            <Meta label="Deadline" value={formatDeadline(stage.deadline || project.deadline)} />
          ) : null}
          <Meta label="阶段停留" value={`${stage.dwellDays ?? project.dwellDays} 天`} />
          <Meta
            label="负责人"
            value={<OwnerContact name={stage.owner || project.owner} />}
          />
        </div>

        {stage.blocker ? (
          <p className="border border-border bg-[#f1f1ef] px-3 py-2 text-[12px] leading-relaxed">{stage.blocker}</p>
        ) : null}

        <section>
          <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">阶段流程</div>
          <ol className="space-y-1.5">
            {substeps.map((step, i) => {
              const state = i < activeSubstep ? 'done' : i === activeSubstep ? 'current' : 'todo'
              return (
                <li key={step} className="flex items-center gap-2 text-[12px]">
                  <span
                    className={cn(
                      'grid h-4 w-4 place-items-center text-[10px]',
                      state === 'done' && 'bg-[#181818] text-white',
                      state === 'current' && 'border border-[#181818] font-semibold',
                      state === 'todo' && 'border border-[#bdbdb8] text-transparent',
                    )}
                  >
                    {state === 'done' ? '✓' : state === 'current' ? '●' : '○'}
                  </span>
                  <span className={cn(state === 'todo' && 'text-muted-foreground', state === 'current' && 'font-medium')}>
                    {step}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>

        <section>
          <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">最近动态</div>
          <ul className="space-y-2">
            {project.recentActivity.slice(0, 3).map((a) => (
              <li key={a.title + a.meta}>
                <div className="text-[12px] font-medium">{a.title}</div>
                <div className="text-[11px] text-muted-foreground">{a.meta}</div>
              </li>
            ))}
          </ul>
        </section>
      </SheetBody>

      <SheetFooter className="border-t-0 px-5 pb-5">
        <Button asChild className="w-full">
          <Link to={`/concept-05/projects/${project.id}?stage=${stageId}`}>
            {total > 0 ? `查看 ${total} 家医院` : '进入阶段工作区'}
          </Link>
        </Button>
      </SheetFooter>
    </>
  )
}

function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium">{value}</div>
    </div>
  )
}
