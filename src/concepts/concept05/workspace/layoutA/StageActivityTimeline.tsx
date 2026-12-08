import { compareActivitiesByTime, type StageActivity } from '@/data/stageActivity'
import { SectionLabel } from '../shared'
import { cn } from '@/lib/utils'

/** Stage activity timeline — oldest at the top, latest at the bottom. */
export function StageActivityTimeline({ activities }: { activities: StageActivity[] }) {
  const ordered = [...activities].sort(compareActivitiesByTime)
  return (
    <section>
      <SectionLabel>阶段动态</SectionLabel>
      {ordered.length === 0 ? (
        <div className="border border-border bg-[#fafafa] px-3 py-3">
          <div className="text-[12px] font-medium text-[#3F3F46]">暂无阶段动态</div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            阶段开始后，相关操作将记录在这里。
          </p>
        </div>
      ) : (
        <ol className="relative ms-1.5 border-s border-[#E4E4E7] ps-4">
          {ordered.map((a, i) => {
            const last = i === ordered.length - 1
            return (
              <li key={a.id} className={cn('relative', !last && 'pb-3.5')}>
                <span
                  aria-hidden
                  className="absolute -start-[19px] top-1.5 h-2 w-2 rounded-full border border-[#A1A1AA] bg-white"
                />
                <div className="text-[13px] leading-[18px]">
                  <span className="font-medium text-[#18181B]">{a.actor}</span>
                  <span className="text-[#3F3F46]"> {a.action}</span>
                </div>
                <div className="mt-0.5 text-[11px] font-normal tabular-nums text-[#A1A1AA]">
                  {a.timestamp}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
