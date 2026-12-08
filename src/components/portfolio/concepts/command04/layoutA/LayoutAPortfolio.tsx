import { cn } from '@/lib/utils'
import { useCommand04 } from '../Command04Context'
import { LayoutALifecycleRow, LayoutAStageHeader } from './LayoutALifecycleRow'
import { TooltipProvider } from '@/components/ui/tooltip'
import { a04, OWNERSHIP_COL } from './tokens'

export function LayoutAPortfolio() {
  const { pulseProjects, summary, openFullLifecycle } = useCommand04()

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className={a04.sectionTitle}>项目动态</h2>
          <p className={cn('mt-1 text-[12px] leading-[18px]', a04.secondary)}>
            <span className="font-medium text-[#18181B]">{summary.active}</span> 个进行中
            <span className="mx-1.5 text-[#E4E4E7]">·</span>
            <span className="font-medium text-[#B45309]">{summary.watch}</span> 个需要关注
            <span className="mx-1.5 text-[#E4E4E7]">·</span>
            <span className="font-medium text-[#B45353]">{summary.risk}</span> 个风险
          </p>
        </div>
        <button type="button" onClick={openFullLifecycle} className={a04.link}>
          查看全部项目 →
        </button>
      </div>

      <TooltipProvider delayDuration={120} skipDelayDuration={80}>
        <div className="relative mt-2.5 w-full min-w-0 rounded-lg border border-[#E4E4E7] bg-white px-3 pt-1.5 pb-0.5">
          {/* Ambient ownership tint — no boxed edges */}
          <div
            className="pointer-events-none absolute inset-0 z-0 grid gap-3"
            style={{ gridTemplateColumns: 'minmax(200px, 236px) minmax(0, 1fr)' }}
            aria-hidden
          >
            <div />
            <div className="relative min-w-0">
              <div
                className={cn('absolute inset-y-0', a04.mineCol)}
                style={{ left: OWNERSHIP_COL.left, width: OWNERSHIP_COL.width }}
              />
            </div>
          </div>

          <div className="relative z-[1]">
            <LayoutAStageHeader />
            {!pulseProjects.length ? (
              <div className={cn('py-8 text-center', a04.meta)}>当前筛选下没有优先项目</div>
            ) : (
              <div>
                {pulseProjects.map((project) => (
                  <LayoutALifecycleRow key={project.id} project={project} />
                ))}
              </div>
            )}
          </div>
        </div>
      </TooltipProvider>
    </section>
  )
}
