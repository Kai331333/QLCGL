import type { StageActivity } from '@/data/stageActivity'
import { SectionLabel } from '../shared'
import { cn } from '@/lib/utils'

/** Compact vertical stage activity timeline — newest first. */
export function StageActivityTimeline({ activities }: { activities: StageActivity[] }) {
  return (
    <section>
      <SectionLabel>阶段记录</SectionLabel>
      {activities.length === 0 ? (
        <div className="border border-border bg-[#fafafa] px-3 py-3">
          <div className="text-[12px] font-medium text-[#3F3F46]">暂无阶段记录</div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            阶段开始后，相关操作将记录在这里。
          </p>
        </div>
      ) : (
        <ol className="relative ms-1.5 border-s border-[#E4E4E7] ps-4">
          {activities.map((a, i) => {
            const last = i === activities.length - 1
            return (
              <li key={a.id} className={cn('relative', !last && 'pb-3.5')}>
                <span
                  aria-hidden
                  className="absolute -start-[19px] top-1.5 h-2 w-2 rounded-full border border-[#A1A1AA] bg-white"
                />
                <div className="text-[11px] tabular-nums text-muted-foreground">{a.timestamp}</div>
                <div className="mt-0.5 text-[13px] font-medium text-[#18181B]">{a.action}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#52525B]">
                  {a.category ? (
                    <>
                      <span>{a.category}</span>
                      <span className="text-[#D4D4D8]" aria-hidden>
                        ·
                      </span>
                    </>
                  ) : null}
                  <span>{a.actor}</span>
                  {a.outcome ? (
                    <>
                      <span className="text-[#D4D4D8]" aria-hidden>
                        ·
                      </span>
                      <span>{a.outcome}</span>
                    </>
                  ) : null}
                  {a.relatedRecord ? (
                    <>
                      <span className="text-[#D4D4D8]" aria-hidden>
                        ·
                      </span>
                      <span>{a.relatedRecord}</span>
                    </>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
