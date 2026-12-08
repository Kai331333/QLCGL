import { useState } from 'react'
import { STAGES } from '@/data/stages'
import type { Project, ProjectStage, StageId } from '@/data/types'
import { formatDeadline, cn } from '@/lib/utils'
import { HealthBadge } from '../../HealthBadge'
import { nodeTone, shortStageMetric } from './shared'
import { c04 } from './tokens'

function stageLabel(short: string) {
  if (short === '协议签署') return '协议'
  if (short === '返利支付') return '支付'
  return short
}

/** Compact lifecycle row — Layout A baseline. Concept 04 only. */
export function CompactLifecycleRow({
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
  editorial?: boolean
}) {
  const currentIdx = STAGES.findIndex((s) => s.id === project.currentStageId)
  const currentStage = project.stages.find((s) => s.id === project.currentStageId)!
  const metric = shortStageMetric(project, currentStage)

  return (
    <div
      data-project-id={project.id}
      className={cn('grid items-center gap-3 py-2', selected && c04.selectedBg)}
      style={{ gridTemplateColumns: 'minmax(200px, 240px) minmax(0, 1fr)' }}
    >
      <button type="button" onClick={onSelectProject} className="min-w-0 pr-1 text-left">
        <div className={cn('truncate', c04.itemTitle)}>{project.name}</div>
        <div className={cn('mt-0.5 flex flex-wrap items-center gap-2', c04.metaSm)}>
          <span>{project.region}</span>
          <HealthBadge health={project.health} />
          <span className="tabular-nums">{project.progress}%</span>
        </div>
      </button>

      <div className="relative min-w-0">
        <div
          className={cn('pointer-events-none absolute inset-y-0', c04.mineColumn)}
          style={{ left: `${(5 / 7) * 100}%`, width: `${(1 / 7) * 100}%` }}
          aria-hidden
        />
        <div className="grid min-w-0 grid-cols-7">
          {STAGES.map((stage, index) => {
            const st = project.stages.find((s) => s.id === stage.id)!
            const isCurrent = project.currentStageId === stage.id
            const tone = nodeTone(st.status, isCurrent)
            return (
              <div key={stage.id} className="relative flex min-w-0 flex-col items-center px-0.5">
                {index > 0 ? (
                  <span
                    className={cn(
                      'absolute top-[6px] right-1/2 left-[-50%] h-[1.5px]',
                      index - 1 < currentIdx ? c04.pathDone : c04.pathFuture,
                    )}
                    aria-hidden
                  />
                ) : null}
                <PulseNode
                  projectName={project.name}
                  stageName={stage.name}
                  stage={st}
                  tone={tone}
                  isCurrent={isCurrent}
                  selected={selectedStageId === stage.id}
                  onClick={() => onSelectStage(stage.id)}
                />
                {isCurrent ? (
                  <div className={cn('mt-0.5 max-w-full truncate text-center tabular-nums', c04.label)}>
                    {metric}
                  </div>
                ) : (
                  <div className="mt-0.5 h-[14px]" aria-hidden />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function PulseNode({
  projectName,
  stageName,
  stage,
  tone,
  isCurrent,
  selected,
  onClick,
}: {
  projectName: string
  stageName: string
  stage: ProjectStage
  tone: string
  isCurrent: boolean
  selected: boolean
  onClick: () => void
}) {
  const [tip, setTip] = useState(false)
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setTip(true)}
      onMouseLeave={() => setTip(false)}
      onFocus={() => setTip(true)}
      onBlur={() => setTip(false)}
      className="relative z-[2] flex h-3.5 w-3.5 items-center justify-center"
      aria-label={`${projectName} · ${stageName} · ${stage.status}`}
    >
      <span
        className={cn(
          'block rounded-full border-[1.5px]',
          isCurrent ? 'h-3 w-3' : 'h-2 w-2',
          tone === 'done' && c04.nodeDone,
          tone === 'current' && c04.nodeCurrent,
          tone === 'todo' && c04.nodeTodo,
          tone === 'blocked' && c04.nodeBlocked,
          selected && 'outline outline-1 outline-offset-1 outline-[#303741]',
        )}
      >
        {tone === 'blocked' ? (
          <span className="grid h-full place-items-center text-[7px] font-medium leading-none text-[#303741]">
            !
          </span>
        ) : null}
      </span>
      {tip ? (
        <span className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-20 w-44 -translate-x-1/2 border border-[#E6E9EC] bg-white px-2 py-1.5 text-left">
          <span className="block text-[12px] font-medium text-[#303741]">{stageName}</span>
          <span className={cn('mt-0.5 block', c04.metaSm)}>{stage.status}</span>
          {stage.progressLabel ? (
            <span className={cn('mt-0.5 block', c04.metaSm)}>{stage.progressLabel}</span>
          ) : null}
          <span className={cn('mt-0.5 block', c04.metaSm)}>
            Pending {stage.pendingWith || stage.owner || '-'}
          </span>
          <span className={cn('mt-0.5 block', c04.metaSm)}>
            Deadline {stage.deadline ? formatDeadline(stage.deadline) : '-'}
          </span>
        </span>
      ) : null}
    </button>
  )
}

export function PulseStageHeader() {
  return (
    <div
      className={cn('grid gap-3 border-b pb-1', c04.divider, c04.label)}
      style={{ gridTemplateColumns: 'minmax(200px, 240px) minmax(0, 1fr)' }}
    >
      <div className="py-1">项目</div>
      <div className="grid grid-cols-7 py-1">
        {STAGES.map((s) => (
          <div
            key={s.id}
            className={cn(
              'min-w-0 truncate text-center font-normal',
              s.id === 'contract' && 'font-medium text-[#66717D]',
            )}
            title={s.name}
          >
            {stageLabel(s.short)}
          </div>
        ))}
      </div>
    </div>
  )
}
