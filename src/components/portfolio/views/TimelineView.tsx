import { useState } from 'react'
import { getStage } from '@/data/stages'
import type { Project } from '@/data/types'
import { PROTOTYPE_TODAY, cn } from '@/lib/utils'
import { usePortfolio } from '@/state/portfolio-context'
import { HealthBadge } from '../HealthBadge'
import { Button } from '@/components/ui/button'
import { ChevronDown, ChevronRight } from 'lucide-react'

const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']

function pct(monthIndex: number) {
  return `${(monthIndex / 12) * 100}%`
}

function widthPct(start: number, end: number) {
  return `${(Math.max(end - start, 0.4) / 12) * 100}%`
}

export function TimelineView() {
  const { filteredProjects, selection, selectProject } = usePortfolio()
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  if (!filteredProjects.length) {
    return <div className="grid h-full place-items-center text-sm text-muted-foreground">当前筛选条件下没有项目</div>
  }

  const todayPct =
    ((PROTOTYPE_TODAY.getMonth() + PROTOTYPE_TODAY.getDate() / 30) / 12) * 100

  return (
    <div className="h-full overflow-auto">
      <table className="min-w-[1100px] w-max border-collapse">
        <thead>
          <tr className="sticky top-0 z-[2] bg-secondary text-[11px] text-muted-foreground">
            <th className="sticky left-0 z-[3] min-w-[220px] border-b border-r border-border bg-secondary px-3 py-2 text-left font-medium">
              项目
            </th>
            {MONTHS.map((m) => (
              <th key={m} className="min-w-[72px] border-b border-border px-1 py-2 text-center font-medium">
                {m}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filteredProjects.map((project) => {
            const open = expanded[project.id]
            const selected = selection?.projectId === project.id
            return (
              <TimelineProjectRows
                key={project.id}
                project={project}
                open={!!open}
                selected={selected}
                todayPct={todayPct}
                onToggle={() => setExpanded((s) => ({ ...s, [project.id]: !s[project.id] }))}
                onSelect={() => selectProject(project.id)}
              />
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function TimelineProjectRows({
  project,
  open,
  selected,
  todayPct,
  onToggle,
  onSelect,
}: {
  project: Project
  open: boolean
  selected: boolean
  todayPct: number
  onToggle: () => void
  onSelect: () => void
}) {
  const current = project.stages.find((s) => s.id === project.currentStageId)

  return (
    <>
      <tr className={cn(selected && 'bg-[color-mix(in_srgb,var(--primary)_6%,white)]')}>
        <td className="sticky left-0 z-[1] border-b border-r border-border bg-card px-2 py-2">
          <div className="flex items-start gap-1">
            <Button type="button" variant="ghost" size="icon" className="mt-0.5 h-6 w-6" onClick={onToggle} aria-label="展开阶段">
              {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </Button>
            <button type="button" className="min-w-0 flex-1 text-left" onClick={onSelect}>
              <div className="text-[13px] font-semibold">{project.name}</div>
              <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
                <span>{getStage(project.currentStageId).short}</span>
                <HealthBadge health={project.health} />
              </div>
            </button>
          </div>
        </td>
        <td colSpan={12} className="border-b border-border p-0">
          <div className="relative h-14" style={{ width: 12 * 72 }}>
            <div
              className="absolute inset-y-0 w-px bg-risk"
              style={{ left: `${todayPct}%` }}
              title="今日"
            >
              <span className="absolute top-0 left-1 text-[10px] font-semibold text-risk">今日</span>
            </div>
            <div
              className="absolute top-[18px] h-5 rounded-sm bg-[#9db4c4] text-[10px] leading-5 text-white"
              style={{ left: pct(project.planStart), width: widthPct(project.planStart, project.planEnd) }}
            >
              <span className="px-2">计划</span>
            </div>
            {current?.rangeStart != null && current.rangeEnd != null ? (
              <div
                className="absolute top-[18px] h-5 rounded-sm bg-primary text-[10px] leading-5 text-white"
                style={{ left: pct(current.rangeStart), width: widthPct(current.rangeStart, current.rangeEnd) }}
              >
                <span className="px-2">{getStage(project.currentStageId).short}</span>
              </div>
            ) : null}
            {project.milestones.map((m) => {
              const d = new Date(`${m.date}T00:00:00`)
              const left = ((d.getMonth() + d.getDate() / 30) / 12) * 100
              return (
                <span
                  key={m.id}
                  className="absolute top-2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-b-[8px] border-x-transparent border-b-warning"
                  style={{ left: `${left}%` }}
                  title={m.title}
                />
              )
            })}
          </div>
        </td>
      </tr>
      {open
        ? project.stages
            .filter((s) => s.rangeStart != null && s.rangeEnd != null)
            .map((stage) => (
              <tr key={stage.id} className="bg-secondary/40">
                <td className="sticky left-0 z-[1] border-b border-r border-border bg-secondary px-3 py-1.5 pl-10 text-[11px] text-muted-foreground">
                  {getStage(stage.id).name} · {stage.status}
                </td>
                <td colSpan={12} className="border-b border-border p-0">
                  <div className="relative h-9" style={{ width: 12 * 72 }}>
                    <div
                      className={cn(
                        'absolute top-2 h-4 rounded-sm text-[10px] leading-4 text-white',
                        stage.id === project.currentStageId ? 'bg-primary' : 'bg-[#7a93a5]',
                      )}
                      style={{ left: pct(stage.rangeStart!), width: widthPct(stage.rangeStart!, stage.rangeEnd!) }}
                    >
                      <span className="px-2">{getStage(stage.id).short}</span>
                    </div>
                  </div>
                </td>
              </tr>
            ))
        : null}
    </>
  )
}
