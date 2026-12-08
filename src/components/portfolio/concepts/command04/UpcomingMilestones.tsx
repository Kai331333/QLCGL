import { cn } from '@/lib/utils'
import { useCommand04 } from './Command04Context'
import { c04 } from './tokens'

/** Compact upcoming list — Layout A only. */
export function UpcomingMilestones({
  className,
  showCta = true,
}: {
  className?: string
  showCta?: boolean
  vertical?: boolean
  agenda?: boolean
  strip?: boolean
}) {
  const { milestones, focusProjectId, selectMilestone, openTimeline } = useCommand04()

  return (
    <section className={cn('min-w-0', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={c04.sectionTitle}>接下来 14 天</h2>
        {showCta ? (
          <button type="button" onClick={openTimeline} className={c04.link}>
            查看时间线 →
          </button>
        ) : null}
      </div>

      <div className={cn(c04.headerToContent, 'flex flex-wrap gap-x-6 gap-y-3')}>
        {milestones.map((m) => {
          const related = focusProjectId === m.projectId
          const dimmed = !!focusProjectId && !related
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => selectMilestone(m)}
              className={cn('max-w-[180px] text-left', dimmed && 'text-[#A5ADB7]')}
            >
              <span className={cn('block tabular-nums', dimmed ? 'text-[12px] text-[#BCC3CB]' : c04.metaSm)}>
                {m.label}
              </span>
              <span className={cn('mt-0.5 block truncate', dimmed ? 'text-[14px] font-medium text-[#A5ADB7]' : c04.itemTitle)}>
                {m.title}
              </span>
              <span className={cn('mt-0.5 block truncate', dimmed ? 'text-[12px] text-[#BCC3CB]' : c04.meta)}>
                {m.projectName}
              </span>
            </button>
          )
        })}
        {!milestones.length ? <span className={c04.meta}>未来 14 天暂无关键节点</span> : null}
      </div>
    </section>
  )
}
