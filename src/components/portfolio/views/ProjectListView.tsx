import { useMemo, useState, type ReactNode } from 'react'
import { getStage } from '@/data/stages'
import type { Project } from '@/data/types'
import { formatDeadline, cn } from '@/lib/utils'
import { usePortfolio, type ListSortKey } from '@/state/portfolio-context'
import { HealthBadge } from '../HealthBadge'

const COLUMNS: Array<{ key: ListSortKey; label: string; defaultOn?: boolean }> = [
  { key: 'name', label: '项目', defaultOn: true },
  { key: 'region', label: '区域', defaultOn: true },
  { key: 'stage', label: '当前阶段', defaultOn: true },
  { key: 'progress', label: '阶段进度', defaultOn: true },
  { key: 'pendingWith', label: 'Pending With', defaultOn: true },
  { key: 'health', label: '健康度', defaultOn: true },
  { key: 'nextStep', label: '下一节点', defaultOn: true },
  { key: 'deadline', label: 'Deadline', defaultOn: true },
  { key: 'updatedAt', label: '最后更新', defaultOn: true },
]

function sortValue(project: Project, key: ListSortKey) {
  switch (key) {
    case 'name':
      return project.name
    case 'region':
      return project.region
    case 'stage':
      return getStage(project.currentStageId).name
    case 'progress':
      return project.stages.find((s) => s.id === project.currentStageId)?.progressLabel || String(project.progress)
    case 'pendingWith':
      return project.pendingWith
    case 'health':
      return project.health
    case 'nextStep':
      return project.nextStep
    case 'deadline':
      return project.deadline
    case 'updatedAt':
      return project.updatedAt
  }
}

/** Operational project register — precision / management view. */
export function ProjectListView() {
  const { filteredProjects, selection, selectProject, listSort, toggleSort } = usePortfolio()
  const [visible, setVisible] = useState<Record<ListSortKey, boolean>>(() =>
    Object.fromEntries(COLUMNS.map((c) => [c.key, c.defaultOn !== false])) as Record<ListSortKey, boolean>,
  )
  const [configOpen, setConfigOpen] = useState(false)

  const activeCols = COLUMNS.filter((c) => visible[c.key])

  const rows = useMemo(() => {
    const sorted = [...filteredProjects]
    sorted.sort((a, b) => {
      const av = sortValue(a, listSort.key)
      const bv = sortValue(b, listSort.key)
      const cmp = String(av).localeCompare(String(bv), 'zh')
      return listSort.dir === 'asc' ? cmp : -cmp
    })
    return sorted
  }, [filteredProjects, listSort])

  if (!rows.length) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted-foreground">
        当前筛选条件下没有项目
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative shrink-0 px-6 pb-2">
        <button
          type="button"
          className="text-[11px] text-muted-foreground hover:text-foreground"
          onClick={() => setConfigOpen((v) => !v)}
        >
          配置列
        </button>
        {configOpen ? (
          <div className="absolute top-6 left-6 z-10 border border-border bg-card p-3 shadow-sm">
            <div className="mb-2 text-[11px] font-medium text-muted-foreground">显示列</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              {COLUMNS.map((col) => (
                <label key={col.key} className="flex items-center gap-2 text-[12px]">
                  <input
                    type="checkbox"
                    checked={!!visible[col.key]}
                    disabled={col.key === 'name'}
                    onChange={() =>
                      setVisible((s) => ({ ...s, [col.key]: !s[col.key] }))
                    }
                  />
                  {col.label}
                </label>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="min-w-[1080px] w-full border-collapse text-left">
          <thead>
            <tr className="sticky top-0 z-[1] bg-[#f1f1ef] text-xs text-muted-foreground">
              {activeCols.map((col) => (
                <th key={col.key} className="border-b border-border px-3 py-2 font-medium">
                  <button type="button" className="hover:text-foreground" onClick={() => toggleSort(col.key)}>
                    {col.label}
                    {listSort.key === col.key ? (listSort.dir === 'asc' ? ' ↑' : ' ↓') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((project) => {
              const stage = project.stages.find((s) => s.id === project.currentStageId)
              const selected = selection?.projectId === project.id
              const cells: Record<ListSortKey, ReactNode> = {
                name: (
                  <>
                    <div className="font-semibold">{project.name}</div>
                    <div className="text-[11px] text-muted-foreground">负责人 {project.owner}</div>
                  </>
                ),
                region: project.region,
                stage: getStage(project.currentStageId).short,
                progress: stage?.progressLabel || `${project.progress}%`,
                pendingWith: project.pendingWith,
                health: <HealthBadge health={project.health} />,
                nextStep: project.nextStep,
                deadline: formatDeadline(project.deadline),
                updatedAt: <span className="text-muted-foreground">{project.updatedAt}</span>,
              }

              return (
                <tr
                  key={project.id}
                  className={cn(
                    'cursor-pointer border-b border-border hover:bg-[#f1f1ef]/60',
                    selected && 'bg-[#f1f1ef]',
                  )}
                  onClick={() => selectProject(project.id)}
                >
                  {activeCols.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-3 py-2.5',
                        col.key !== 'name' && col.key !== 'nextStep' && 'whitespace-nowrap',
                      )}
                    >
                      {cells[col.key]}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
