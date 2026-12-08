import { cn } from '@/lib/utils'
import { useCommand04 } from './Command04Context'
import { CompactLifecycleRow, PulseStageHeader } from './CompactLifecycleRow'
import { c04 } from './tokens'

/** Layout A — compact portfolio lifecycle list (4 rows). */
export function PortfolioPulse({
  className,
  showCta = true,
}: {
  className?: string
  showCta?: boolean
  editorial?: boolean
  tone?: string
}) {
  const {
    pulseProjects,
    summary,
    focusProjectId,
    focusStageId,
    selectPulseProject,
    selectPulseStage,
    openFullLifecycle,
  } = useCommand04()

  return (
    <section className={cn('min-w-0', className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className={c04.sectionTitle}>项目动态</h2>
          <p className={cn('mt-1', c04.meta)}>
            {summary.active} 个进行中
            <span className="mx-1.5 text-[#D7DCE2]">·</span>
            {summary.watch} 个需要关注
            <span className="mx-1.5 text-[#D7DCE2]">·</span>
            {summary.risk} 个风险
          </p>
        </div>
        {showCta ? (
          <button type="button" onClick={openFullLifecycle} className={c04.link}>
            查看全部项目 →
          </button>
        ) : null}
      </div>

      <div className={cn(c04.headerToContent, 'w-full min-w-0')}>
        <PulseStageHeader />
        {!pulseProjects.length ? (
          <div className={cn('py-6 text-center', c04.meta)}>当前筛选下没有优先项目</div>
        ) : (
          <div className={cn('divide-y', c04.divider)}>
            {pulseProjects.map((project) => (
              <CompactLifecycleRow
                key={project.id}
                project={project}
                selected={focusProjectId === project.id}
                selectedStageId={focusProjectId === project.id ? focusStageId : undefined}
                onSelectProject={() => selectPulseProject(project)}
                onSelectStage={(id) => selectPulseStage(project, id)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
