import type { Project } from '@/data/types'
import { WORKSPACE_ACTOR, WORKSPACE_LAYOUTS, type WorkspaceLayoutId } from '@/data/projectWorkspace'
import { getStage } from '@/data/stages'
import { HealthBadge } from '@/components/portfolio/HealthBadge'
import { usePortfolio } from '@/state/portfolio-context'
import { cn } from '@/lib/utils'
import { useNavigate } from 'react-router-dom'

export function ProjectWorkspaceHeader({
  project,
  layout,
  onLayoutChange,
}: {
  project: Project
  layout: WorkspaceLayoutId
  onLayoutChange: (id: WorkspaceLayoutId) => void
}) {
  const navigate = useNavigate()
  const { setHomepageConcept, setCommandZone } = usePortfolio()

  const goHome = () => {
    setHomepageConcept('command')
    setCommandZone('home')
    navigate('/')
  }
  const goPortfolio = () => {
    setHomepageConcept('command')
    setCommandZone('portfolio')
    navigate('/')
  }

  const layoutSwitcher = (
    <div
      className="inline-flex items-center gap-0.5 border border-border p-0.5"
      role="group"
      aria-label="工作区布局探索"
    >
      {WORKSPACE_LAYOUTS.map((item) => (
        <button
          key={item.id}
          type="button"
          title={item.name}
          onClick={() => onLayoutChange(item.id)}
          className={cn(
            'min-w-7 px-2 py-1 text-[11px] font-medium transition-colors',
            layout === item.id
              ? 'bg-[#181818] text-white'
              : 'text-muted-foreground hover:bg-[#f1f1ef] hover:text-foreground',
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  )

  // Layout A — match Portfolio Workspace header geometry
  if (layout === 'A') {
    return (
      <header className="shrink-0 border-b border-[#E3E7EA] bg-white px-8">
        <div className="flex h-14 items-center gap-x-4">
          <nav
            aria-label="面包屑"
            className="flex min-w-0 items-center gap-1.5 text-[18px] leading-[26px] tracking-tight"
          >
            <button
              type="button"
              onClick={goHome}
              className="shrink-0 text-[18px] leading-[26px] font-normal text-[#71717A] hover:text-[#3F3F46] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
            >
              工作总览
            </button>
            <span className="shrink-0 font-normal text-[#D4D4D8]" aria-hidden>
              /
            </span>
            <button
              type="button"
              onClick={goPortfolio}
              className="shrink-0 text-[18px] leading-[26px] font-normal text-[#71717A] hover:text-[#3F3F46] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
            >
              项目组合
            </button>
            <span className="shrink-0 font-normal text-[#D4D4D8]" aria-hidden>
              /
            </span>
            <h1 className="min-w-0 truncate text-[18px] leading-[26px] font-semibold text-[#303741]">
              {project.name}
            </h1>
          </nav>
          <div className="ml-auto shrink-0">{layoutSwitcher}</div>
        </div>
      </header>
    )
  }

  // Layouts B/C/D — preserve prior header treatment
  return (
    <header className="shrink-0 border-b border-border bg-white px-5 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <nav
            aria-label="面包屑"
            className="flex min-w-0 items-center gap-1.5 text-[18px] leading-[26px] tracking-tight"
          >
            <button
              type="button"
              onClick={goHome}
              className="shrink-0 text-[18px] leading-[26px] font-normal text-[#71717A] hover:text-[#3F3F46] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
            >
              工作总览
            </button>
            <span className="shrink-0 font-normal text-[#D4D4D8]" aria-hidden>
              /
            </span>
            <button
              type="button"
              onClick={goPortfolio}
              className="shrink-0 text-[18px] leading-[26px] font-normal text-[#71717A] hover:text-[#3F3F46] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
            >
              项目组合
            </button>
            <span className="shrink-0 font-normal text-[#D4D4D8]" aria-hidden>
              /
            </span>
            <h1 className="min-w-0 truncate text-[18px] leading-[26px] font-semibold text-[#303741]">
              {project.name}
            </h1>
          </nav>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#3F3F46]">
            <span>{project.region}</span>
            <HealthBadge health={project.health} />
            <span className="tabular-nums">{project.progress}%</span>
            <span>负责人 {project.owner}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
            <span>
              <span className="text-muted-foreground">项目当前阶段</span>{' '}
              <span className="font-medium text-[#18181B]">{getStage(project.currentStageId).name}</span>
            </span>
            <span>
              <span className="text-muted-foreground">我的职责</span>{' '}
              <span className="font-medium text-[#18181B]">{WORKSPACE_ACTOR.role}</span>
              <span className="text-muted-foreground"> · {WORKSPACE_ACTOR.org}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          {layoutSwitcher}
          <div className="max-w-[200px] text-right text-[10px] leading-snug text-muted-foreground">
            {WORKSPACE_LAYOUTS.find((l) => l.id === layout)?.name}
          </div>
        </div>
      </div>
    </header>
  )
}
