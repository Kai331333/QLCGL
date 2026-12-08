import { getStage } from '@/data/stages'
import { cn } from '@/lib/utils'
import { useCommand04 } from './Command04Context'
import {
  milestonePct,
  timelineSegments,
  todayMarkerPct,
} from './shared'
import { c04 } from './tokens'

function shortName(name: string) {
  return name
    .replace(/合作项目$/, '')
    .replace(/准入项目$/, '')
    .replace(/项目$/, '')
    .slice(0, 6)
}

function barClass(status: string, isCurrent: boolean) {
  if (status === '已退回') return c04.barBlocked
  if (isCurrent) return cn(c04.barCurrent, 'text-white')
  if (status === '已完成') return cn(c04.barDone, 'text-white')
  return cn(c04.barFuture, 'text-[#66717D]')
}

/**
 * Layout B primary object — multi-project mini Gantt (Nov–Dec).
 * Concept 04 only; does not reuse Portfolio Lifecycle list.
 */
export function MiniTimeline() {
  const { pulseProjects, selectPulseProject, selectPulseStage, openTimeline } = useCommand04()
  const todayPct = todayMarkerPct()

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className={c04.sectionTitle}>项目时间线</h2>
          <p className={cn('mt-1', c04.meta)}>11 月 – 12 月 · 阶段区间与关键节点</p>
        </div>
        <button type="button" onClick={openTimeline} className={c04.link}>
          查看完整时间线 →
        </button>
      </div>

      <div className={cn(c04.headerToContent, 'min-w-0 border', c04.divider, 'bg-white')}>
        {/* Month / day axis */}
        <div className="grid grid-cols-[120px_1fr] border-b border-[#E6E9EC]">
          <div className="px-3 py-2" />
          <div className="relative min-w-0 px-2 py-2">
            <div className="mb-1 flex text-[11px] font-medium tracking-wide text-[#9099A3]">
              <span className="w-[60%]">NOV</span>
              <span className="w-[40%]">DEC</span>
            </div>
            <div className="flex text-[10px] tabular-nums text-[#9099A3]">
              {['10', '15', '20', '25', '30', '05', '10'].map((d, i) => (
                <span key={`${d}-${i}`} className="flex-1 text-center">
                  {d}
                </span>
              ))}
            </div>
          </div>
        </div>

        {pulseProjects.map((project) => {
          const segments = timelineSegments(project)
          const marks = project.milestones
            .map((m) => {
              const date = new Date(`${m.date}T00:00:00`)
              const pct = milestonePct(date)
              return pct == null ? null : { ...m, pct }
            })
            .filter(Boolean) as Array<{ id: string; title: string; stageId?: string; pct: number }>

          return (
            <div
              key={project.id}
              className="grid grid-cols-[120px_1fr] border-b border-[#EEF0F2] last:border-b-0"
            >
              <button
                type="button"
                onClick={() => selectPulseProject(project)}
                className="px-3 py-3 text-left"
              >
                <span className={cn('block truncate', c04.itemTitle)}>{shortName(project.name)}</span>
                <span className={cn('mt-0.5 block truncate', c04.metaSm)}>
                  {getStage(project.currentStageId).short === '协议签署'
                    ? '协议'
                    : getStage(project.currentStageId).short}
                </span>
              </button>

              <div className="relative min-h-[44px] min-w-0 px-2 py-3">
                {/* today marker */}
                <div className="relative h-5 w-full">
                  <div
                    className="pointer-events-none absolute top-[-6px] bottom-[-6px] z-[1] w-px bg-[#303741]/30"
                    style={{ left: `${todayPct}%` }}
                    aria-hidden
                  />
                  {segments.map((seg) => (
                    <button
                      key={seg.stageId}
                      type="button"
                      title={seg.short}
                      onClick={() => selectPulseStage(project, seg.stageId)}
                      className={cn(
                        'absolute top-0 z-[2] flex h-5 items-center overflow-hidden px-1.5 text-[10px] leading-none',
                        barClass(seg.status, seg.isCurrent),
                      )}
                      style={{ left: `${seg.leftPct}%`, width: `${seg.widthPct}%` }}
                    >
                      <span className="truncate">{seg.short}</span>
                    </button>
                  ))}

                  {marks.map((m) => (
                    <span
                      key={m.id}
                      title={m.title}
                      className="absolute top-1/2 z-[3] h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#303741]"
                      style={{ left: `${m.pct}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
