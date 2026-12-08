import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import {
  MY_FOCUS_APPROACHING,
  MY_FOCUS_MINE,
  MY_FOCUS_SUMMARY,
  MY_FOCUS_WAITING,
  type WorkItem,
} from '@/data/workItems'
import { getStage } from '@/data/stages'
import { cn } from '@/lib/utils'
import { useLayoutA } from './LayoutAContext'
import {
  DeadlineBadge,
  FilterPill,
  OwnershipBadge,
  type DeadlineUrgency,
  type OwnershipKind,
} from './primitives'
import { a04 } from './tokens'

type WorkFilter = 'mine' | 'waiting' | 'approaching'

function deadlineInfo(item: WorkItem): { label: string; urgency: DeadlineUrgency } {
  if (item.deadline.includes('今天')) return { label: '今天', urgency: 'today' }
  if (item.deadline.includes('明天')) return { label: '明天', urgency: 'soon' }
  if (item.dateLabel) return { label: item.dateLabel, urgency: 'later' }
  if (item.deadline.includes('本周')) return { label: '本周', urgency: 'later' }
  if (item.deadline.includes('天')) {
    return { label: item.deadline.replace(/^预计\s*/, '').slice(0, 10), urgency: 'later' }
  }
  return { label: item.deadline.slice(0, 8), urgency: 'neutral' }
}

/** Exceptional dependency only — never echo the active filter. */
function exceptionalBadge(item: WorkItem): { label: string; kind: OwnershipKind } | null {
  if (item.dependency.includes('法务') && !item.dependency.startsWith('等待')) {
    return { label: '来自法务', kind: 'from' }
  }
  if (item.dependency.includes('外部')) {
    return { label: '等待外部反馈', kind: 'waiting' }
  }
  return null
}

function stageShort(item: WorkItem) {
  const s = getStage(item.stageId).short
  if (s === '协议签署') return '协议签署'
  if (s === '返利支付') return '支付'
  return s
}

function poolFor(filter: WorkFilter): WorkItem[] {
  if (filter === 'waiting') return MY_FOCUS_WAITING
  if (filter === 'approaching') return MY_FOCUS_APPROACHING
  return MY_FOCUS_MINE
}

/** Layout A action rail — complete filterable list on Home. */
export function LayoutAMyWork() {
  const [filter, setFilter] = useState<WorkFilter>('mine')
  const {
    openTask,
    selectedTaskId,
    drawerOpen,
    projectFilterId,
    clearProjectFilter,
    setReturnFocus,
  } = useLayoutA()

  const rows = useMemo(() => {
    const base = poolFor(filter)
    if (!projectFilterId) return base
    return base.filter((w) => w.projectId === projectFilterId)
  }, [filter, projectFilterId])

  const filterProject = projectFilterId
    ? [...MY_FOCUS_MINE, ...MY_FOCUS_WAITING, ...MY_FOCUS_APPROACHING].find(
        (w) => w.projectId === projectFilterId,
      )?.projectName
    : null

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-2">
        <h2 className={a04.sectionTitle}>我的工作</h2>
      </div>

      <div className="mt-2 shrink-0 flex flex-wrap items-center gap-1.5">
        <FilterPill active={filter === 'mine'} onClick={() => setFilter('mine')}>
          待我处理 {MY_FOCUS_SUMMARY.mine}
        </FilterPill>
        <FilterPill active={filter === 'waiting'} onClick={() => setFilter('waiting')}>
          等待他人 {MY_FOCUS_SUMMARY.waitingOthers}
        </FilterPill>
        <FilterPill active={filter === 'approaching'} onClick={() => setFilter('approaching')}>
          即将进入 {MY_FOCUS_SUMMARY.approaching}
        </FilterPill>
      </div>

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

      <div className="mt-2 min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {!rows.length ? (
          <div className={cn('py-6 text-center', a04.meta)}>当前筛选下暂无事项</div>
        ) : (
          <ul>
            {rows.map((item) => {
              const selected = drawerOpen && selectedTaskId === item.id
              const due = deadlineInfo(item)
              const urgent = due.urgency === 'today' || due.urgency === 'soon' || due.urgency === 'overdue'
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
                      'group relative flex w-full items-start justify-between gap-3 border-b py-3 text-left transition-colors duration-150',
                      a04.border,
                      'hover:bg-[#F3F5F7] active:bg-[#ECEFF2]',
                      selected && 'bg-[#EDF1F4]',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#56616D]/35 focus-visible:ring-offset-1',
                    )}
                  >
                    {selected ? (
                      <span className={cn('absolute inset-y-0 left-0 w-0.5', a04.inset)} aria-hidden />
                    ) : null}
                    <span className="min-w-0 flex-1 pl-0.5">
                      <span className="flex items-start justify-between gap-2">
                        <span className="truncate text-[14px] leading-5 font-medium text-[#303741]">
                          {item.action}
                        </span>
                        {urgent ? (
                          <DeadlineBadge label={due.label} urgency={due.urgency} className="shrink-0" />
                        ) : (
                          <span className={cn('shrink-0 tabular-nums', a04.metaSm)}>{due.label}</span>
                        )}
                      </span>
                      <span className="mt-1.5 block truncate text-[12px] text-[#66717D]">
                        {item.projectName}
                        <span className="mx-1 text-[#D4D4D8]">·</span>
                        {stageShort(item)}
                      </span>
                      {badge ? (
                        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <OwnershipBadge label={badge.label} kind={badge.kind} />
                        </span>
                      ) : null}
                    </span>
                    <ChevronRight
                      className={cn(
                        'mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5CBD2] transition-colors duration-150',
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
        )}
      </div>
    </section>
  )
}
