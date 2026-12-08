import { useMemo, useState, type ReactNode } from 'react'
import { STAGE_SUBSTEPS, getStage } from '@/data/stages'
import type { Project, ProjectStage, StageId, StageStatus } from '@/data/types'
import { PROTOTYPE_TODAY, cn } from '@/lib/utils'
import { usePortfolio } from '@/state/portfolio-context'
import { HealthBadge } from '../HealthBadge'
import { Button } from '@/components/ui/button'
import { ChevronDown, ChevronRight } from 'lucide-react'

const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
const QUARTERS = [
  { id: 'Q1', start: 0, end: 3 },
  { id: 'Q2', start: 3, end: 6 },
  { id: 'Q3', start: 6, end: 9 },
  { id: 'Q4', start: 9, end: 12 },
]
const COL_W = 72
const TREE_W = 280

function pct(monthIndex: number) {
  return `${(monthIndex / 12) * 100}%`
}

function widthPct(start: number, end: number) {
  return `${(Math.max(end - start, 0.35) / 12) * 100}%`
}

function barTone(status: StageStatus, isCurrent: boolean) {
  if (status === '已退回') return 'border border-dashed border-[#181818] bg-card text-foreground'
  if (status === '已完成') return 'bg-[#181818] text-white'
  if (isCurrent || ['进行中', '等待反馈', '待审批'].includes(status)) {
    return 'bg-[#181818] text-white'
  }
  return 'bg-[#d8d8d4] text-[#181818]'
}

function statusMark(status: StageStatus, isCurrent: boolean) {
  if (status === '已完成') return '✓'
  if (status === '已退回') return '!'
  if (isCurrent || ['进行中', '等待反馈', '待审批'].includes(status)) return '●'
  return '○'
}

/** Hierarchical expandable Gantt — Project → Stage → Substep. */
export function ExpandableGanttView() {
  const { filteredProjects, selection, selectProject, selectStage } = usePortfolio()
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({})
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({})

  const todayPct = useMemo(
    () => ((PROTOTYPE_TODAY.getMonth() + PROTOTYPE_TODAY.getDate() / 30) / 12) * 100,
    [],
  )

  if (!filteredProjects.length) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted-foreground">
        当前筛选条件下没有项目
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto">
      <div className="min-w-max">
        {/* header */}
        <div
          className="sticky top-0 z-[3] grid border-b border-border bg-[#f1f1ef] text-[11px] text-muted-foreground"
          style={{ gridTemplateColumns: `${TREE_W}px ${12 * COL_W}px` }}
        >
          <div className="sticky left-0 z-[4] border-r border-border bg-[#f1f1ef] px-3 py-2 font-medium">
            项目 / 阶段 / 子步骤
          </div>
          <div className="relative">
            <div className="grid grid-cols-4 border-b border-border/70">
              {QUARTERS.map((q) => (
                <div key={q.id} className="px-1 py-1 text-center font-medium">
                  {q.id}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-12">
              {MONTHS.map((m) => (
                <div key={m} className="px-1 py-1.5 text-center">
                  {m}
                </div>
              ))}
            </div>
          </div>
        </div>

        {filteredProjects.map((project) => {
          const open = !!expandedProjects[project.id]
          const selected = selection?.projectId === project.id
          return (
            <ProjectBlock
              key={project.id}
              project={project}
              open={open}
              selected={selected}
              selectedStageId={selected ? selection?.stageId : undefined}
              todayPct={todayPct}
              expandedStages={expandedStages}
              onToggleProject={() =>
                setExpandedProjects((s) => ({ ...s, [project.id]: !s[project.id] }))
              }
              onToggleStage={(stageId) =>
                setExpandedStages((s) => {
                  const key = `${project.id}:${stageId}`
                  return { ...s, [key]: !s[key] }
                })
              }
              onSelectProject={() => selectProject(project.id)}
              onSelectStage={(stageId) => selectStage(project.id, stageId)}
            />
          )
        })}
      </div>
    </div>
  )
}

function ProjectBlock({
  project,
  open,
  selected,
  selectedStageId,
  todayPct,
  expandedStages,
  onToggleProject,
  onToggleStage,
  onSelectProject,
  onSelectStage,
}: {
  project: Project
  open: boolean
  selected: boolean
  selectedStageId?: StageId
  todayPct: number
  expandedStages: Record<string, boolean>
  onToggleProject: () => void
  onToggleStage: (stageId: StageId) => void
  onSelectProject: () => void
  onSelectStage: (stageId: StageId) => void
}) {
  const stagesWithRange = project.stages.filter((s) => s.rangeStart != null && s.rangeEnd != null)

  return (
    <div className={cn(selected && 'bg-[#f1f1ef]/70')}>
      <Row
        tree={
          <div className="flex items-start gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-0.5 h-6 w-6"
              onClick={onToggleProject}
              aria-label={open ? '收起项目' : '展开项目'}
            >
              {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </Button>
            <button type="button" className="min-w-0 flex-1 text-left" onClick={onSelectProject}>
              <div className="text-[13px] font-semibold">{project.name}</div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <span>{getStage(project.currentStageId).short}</span>
                <HealthBadge health={project.health} />
                <span className="tabular-nums">{project.progress}%</span>
              </div>
            </button>
          </div>
        }
        canvas={
          <div className="relative h-14" style={{ width: 12 * COL_W }}>
            <TodayMarker pct={todayPct} />
            <div
              className="absolute top-[18px] h-5 bg-[#e5e5e2] text-[10px] leading-5 text-muted-foreground"
              style={{ left: pct(project.planStart), width: widthPct(project.planStart, project.planEnd) }}
            >
              <span className="px-2">计划</span>
            </div>
            {stagesWithRange.map((stage) => {
              const isCurrent = stage.id === project.currentStageId
              return (
                <button
                  key={stage.id}
                  type="button"
                  className={cn(
                    'absolute top-[18px] h-5 text-[10px] leading-5',
                    barTone(stage.status, isCurrent),
                    selectedStageId === stage.id && 'outline outline-1 outline-offset-1 outline-[#181818]',
                  )}
                  style={{ left: pct(stage.rangeStart!), width: widthPct(stage.rangeStart!, stage.rangeEnd!) }}
                  onClick={() => onSelectStage(stage.id)}
                  title={`${getStage(stage.id).name} · ${stage.status}`}
                >
                  <span className="px-1.5">{getStage(stage.id).short}</span>
                </button>
              )
            })}
            {project.milestones.map((m) => {
              const d = new Date(`${m.date}T00:00:00`)
              const left = ((d.getMonth() + d.getDate() / 30) / 12) * 100
              return (
                <span
                  key={m.id}
                  className="absolute top-1.5 h-0 w-0 -translate-x-1/2 border-x-[4px] border-b-[7px] border-x-transparent border-b-[#181818]"
                  style={{ left: `${left}%` }}
                  title={m.title}
                />
              )
            })}
          </div>
        }
      />

      {open
        ? project.stages.map((stage) => {
            const stageOpen = !!expandedStages[`${project.id}:${stage.id}`]
            const isCurrent = stage.id === project.currentStageId
            const canExpand = (STAGE_SUBSTEPS[stage.id]?.length || 0) > 0 && stage.status !== '未开始'
            return (
              <div key={stage.id}>
                <Row
                  muted
                  tree={
                    <div className="flex items-center gap-1 pl-7">
                      {canExpand ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5"
                          onClick={() => onToggleStage(stage.id)}
                          aria-label={stageOpen ? '收起子步骤' : '展开子步骤'}
                        >
                          {stageOpen ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                        </Button>
                      ) : (
                        <span className="inline-block w-5" />
                      )}
                      <button
                        type="button"
                        className="min-w-0 flex-1 text-left text-[12px]"
                        onClick={() => onSelectStage(stage.id)}
                      >
                        <span className="mr-1.5 text-muted-foreground">
                          {statusMark(stage.status, isCurrent)}
                        </span>
                        <span className={cn(isCurrent && 'font-semibold')}>{getStage(stage.id).name}</span>
                        <span className="ml-1.5 text-[11px] text-muted-foreground">{stage.status}</span>
                      </button>
                    </div>
                  }
                  canvas={
                    <div className="relative h-9" style={{ width: 12 * COL_W }}>
                      <TodayMarker pct={todayPct} />
                      {stage.rangeStart != null && stage.rangeEnd != null ? (
                        <div
                          className={cn(
                            'absolute top-2.5 h-4 text-[10px] leading-4',
                            barTone(stage.status, isCurrent),
                          )}
                          style={{
                            left: pct(stage.rangeStart),
                            width: widthPct(stage.rangeStart, stage.rangeEnd),
                          }}
                        >
                          <span className="px-1.5">
                            {stage.progressLabel || getStage(stage.id).short}
                          </span>
                        </div>
                      ) : (
                        <EmptyPlanned stage={stage} />
                      )}
                      {stage.id === 'payment' ? <QuarterBlocks /> : null}
                    </div>
                  }
                />
                {stageOpen
                  ? (STAGE_SUBSTEPS[stage.id] || []).map((step, idx, arr) => {
                      const done = stage.status === '已完成' || (isCurrent && idx < 2)
                      const current = isCurrent && idx === 2
                      const frac =
                        stage.rangeStart != null && stage.rangeEnd != null
                          ? (stage.rangeEnd - stage.rangeStart) / arr.length
                          : 0.4
                      const start =
                        stage.rangeStart != null ? stage.rangeStart + frac * idx : project.planStart
                      const end = start + Math.max(frac, 0.25)
                      return (
                        <Row
                          key={step}
                          muted
                          tree={
                            <div className="pl-16 text-[11px] text-muted-foreground">
                              <span className="mr-1.5">{done ? '✓' : current ? '●' : '○'}</span>
                              {step}
                            </div>
                          }
                          canvas={
                            <div className="relative h-7" style={{ width: 12 * COL_W }}>
                              <div
                                className={cn(
                                  'absolute top-2 h-3 text-[9px] leading-3',
                                  done || current ? 'bg-[#181818] text-white' : 'bg-[#e5e5e2] text-muted-foreground',
                                )}
                                style={{ left: pct(start), width: widthPct(start, end) }}
                              >
                                <span className="px-1">{step}</span>
                              </div>
                            </div>
                          }
                        />
                      )
                    })
                  : null}
              </div>
            )
          })
        : null}
    </div>
  )
}

function Row({
  tree,
  canvas,
  muted,
}: {
  tree: ReactNode
  canvas: ReactNode
  muted?: boolean
}) {
  return (
    <div
      className={cn(
        'grid border-b border-border',
        muted && 'bg-[#fafaf8]',
      )}
      style={{ gridTemplateColumns: `${TREE_W}px ${12 * COL_W}px` }}
    >
      <div className="sticky left-0 z-[1] border-r border-border bg-inherit px-2 py-2">{tree}</div>
      <div className="relative bg-[repeating-linear-gradient(90deg,transparent,transparent_71px,#e5e5e2_71px,#e5e5e2_72px)]">
        {canvas}
      </div>
    </div>
  )
}

function TodayMarker({ pct: left }: { pct: number }) {
  return (
    <div className="pointer-events-none absolute inset-y-0 z-[1] w-px bg-[#181818]" style={{ left: `${left}%` }}>
      <span className="absolute top-0 left-1 text-[10px] font-semibold">今日</span>
    </div>
  )
}

function EmptyPlanned({ stage }: { stage: ProjectStage }) {
  if (stage.status === '未开始') {
    return <div className="absolute inset-0 text-[10px] leading-9 text-muted-foreground/70 px-2">未排期</div>
  }
  return null
}

function QuarterBlocks() {
  return (
    <>
      {QUARTERS.map((q) => (
        <div
          key={q.id}
          className="absolute top-0 bottom-0 border-r border-dashed border-border/80"
          style={{ left: pct(q.start), width: widthPct(q.start, q.end) }}
        >
          <span className="absolute top-0 left-1 text-[9px] text-muted-foreground">{q.id}</span>
        </div>
      ))}
    </>
  )
}
