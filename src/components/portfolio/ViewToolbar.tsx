import type { PortfolioViewId } from '@/data/types'
import { usePortfolio } from '@/state/portfolio-context'
import { cn } from '@/lib/utils'

const VIEWS: Array<{ id: PortfolioViewId; label: string; en: string }> = [
  { id: 'lifecycle', label: '项目全景', en: 'Portfolio Lifecycle' },
  { id: 'landscape', label: '项目地图', en: 'Project Landscape' },
  { id: 'timeline', label: '层级时间线', en: 'Expandable Gantt' },
  { id: 'stage-board', label: '阶段分布', en: 'Stage Board' },
  { id: 'list', label: '项目列表', en: 'Project Register' },
]

/** Persistent portfolio representation switcher — shared filters/selection preserved. */
export function ViewToolbar() {
  const { view, setView, filteredProjects, projects } = usePortfolio()

  return (
    <div className="flex shrink-0 items-end justify-between gap-4 border-b border-border px-6">
      <div className="inline-flex items-end gap-0" role="tablist" aria-label="组合视图">
        {VIEWS.map((v) => {
          const active = view === v.id
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setView(v.id)}
              className={cn(
                'px-3 pb-2.5 pt-1 text-left transition-colors',
                active
                  ? 'border-b-2 border-[#202020] text-foreground'
                  : 'border-b-2 border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              <div className={cn('text-[13px]', active ? 'font-semibold' : 'font-medium')}>{v.label}</div>
              <div className="text-[10px] text-muted-foreground">{v.en}</div>
            </button>
          )
        })}
      </div>
      <div className="pb-2.5 text-[11px] text-muted-foreground">
        {filteredProjects.length}/{projects.length} 项目
      </div>
    </div>
  )
}
