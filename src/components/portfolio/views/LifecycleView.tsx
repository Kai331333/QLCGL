import { useState } from 'react'
import { STAGES } from '@/data/stages'
import type { Project, ProjectStage, StageId, StageStatus } from '@/data/types'
import { daysUntil, formatDeadline, cn } from '@/lib/utils'
import { usePortfolio } from '@/state/portfolio-context'
import { HealthBadge } from '../HealthBadge'

function connectorClass(status: StageStatus, isPast: boolean) {
  if (status === '已完成' || isPast) return 'bg-success/45'
  return 'bg-[#d5dde6]'
}

function nodeClass(status: StageStatus, isCurrent: boolean, selected: boolean) {
  if (status === '已退回') {
    return cn(
      'border-risk bg-card text-risk',
      selected && 'ring-2 ring-risk/30',
    )
  }
  if (isCurrent || status === '进行中' || status === '等待反馈' || status === '待审批') {
    return cn(
      'border-primary bg-primary text-white',
      status === '等待反馈' && 'border-[#2f6f9e] bg-[#2f6f9e]',
      selected && 'ring-2 ring-primary/35',
    )
  }
  if (status === '已完成') {
    return 'border-success bg-success text-white'
  }
  return 'border-[#c5d0db] bg-card text-transparent'
}

function currentContext(project: Project, stage: ProjectStage) {
  const lines: string[] = []
  if (stage.progressLabel) lines.push(stage.progressLabel)
  if (stage.status === '已退回') lines.push(stage.status)
  else if (stage.pendingWith || project.pendingWith) {
    lines.push(`等待${stage.pendingWith || project.pendingWith}`)
  }
  const deadline = stage.deadline || project.deadline
  const left = daysUntil(deadline)
  if (left < 0) lines.push(`逾期 ${Math.abs(left)} 天`)
  else lines.push(`剩余 ${left} 天`)
  return lines
}

export function LifecycleView() {
  const { filteredProjects, selection, selectProject, selectStage } = usePortfolio()

  if (!filteredProjects.length) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted-foreground">
        当前筛选条件下没有项目
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto">
      <div className="min-w-[1120px] px-6 pb-2">
        <div className="sticky top-0 z-[2] grid grid-cols-[200px_1fr] bg-[color-mix(in_srgb,var(--background)_70%,white)] backdrop-blur-sm">
          <div className="py-2 text-[11px] font-medium text-muted-foreground">项目</div>
          <div className="grid grid-cols-7 py-2 text-[11px] font-medium text-muted-foreground">
            {STAGES.map((s) => (
              <div key={s.id} className="text-center">
                {s.short}
              </div>
            ))}
          </div>
        </div>

        <div className="divide-y divide-border/70">
          {filteredProjects.map((project) => (
            <LifecycleRow
              key={project.id}
              project={project}
              selected={selection?.projectId === project.id}
              selectedStageId={selection?.projectId === project.id ? selection.stageId : undefined}
              onSelectProject={() => selectProject(project.id)}
              onSelectStage={(stageId) => selectStage(project.id, stageId)}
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
}: {
  project: Project
  selected: boolean
  selectedStageId?: StageId
  onSelectProject: () => void
  onSelectStage: (stageId: StageId) => void
}) {
  const currentIdx = STAGES.findIndex((s) => s.id === project.currentStageId)
  const currentStage = project.stages.find((s) => s.id === project.currentStageId)!
  const contextLines = currentContext(project, currentStage)

  return (
    <div
      className={cn(
        'group grid grid-cols-[200px_1fr] py-3 transition-colors',
        selected ? 'bg-primary/[0.04]' : 'hover:bg-[#f7f9fb]',
      )}
    >
      <button
        type="button"
        onClick={onSelectProject}
        className="flex flex-col items-start gap-1 pr-4 text-left"
      >
        <span className="text-[13px] font-semibold leading-snug text-foreground">{project.name}</span>
        <span className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span>{project.region}</span>
          <HealthBadge health={project.health} />
          <span className="tabular-nums">{project.progress}%</span>
        </span>
      </button>

      <div className="relative pt-1 pb-5">
        <div className="grid grid-cols-7">
          {STAGES.map((stage, index) => {
            const st = project.stages.find((s) => s.id === stage.id)!
            const isCurrent = project.currentStageId === stage.id
            const selectedNode = selectedStageId === stage.id
            return (
              <div key={stage.id} className="relative flex flex-col items-center">
                {index > 0 ? (
                  <span
                    className={cn(
                      'absolute top-[7px] right-1/2 left-[-50%] h-px',
                      connectorClass(
                        project.stages.find((s) => s.id === STAGES[index - 1].id)!.status,
                        index - 1 < currentIdx,
                      ),
                    )}
                    aria-hidden
                  />
                ) : null}

                <StageNode
                  projectName={project.name}
                  stageName={stage.name}
                  stage={st}
                  isCurrent={isCurrent}
                  selected={selectedNode}
                  onClick={() => onSelectStage(stage.id)}
                />

                {isCurrent ? (
                  <div className="absolute top-[22px] z-[1] w-[140px] text-center">
                    {contextLines.map((line, i) => (
                      <div
                        key={line}
                        className={cn(
                          'truncate text-[10px] leading-tight',
                          i === 0 ? 'mt-1 font-medium text-foreground' : 'text-muted-foreground',
                          st.status === '已退回' && i === 0 && 'text-risk',
                        )}
                      >
                        {line}
                      </div>
                    ))}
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
  projectName,
  stageName,
  stage,
  isCurrent,
  selected,
  onClick,
}: {
  projectName: string
  stageName: string
  stage: ProjectStage
  isCurrent: boolean
  selected: boolean
  onClick: () => void
}) {
  const [tip, setTip] = useState(false)
  const owner = stage.pendingWith || stage.owner || '-'
  const deadline = stage.deadline ? formatDeadline(stage.deadline) : '-'

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setTip(true)}
      onMouseLeave={() => setTip(false)}
      onFocus={() => setTip(true)}
      onBlur={() => setTip(false)}
      className="relative z-[2] flex h-4 w-4 items-center justify-center"
      aria-label={`${projectName} · ${stageName} · ${stage.status}`}
    >
      <span
        className={cn(
          'block h-3.5 w-3.5 rounded-full border-2 transition-[transform,box-shadow]',
          nodeClass(stage.status, isCurrent, selected),
          isCurrent && 'h-4 w-4',
          stage.status === '已退回' && 'relative',
          'group-hover:scale-105',
        )}
      >
        {stage.status === '已退回' ? (
          <span className="absolute inset-0 grid place-items-center text-[9px] font-bold leading-none">!</span>
        ) : null}
      </span>

      {tip ? (
        <span className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-20 w-44 -translate-x-1/2 rounded-md border border-border bg-card px-2.5 py-2 text-left text-[11px] text-foreground">
          <span className="block font-semibold">{stageName}</span>
          <span className="mt-0.5 block text-muted-foreground">{stage.status}</span>
          <span className="mt-0.5 block text-muted-foreground">Pending {owner}</span>
          <span className="mt-0.5 block text-muted-foreground">Deadline {deadline}</span>
        </span>
      ) : null}
    </button>
  )
}
