import { useEffect, useMemo, useRef, useState, type ReactNode, type UIEvent } from 'react'
import { getStage, STAGES } from '@/data/stages'
import type { Project } from '@/data/types'
import { cn } from '@/lib/utils'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import type { ListSortKey } from '@/state/portfolio-context'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import {
  cycleSortDir,
  SortableColumnHeader,
  type CompactListSortDir,
} from '@/concepts/concept05/home/layoutA/SortableColumnHeader'

const PROJECT_COL_WIDTH = 260

/** Concept 05 portfolio list — Deadline column intentionally omitted. */
type C05ListSortKey = Exclude<ListSortKey, 'deadline' | 'health'>

const COLUMNS: Array<{ key: C05ListSortKey; label: string; defaultOn?: boolean; minWidth: number }> = [
  { key: 'name', label: '项目', defaultOn: true, minWidth: PROJECT_COL_WIDTH },
  { key: 'region', label: '区域', defaultOn: true, minWidth: 88 },
  { key: 'stage', label: '当前阶段', defaultOn: true, minWidth: 96 },
  { key: 'progress', label: '阶段进度', defaultOn: true, minWidth: 120 },
  { key: 'pendingWith', label: 'Pending With', defaultOn: true, minWidth: 112 },
  { key: 'nextStep', label: '下一节点', defaultOn: true, minWidth: 176 },
  { key: 'updatedAt', label: '最后更新', defaultOn: true, minWidth: 132 },
]

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
const ROW_H = 52

const STAGE_RANK = Object.fromEntries(STAGES.map((s, i) => [s.id, i])) as Record<string, number>

function compareList(a: Project, b: Project, key: C05ListSortKey, dir: 'asc' | 'desc') {
  const sign = dir === 'asc' ? 1 : -1
  switch (key) {
    case 'name':
      return a.name.localeCompare(b.name, 'zh-CN') * sign
    case 'region':
      return a.region.localeCompare(b.region, 'zh-CN') * sign
    case 'stage':
      return ((STAGE_RANK[a.currentStageId] ?? 99) - (STAGE_RANK[b.currentStageId] ?? 99)) * sign
    case 'progress':
      return (a.progress - b.progress) * sign
    case 'pendingWith':
      return String(a.pendingWith).localeCompare(String(b.pendingWith), 'zh-CN') * sign
    case 'nextStep':
      return a.nextStep.localeCompare(b.nextStep, 'zh-CN') * sign
    case 'updatedAt':
      return a.updatedAt.localeCompare(b.updatedAt, 'zh-CN') * sign
    default:
      return 0
  }
}

/** Operational project register — fixed project column + scrollable data columns. */
export function ProjectListView() {
  const { filteredProjects, selection, selectProject, region, query } = useConcept05()
  const [visible, setVisible] = useState<Record<C05ListSortKey, boolean>>(() =>
    Object.fromEntries(COLUMNS.map((c) => [c.key, c.defaultOn !== false])) as Record<
      C05ListSortKey,
      boolean
    >,
  )
  const [configOpen, setConfigOpen] = useState(false)
  const [localSort, setLocalSort] = useState<{ key: C05ListSortKey; dir: CompactListSortDir }>({
    key: 'updatedAt',
    dir: 'desc',
  })
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZE_OPTIONS)[number]>(10)
  const [page, setPage] = useState(1)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const leftBodyRef = useRef<HTMLDivElement>(null)
  const rightBodyRef = useRef<HTMLDivElement>(null)
  const rightHeaderRef = useRef<HTMLDivElement>(null)
  const syncing = useRef(false)

  const dataCols = COLUMNS.filter((c) => c.key !== 'name' && visible[c.key])
  const nameCol = COLUMNS[0]
  const dataMinWidth = dataCols.reduce((n, c) => n + c.minWidth, 0)

  const sortedRows = useMemo(() => {
    if (!localSort.dir) return filteredProjects
    const indexed = filteredProjects.map((project, index) => ({ project, index }))
    indexed.sort((a, b) => {
      const primary = compareList(a.project, b.project, localSort.key, localSort.dir as 'asc' | 'desc')
      if (primary !== 0) return primary
      const byName = a.project.name.localeCompare(b.project.name, 'zh-CN')
      if (byName !== 0) return byName
      return a.index - b.index
    })
    return indexed.map((x) => x.project)
  }, [filteredProjects, localSort])

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize))

  useEffect(() => {
    setPage(1)
  }, [region, query, pageSize, filteredProjects.length])

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages))
  }, [totalPages, localSort])

  const pageRows = useMemo(() => {
    const start = (page - 1) * pageSize
    return sortedRows.slice(start, start + pageSize)
  }, [sortedRows, page, pageSize])

  const onLeftScroll = (e: UIEvent<HTMLDivElement>) => {
    if (syncing.current) return
    syncing.current = true
    if (rightBodyRef.current) rightBodyRef.current.scrollTop = e.currentTarget.scrollTop
    syncing.current = false
  }

  const onRightBodyScroll = (e: UIEvent<HTMLDivElement>) => {
    if (syncing.current) return
    syncing.current = true
    const { scrollTop, scrollLeft } = e.currentTarget
    if (leftBodyRef.current) leftBodyRef.current.scrollTop = scrollTop
    if (rightHeaderRef.current) rightHeaderRef.current.scrollLeft = scrollLeft
    syncing.current = false
  }

  const onRightHeaderScroll = (e: UIEvent<HTMLDivElement>) => {
    if (syncing.current) return
    syncing.current = true
    if (rightBodyRef.current) rightBodyRef.current.scrollLeft = e.currentTarget.scrollLeft
    syncing.current = false
  }

  const onHeaderSort = (key: C05ListSortKey) => {
    setLocalSort((prev) => ({
      key,
      dir: cycleSortDir(prev.key === key ? prev.dir : false, prev.key === key),
    }))
  }

  if (!filteredProjects.length) {
    return (
      <div className="grid h-full place-items-center text-sm text-[#71717A]">
        当前筛选条件下没有项目
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative shrink-0 px-6 pb-2">
        <button
          type="button"
          className="text-[11px] text-[#A1A1AA] hover:text-[#18181B]"
          onClick={() => setConfigOpen((v) => !v)}
        >
          配置列
        </button>
        {configOpen ? (
          <div className="absolute top-6 left-6 z-20 border border-[#E4E4E7] bg-white p-3 shadow-sm">
            <div className="mb-2 text-[11px] font-medium text-[#A1A1AA]">显示列</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              {COLUMNS.map((col) => (
                <label key={col.key} className="flex items-center gap-2 text-[12px] text-[#3F3F46]">
                  <input
                    type="checkbox"
                    checked={!!visible[col.key]}
                    disabled={col.key === 'name'}
                    onChange={() => setVisible((s) => ({ ...s, [col.key]: !s[col.key] }))}
                  />
                  {col.label}
                </label>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Two coordinated regions: fixed project column + horizontally scrollable data */}
      <div className="flex min-h-0 flex-1 overflow-hidden px-0">
        {/* LEFT — never moves horizontally */}
        <div
          className="flex shrink-0 flex-col border-r border-[#E4E4E7] bg-white"
          style={{ width: PROJECT_COL_WIDTH }}
        >
          <div className="flex h-9 shrink-0 items-center border-b border-[#E4E4E7] bg-white px-3">
            <SortableColumnHeader
              label={nameCol.label}
              sorted={localSort.key === 'name' ? localSort.dir : false}
              onSort={() => onHeaderSort('name')}
            />
          </div>
          <div
            ref={leftBodyRef}
            onScroll={onLeftScroll}
            className={cn(
              'min-h-0 flex-1 overflow-y-auto overflow-x-hidden',
              '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            )}
          >
            {pageRows.map((project) => {
              const selected = selection?.projectId === project.id
              const hovered = hoveredId === project.id
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => selectProject(project.id)}
                  onMouseEnter={() => setHoveredId(project.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={cn(
                    'flex w-full flex-col justify-center border-b border-[#F4F4F5] px-3 text-left transition-colors duration-150',
                    selected && 'bg-[#F4F4F5]',
                    !selected && hovered && 'bg-[#FAFAFA]',
                    !selected && !hovered && 'bg-white',
                  )}
                  style={{ height: ROW_H }}
                >
                  <div className="truncate whitespace-nowrap text-[13px] font-medium text-[#18181B]">
                    {project.name}
                  </div>
                  <div className="mt-0.5 truncate whitespace-nowrap text-[11px] text-[#71717A]">
                    负责人 {project.owner}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* RIGHT — horizontal scroll only for data columns */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div
            ref={rightHeaderRef}
            onScroll={onRightHeaderScroll}
            className={cn(
              'shrink-0 overflow-x-auto overflow-y-hidden border-b border-[#E4E4E7] bg-white',
              '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            )}
          >
            <div className="flex h-9 items-center" style={{ minWidth: dataMinWidth }}>
              {dataCols.map((col) => (
                <div
                  key={col.key}
                  className="flex h-full shrink-0 items-center px-1"
                  style={{ width: col.minWidth, minWidth: col.minWidth }}
                >
                  <SortableColumnHeader
                    label={col.label}
                    sorted={localSort.key === col.key ? localSort.dir : false}
                    onSort={() => onHeaderSort(col.key)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div
            ref={rightBodyRef}
            onScroll={onRightBodyScroll}
            className="min-h-0 flex-1 overflow-auto"
          >
            <div style={{ minWidth: dataMinWidth }}>
              {pageRows.map((project) => {
                const stage = project.stages.find((s) => s.id === project.currentStageId)
                const selected = selection?.projectId === project.id
                const hovered = hoveredId === project.id
                const cells: Partial<Record<C05ListSortKey, ReactNode>> = {
                  region: (
                    <span className="block truncate whitespace-nowrap text-[12px] text-[#3F3F46]">
                      {project.region}
                    </span>
                  ),
                  stage: (
                    <span className="block truncate whitespace-nowrap text-[12px] text-[#3F3F46]">
                      {getStage(project.currentStageId).short}
                    </span>
                  ),
                  progress: (
                    <span className="block truncate whitespace-nowrap text-[12px] text-[#3F3F46]">
                      {stage?.progressLabel || `${project.progress}%`}
                    </span>
                  ),
                  pendingWith: (
                    <span className="block truncate whitespace-nowrap text-[12px] text-[#3F3F46]">
                      {project.pendingWith}
                    </span>
                  ),
                  nextStep: (
                    <span className="block truncate whitespace-nowrap text-[12px] text-[#71717A]">
                      {project.nextStep}
                    </span>
                  ),
                  updatedAt: (
                    <span className="block truncate whitespace-nowrap text-[12px] text-[#71717A]">
                      {project.updatedAt}
                    </span>
                  ),
                }

                return (
                  <div
                    key={project.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => selectProject(project.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        selectProject(project.id)
                      }
                    }}
                    onMouseEnter={() => setHoveredId(project.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className={cn(
                      'flex cursor-pointer border-b border-[#F4F4F5] transition-colors duration-150',
                      selected && 'bg-[#F4F4F5]',
                      !selected && hovered && 'bg-[#FAFAFA]',
                      !selected && !hovered && 'bg-white',
                    )}
                    style={{ height: ROW_H }}
                  >
                    {dataCols.map((col) => (
                      <div
                        key={col.key}
                        className="flex h-full shrink-0 items-center overflow-hidden px-2"
                        style={{ width: col.minWidth, minWidth: col.minWidth }}
                      >
                        {cells[col.key]}
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#E4E4E7] px-6 py-2.5">
        <label className="flex items-center gap-2 text-[12px] text-[#71717A]">
          <span>每页显示</span>
          <Select
            value={String(pageSize)}
            onChange={(e) =>
              setPageSize(Number(e.target.value) as (typeof PAGE_SIZE_OPTIONS)[number])
            }
            aria-label="每页显示条数"
            className="h-7 min-w-[64px] rounded-md border-[#E4E4E7] bg-white px-1.5 text-[12px] text-[#18181B]"
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </label>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="h-7 rounded-md px-2.5 text-[12px]"
          >
            上一页
          </Button>
          <span className="min-w-[64px] text-center text-[12px] tabular-nums text-[#71717A]">
            {page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="h-7 rounded-md px-2.5 text-[12px]"
          >
            下一页
          </Button>
        </div>
      </div>
    </div>
  )
}
