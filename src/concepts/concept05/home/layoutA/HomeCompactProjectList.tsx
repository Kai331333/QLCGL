import { useMemo, useState } from 'react'
import { getStage, STAGES } from '@/data/stages'
import type { Project, StageId } from '@/data/types'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { useLayoutA } from './LayoutAContext'
import {
  cycleSortDir,
  SortableColumnHeader,
  type CompactListSortDir,
} from './SortableColumnHeader'
import { a04 } from './tokens'

type CompactListSortField = 'name' | 'stage' | 'nextStep'

type SortState = { field: CompactListSortField; dir: CompactListSortDir }

const STAGE_RANK = Object.fromEntries(STAGES.map((s, i) => [s.id, i])) as Record<StageId, number>

function deadlineMs(iso?: string): number | null {
  if (!iso) return null
  const t = new Date(`${iso}T00:00:00`).getTime()
  return Number.isNaN(t) ? null : t
}

/** Prefer earliest milestone date on the project; fall back to project.deadline. */
function nextMilestoneMs(project: Project): number | null {
  const times = project.milestones
    .map((m) => deadlineMs(m.date))
    .filter((t): t is number => t != null)
  if (times.length) return Math.min(...times)
  return deadlineMs(project.deadline)
}

function compareProjects(a: Project, b: Project, field: CompactListSortField, dir: 'asc' | 'desc') {
  const sign = dir === 'asc' ? 1 : -1
  switch (field) {
    case 'name':
      return a.name.localeCompare(b.name, 'zh-CN') * sign
    case 'stage':
      return ((STAGE_RANK[a.currentStageId] ?? 99) - (STAGE_RANK[b.currentStageId] ?? 99)) * sign
    case 'nextStep': {
      const da = nextMilestoneMs(a)
      const db = nextMilestoneMs(b)
      if (da == null && db == null) return 0
      if (da == null) return 1
      if (db == null) return -1
      return (da - db) * sign
    }
    default:
      return 0
  }
}

function sortCompactList(projects: Project[], sort: SortState): Project[] {
  if (!sort.dir) return projects
  const indexed = projects.map((project, index) => ({ project, index }))
  indexed.sort((a, b) => {
    const primary = compareProjects(a.project, b.project, sort.field, sort.dir as 'asc' | 'desc')
    if (primary !== 0) return primary
    const byName = a.project.name.localeCompare(b.project.name, 'zh-CN')
    if (byName !== 0) return byName
    return a.index - b.index
  })
  return indexed.map((x) => x.project)
}

const COLUMNS: Array<{ id: CompactListSortField; label: string }> = [
  { id: 'name', label: '项目' },
  { id: 'stage', label: '当前阶段' },
  { id: 'nextStep', label: '下一节点' },
]

/**
 * Home-only compact project list with ReUI-style sortable headers.
 * Does not modify Portfolio ProjectListView layout.
 */
export function HomeCompactProjectList() {
  const { filteredProjects } = useConcept05()
  const { openProject, drawerOpen, selectedProjectId, setReturnFocus } = useLayoutA()
  const [sort, setSort] = useState<SortState>({ field: 'stage', dir: false })

  const rows = useMemo(
    () => sortCompactList(filteredProjects, sort),
    [filteredProjects, sort],
  )

  const onHeaderSort = (field: CompactListSortField) => {
    setSort((prev) => ({
      field,
      dir: cycleSortDir(prev.field === field ? prev.dir : false, prev.field === field),
    }))
  }

  if (!filteredProjects.length) {
    return <div className={cn('grid h-full place-items-center', a04.meta)}>当前筛选下没有项目</div>
  }

  return (
    <div
      className={cn(
        'h-full min-h-0 overflow-x-hidden overflow-y-auto',
        '[scrollbar-width:none] [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-0',
      )}
    >
      <table className="w-full table-fixed border-collapse text-left">
        <colgroup>
          <col style={{ width: '44%' }} />
          <col style={{ width: '20%' }} />
          <col style={{ width: '36%' }} />
        </colgroup>
        <thead className="sticky top-0 z-[1] bg-white">
          <tr className="border-b border-[#E4E4E7]">
            {COLUMNS.map((col) => (
              <th key={col.id} className="px-1 py-1.5 font-medium">
                <SortableColumnHeader
                  label={col.label}
                  sorted={sort.field === col.id ? sort.dir : false}
                  onSort={() => onHeaderSort(col.id)}
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((project) => {
            const selected = drawerOpen && selectedProjectId === project.id
            const stageName = getStage(project.currentStageId).short
            return (
              <tr
                key={project.id}
                className={cn(
                  'cursor-pointer border-b border-[#F4F4F5] transition-colors duration-150',
                  'hover:bg-[#FAFAFA]',
                  selected && 'bg-[#F4F4F5]',
                )}
                onClick={(e) => {
                  setReturnFocus(e.currentTarget)
                  openProject(project.id)
                }}
              >
                <td className="h-[52px] overflow-hidden px-2 align-middle">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="truncate whitespace-nowrap text-[13px] font-medium text-[#18181B]">
                        {project.name}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-[12px]">
                      {project.name}
                    </TooltipContent>
                  </Tooltip>
                </td>
                <td className="h-[52px] overflow-hidden px-2 align-middle">
                  <span className="block truncate whitespace-nowrap text-[12px] text-[#3F3F46]">
                    {stageName}
                  </span>
                </td>
                <td className="h-[52px] overflow-hidden px-2 align-middle">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="block truncate whitespace-nowrap text-[12px] text-[#71717A]">
                        {project.nextStep}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-[240px] text-[12px]">
                      {project.nextStep}
                    </TooltipContent>
                  </Tooltip>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
