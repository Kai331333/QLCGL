import { STAGES, getStage } from '@/data/stages'
import type { Project } from '@/data/types'
import { cn } from '@/lib/utils'
import { useCommand04 } from './Command04Context'
import { nodeTone, pickPriorityProject } from './shared'
import { c04 } from './tokens'
import { usePortfolio } from '@/state/portfolio-context'
import { MY_FOCUS_TODAY, type WorkItem } from '@/data/workItems'

function deadlineShort(item: WorkItem) {
  if (item.deadline.includes('今天')) return '今天'
  if (item.deadline.includes('明天')) return '明天'
  if (item.dateLabel) return item.dateLabel
  if (item.deadline.includes('本周')) return '本周'
  if (item.deadline.includes('天')) return item.deadline.replace(/^预计\s*/, '').slice(0, 8)
  return item.deadline.slice(0, 8)
}

function stageLabel(short: string) {
  if (short === '协议签署') return '协议'
  if (short === '返利支付') return '支付'
  return short
}

function healthLabel(h: Project['health']) {
  if (h === '存在风险') return '审批退回'
  if (h === '需要关注') return '需要关注'
  return h
}

/**
 * Layout C primary object — one priority project spotlight.
 * Other projects are secondary compact rows only.
 */
export function PrioritySpotlight() {
  const { filteredProjects } = usePortfolio()
  const {
    pulseProjects,
    selectPulseProject,
    selectPulseStage,
    selectTask,
    openTask,
    selectedWorkItemId,
    openFullLifecycle,
  } = useCommand04()

  const priority = pickPriorityProject(filteredProjects) ?? pulseProjects[0]
  if (!priority) {
    return <div className={cn('px-8 py-8', c04.meta)}>当前筛选下没有优先项目</div>
  }

  const current = priority.stages.find((s) => s.id === priority.currentStageId)!
  const related = MY_FOCUS_TODAY.filter((w) => w.projectId === priority.id)
  const others = pulseProjects.filter((p) => p.id !== priority.id).slice(0, 3)

  const statusLine =
    current.status === '已退回'
      ? '审批退回'
      : current.progressLabel?.includes('退回')
        ? '审批退回'
        : current.status

  return (
    <div className="flex min-h-full flex-col gap-6 px-8 py-4">
      {/* Spotlight */}
      <section className="min-w-0">
        <div className={cn(c04.label, 'tracking-wide')}>需要关注</div>
        <button
          type="button"
          onClick={() => selectPulseProject(priority)}
          className="mt-1.5 text-left"
        >
          <h2 className="text-[18px] leading-7 font-semibold tracking-tight text-[#303741]">
            {priority.name}
          </h2>
          <p className={cn('mt-1', c04.meta)}>
            {priority.region}
            <span className="mx-1.5 text-[#D7DCE2]">·</span>
            {healthLabel(priority.health)}
          </p>
        </button>

        {/* Single-project lifecycle */}
        <div className="mt-4 min-w-0">
          <div className="relative flex items-center justify-between gap-1">
            {STAGES.map((stage, index) => {
              const st = priority.stages.find((s) => s.id === stage.id)!
              const isCurrent = priority.currentStageId === stage.id
              const tone = nodeTone(st.status, isCurrent)
              return (
                <div key={stage.id} className="relative flex min-w-0 flex-1 flex-col items-center">
                  {index > 0 ? (
                    <span
                      className={cn(
                        'absolute top-[6px] right-1/2 left-[-50%] h-px',
                        index - 1 < STAGES.findIndex((s) => s.id === priority.currentStageId)
                          ? 'bg-[#66717D]'
                          : 'bg-[#E6E9EC]',
                      )}
                      aria-hidden
                    />
                  ) : null}
                  <button
                    type="button"
                    onClick={() => selectPulseStage(priority, stage.id)}
                    className="relative z-[1] flex h-3.5 w-3.5 items-center justify-center"
                    aria-label={stage.name}
                  >
                    <span
                      className={cn(
                        'block rounded-full border-[1.5px]',
                        isCurrent ? 'h-3 w-3' : 'h-2 w-2',
                        tone === 'done' && c04.nodeDone,
                        tone === 'current' && c04.nodeCurrent,
                        tone === 'todo' && c04.nodeTodo,
                        tone === 'blocked' && c04.nodeBlocked,
                      )}
                    >
                      {tone === 'blocked' ? (
                        <span className="grid h-full place-items-center text-[7px] font-medium leading-none">
                          !
                        </span>
                      ) : null}
                    </span>
                  </button>
                  <span
                    className={cn(
                      'mt-1.5 text-[11px]',
                      isCurrent ? 'font-medium text-[#303741]' : c04.metaSm,
                    )}
                  >
                    {stageLabel(stage.short)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Facts */}
        <div className="mt-5 grid max-w-xl grid-cols-3 gap-6">
          <div>
            <div className={c04.label}>当前</div>
            <div className={cn('mt-1', c04.itemTitle)}>{statusLine}</div>
          </div>
          <div>
            <div className={c04.label}>已停留</div>
            <div className={cn('mt-1', c04.itemTitle)}>{priority.dwellDays} 天</div>
          </div>
          <div>
            <div className={c04.label}>下一步</div>
            <div className={cn('mt-1', c04.itemTitle)}>{priority.nextStep}</div>
          </div>
        </div>
      </section>

      {/* Related work */}
      <section className="min-w-0">
        <h3 className={c04.sectionTitle}>与我相关的工作</h3>
        <ul className={cn(c04.headerToContent, 'max-w-xl')}>
          {related.length ? (
            related.map((item) => {
              const selected = selectedWorkItemId === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => selectTask(item)}
                    onDoubleClick={() => openTask(item)}
                    className={cn(
                      'flex w-full items-baseline justify-between gap-4 border-b py-2.5 text-left last:border-b-0',
                      c04.divider,
                      selected && c04.selectedBg,
                    )}
                  >
                    <span className={c04.taskTitle}>{item.action}</span>
                    <span className={cn('shrink-0 tabular-nums', c04.metaSm)}>
                      {deadlineShort(item)}
                    </span>
                  </button>
                </li>
              )
            })
          ) : (
            <li className={c04.meta}>暂无直接相关任务</li>
          )}
        </ul>
      </section>

      {/* Secondary projects */}
      <section className="min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className={c04.sectionTitle}>其他项目</h3>
          <button type="button" onClick={openFullLifecycle} className={c04.link}>
            查看全部项目 →
          </button>
        </div>
        <ul className={cn(c04.headerToContent, 'max-w-xl')}>
          {others.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => selectPulseProject(p)}
                className={cn(
                  'grid w-full grid-cols-[1fr_56px_56px] items-center gap-3 border-b py-2 text-left last:border-b-0',
                  c04.divider,
                )}
              >
                <span className={cn('truncate', c04.itemTitle)}>{p.name}</span>
                <span className={c04.metaSm}>
                  {stageLabel(getStage(p.currentStageId).short)}
                </span>
                <span className={c04.metaSm}>
                  {p.health === '需要关注' ? '关注' : p.health === '存在风险' ? '风险' : '正常'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
