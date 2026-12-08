import { useEffect, useMemo, useState } from 'react'
import { ChevronRight } from '@/icons/lucide'
import type { StageId } from '@/data/types'
import type { WorkItem } from '@/data/workItems'
import { cn } from '@/lib/utils'
import {
  getConcept05WorkItems,
  useConcept05WorkItems,
} from '@/concepts/concept05/roleJourney/workItems'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { sharesStevenPortfolio } from '@/concepts/concept05/roleJourney/permissions'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { useLayoutA } from './LayoutAContext'
import { DemandOwnerEmptyMyWorkHint } from './DemandOwnerEmptyState'
import { OwnershipBadge, type OwnershipKind } from './primitives'
import { a04 } from './tokens'
import { groupWorkItems } from './workTimeGroups'
import { WorkItemStageRail } from './WorkItemStageRail'
import {
  WorkStageFilterRail,
  type WorkStageFilter,
} from './WorkStageFilterRail'

/** Exceptional dependency only — never echo the active filter or time group. */
function exceptionalBadge(item: WorkItem): { label: string; kind: OwnershipKind } | null {
  if (item.dependency.includes('法务') && !item.dependency.startsWith('等待')) {
    return { label: '来自法务', kind: 'from' }
  }
  if (item.dependency.includes('外部')) {
    return { label: '等待外部反馈', kind: 'waiting' }
  }
  return null
}

/** Layout A action rail — only 待我处理; optional stage-node filter. */
export function LayoutAMyWork() {
  const [stageFilter, setStageFilter] = useState<WorkStageFilter>('all')
  const role = useConcept05Role()
  const { projects } = useConcept05()
  const baseRows = useConcept05WorkItems('mine')
  const demandZero = sharesStevenPortfolio() && projects.length === 0
  const {
    openTask,
    selectedTaskId,
    drawerOpen,
    projectFilterId,
    clearProjectFilter,
    setReturnFocus,
  } = useLayoutA()

  const scopedRows = useMemo(() => {
    if (!projectFilterId) return baseRows
    return baseRows.filter((w) => w.projectId === projectFilterId)
  }, [baseRows, projectFilterId])

  const stageCounts = useMemo(() => {
    const map: Partial<Record<StageId, number>> = {}
    for (const w of scopedRows) {
      map[w.stageId] = (map[w.stageId] ?? 0) + 1
    }
    return map
  }, [scopedRows])

  useEffect(() => {
    if (stageFilter === 'all') return
    if ((stageCounts[stageFilter] ?? 0) === 0) setStageFilter('all')
  }, [stageFilter, stageCounts])

  const rows = useMemo(() => {
    if (stageFilter === 'all') return scopedRows
    return scopedRows.filter((w) => w.stageId === stageFilter)
  }, [scopedRows, stageFilter])

  /** Agreement owner: Today/Tomorrow buckets. Steven: flat list (no deadline groups). */
  const useDeadlineGroups = role.id === 'agreement_owner'
  const groups = useMemo(
    () => (useDeadlineGroups ? groupWorkItems(rows, 'mine') : [{ id: 'all', label: '任务', items: rows }]),
    [rows, useDeadlineGroups],
  )

  const filterProject = projectFilterId
    ? getConcept05WorkItems('mine').find((w) => w.projectId === projectFilterId)?.projectName
    : null

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-2">
        <h2 className={a04.sectionTitle}>我的工作</h2>
      </div>

      <WorkStageFilterRail
        className="mt-2"
        counts={stageCounts}
        value={stageFilter}
        onChange={setStageFilter}
      />

      {projectFilterId && filterProject ? (
        <div className="mt-2 inline-flex w-fit shrink-0 items-center gap-2 rounded-md bg-[#F2F4F6] px-2.5 py-1 text-[12px] text-[#66717D]">
          <span>当前项目：{filterProject}</span>
          <button
            type="button"
            aria-label="清除项目筛选"
            onClick={clearProjectFilter}
            className="text-[#8A95A0] hover:text-[#303741]"
          >
            ×
          </button>
        </div>
      ) : null}

      <div
        className={cn(
          'mt-2 min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto',
          '[scrollbar-gutter:stable]',
          '[scrollbar-width:thin]',
          '[&::-webkit-scrollbar]:w-1.5',
          '[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#E4E4E7]',
          '[&::-webkit-scrollbar-track]:bg-transparent',
        )}
      >
        {!rows.length ? (
          demandZero ? (
            <DemandOwnerEmptyMyWorkHint />
          ) : (
            <div className={cn('py-6 text-center', a04.meta)}>
              {stageFilter !== 'all' ? '该阶段下暂无事项' : '当前没有待处理事项'}
            </div>
          )
        ) : (
          <div className="space-y-3 pb-1">
            {groups.map((group) => (
              <section key={group.id} aria-label={group.label}>
                {useDeadlineGroups ? (
                  <div className="flex items-baseline justify-between gap-2 px-0.5 pb-1">
                    <h3 className="text-[11px] font-semibold tracking-wide text-[#A1A1AA]">
                      {group.label}
                    </h3>
                    <span className="tabular-nums text-[11px] text-[#A1A1AA]">
                      {group.items.length} 项
                    </span>
                  </div>
                ) : null}
                <ul>
                  {group.items.map((item) => {
                    const selected = drawerOpen && selectedTaskId === item.id
                    const badge = exceptionalBadge(item)
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={(e) => {
                            setReturnFocus(e.currentTarget)
                            openTask(item)
                          }}
                          className={cn(
                            'group relative flex w-full items-start justify-between gap-3 border-b py-2.5 text-left transition-colors duration-150',
                            a04.border,
                            'hover:bg-[#F4F7F9] active:bg-[#E8EEF4]',
                            selected && 'bg-[#E8EEF4]',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002D54]/30 focus-visible:ring-offset-1',
                          )}
                        >
                          <span className="min-w-0 flex-1 pl-0.5">
                            <span className="block truncate text-[14px] leading-5 font-medium text-[#1F2A37]">
                              {item.action}
                            </span>
                            <span className="mt-1 block truncate text-[12px] text-[#66717D]">
                              {item.projectName}
                              {item.why && sharesStevenPortfolio() ? (
                                <>
                                  <span className="mx-1 text-[#D7DCE2]">·</span>
                                  <span className="text-[#9099A3]">{item.why}</span>
                                </>
                              ) : null}
                            </span>
                            <WorkItemStageRail stageId={item.stageId} className="mt-2" />
                            {badge ? (
                              <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <OwnershipBadge label={badge.label} kind={badge.kind} />
                              </span>
                            ) : item.dependency &&
                              !item.dependency.startsWith('待我') &&
                              role.id === 'agreement_owner' ? (
                              <span className="mt-1 block truncate text-[11px] text-[#A1A1AA]">
                                {item.dependency}
                              </span>
                            ) : null}
                          </span>
                          <ChevronRight
                            size={14}
                            className={cn(
                              'mt-0.5 shrink-0 text-[#C5CBD2] transition-colors duration-150',
                              'group-hover:text-[#8A95A0]',
                              selected && 'text-[#8A95A0]',
                            )}
                            aria-hidden
                          />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
