import { STAGES, getStage } from '@/data/stages'
import type { Project } from '@/data/types'
import { MY_FOCUS_TODAY } from '@/data/workItems'
import { cn } from '@/lib/utils'
import { useCommand04 } from './Command04Context'
import { nodeTone } from './shared'
import { c04 } from './tokens'

function stageLabel(short: string) {
  if (short === '协议签署') return '协议'
  if (short === '返利支付') return '支付'
  return short
}

function deadlineShort(text: string) {
  if (text.includes('今天')) return '今天'
  if (text.includes('明天')) return '明天'
  if (text.includes('本周')) return '本周'
  if (text.includes('天')) return text.replace(/^预计\s*/, '').slice(0, 8)
  return text.slice(0, 8)
}

function nearestMilestone(project: Project) {
  const sorted = [...project.milestones].sort((a, b) => a.date.localeCompare(b.date))
  return sorted[0] ?? null
}

function MiniLifecycle({
  project,
  onSelectStage,
}: {
  project: Project
  onSelectStage: (stageId: Project['currentStageId']) => void
}) {
  const currentIdx = STAGES.findIndex((s) => s.id === project.currentStageId)
  return (
    <div className="relative flex items-center justify-between gap-0.5">
      {STAGES.map((stage, index) => {
        const st = project.stages.find((s) => s.id === stage.id)!
        const isCurrent = project.currentStageId === stage.id
        const tone = nodeTone(st.status, isCurrent)
        return (
          <div key={stage.id} className="relative flex min-w-0 flex-1 justify-center">
            {index > 0 ? (
              <span
                className={cn(
                  'absolute top-1/2 right-1/2 left-[-50%] h-px -translate-y-1/2',
                  index - 1 < currentIdx ? 'bg-[#66717D]' : 'bg-[#E6E9EC]',
                )}
                aria-hidden
              />
            ) : null}
            <button
              type="button"
              onClick={() => onSelectStage(stage.id)}
              className="relative z-[1] flex h-3 w-3 items-center justify-center"
              aria-label={stage.name}
            >
              <span
                className={cn(
                  'block rounded-full border-[1.5px]',
                  isCurrent ? 'h-2.5 w-2.5' : 'h-1.5 w-1.5',
                  tone === 'done' && c04.nodeDone,
                  tone === 'current' && c04.nodeCurrent,
                  tone === 'todo' && c04.nodeTodo,
                  tone === 'blocked' && c04.nodeBlocked,
                )}
              >
                {tone === 'blocked' ? (
                  <span className="grid h-full place-items-center text-[6px] font-medium leading-none">!</span>
                ) : null}
              </span>
            </button>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Layout D — project-centric 2×2 tiles.
 * Portfolio context + personal action merged per project.
 */
export function ProjectTiles() {
  const {
    pulseProjects,
    selectPulseProject,
    selectPulseStage,
    selectTask,
    selectedWorkItemId,
    openFullLifecycle,
  } = useCommand04()

  return (
    <div className={cn('flex min-h-full flex-col', c04.pagePad)}>
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <h2 className={c04.sectionTitle}>项目</h2>
          <p className={cn('mt-1', c04.meta)}>按项目查看进展与相关工作</p>
        </div>
        <button type="button" onClick={openFullLifecycle} className={c04.link}>
          查看全部项目 →
        </button>
      </div>

      <div className="grid min-w-0 flex-1 grid-cols-2 gap-3">
        {pulseProjects.map((project) => {
          const work = MY_FOCUS_TODAY.find((w) => w.projectId === project.id)
          const milestone = nearestMilestone(project)
          const stageShort = stageLabel(getStage(project.currentStageId).short)

          return (
            <article
              key={project.id}
              className={cn('flex min-h-0 flex-col', c04.cardRadius, c04.cardBorder, c04.cardPad, 'bg-white')}
            >
              <button type="button" onClick={() => selectPulseProject(project)} className="text-left">
                <div className={cn('truncate', c04.itemTitle)}>{project.name}</div>
                <div className={cn('mt-1', c04.metaSm)}>
                  {project.region}
                  <span className="mx-1.5 text-[#D7DCE2]">·</span>
                  {project.health}
                </div>
              </button>

              <div className="mt-3">
                <MiniLifecycle
                  project={project}
                  onSelectStage={(id) => selectPulseStage(project, id)}
                />
                <div className={cn('mt-1.5 text-center', c04.metaSm)}>{stageShort}</div>
              </div>

              <div className="mt-4 border-t border-[#EEF0F2] pt-3">
                <div className={c04.label}>我的工作</div>
                {work ? (
                  <button
                    type="button"
                    onClick={() => selectTask(work)}
                    className={cn(
                      'mt-1 w-full text-left',
                      selectedWorkItemId === work.id && c04.selectedBg,
                    )}
                  >
                    <div className={cn('truncate', c04.taskTitle)}>{work.action}</div>
                    <div className={cn('mt-0.5', c04.metaSm)}>{deadlineShort(work.deadline)}</div>
                  </button>
                ) : (
                  <div className={cn('mt-1', c04.metaSm)}>暂无直接任务</div>
                )}
              </div>

              <div className="mt-3">
                <div className={c04.label}>下一节点</div>
                {milestone ? (
                  <div className={cn('mt-1', c04.meta)}>
                    {milestone.title}
                    <span className="mx-1.5 text-[#D7DCE2]">·</span>
                    <span className="tabular-nums">
                      {milestone.date.slice(5).replace('-', '/')}
                    </span>
                  </div>
                ) : (
                  <div className={cn('mt-1', c04.metaSm)}>—</div>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
