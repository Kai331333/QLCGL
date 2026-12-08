import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PROJECTS } from '@/data/projects'
import { cn, PROTOTYPE_TODAY } from '@/lib/utils'
import type { MilestoneMark } from '../shared'
import { useLayoutA } from './LayoutAContext'
import { a04 } from './tokens'

const PAGE_SIZE = 4

function allMilestones(): MilestoneMark[] {
  const marks: MilestoneMark[] = []
  for (const p of PROJECTS) {
    for (const m of p.milestones) {
      const date = new Date(`${m.date}T00:00:00`)
      marks.push({
        id: m.id,
        projectId: p.id,
        projectName: p.name,
        title: m.title,
        stageId: m.stageId,
        date,
        label: `${date.getMonth() + 1}/${String(date.getDate()).padStart(2, '0')}`,
      })
    }
  }
  return marks.sort((a, b) => a.date.getTime() - b.date.getTime())
}

/** Default group index: first page that contains upcoming (from today). */
function defaultPageIndex(all: MilestoneMark[]) {
  const idx = all.findIndex((m) => m.date >= PROTOTYPE_TODAY)
  if (idx < 0) return 0
  return Math.floor(idx / PAGE_SIZE)
}

function rangeLabel(items: MilestoneMark[]) {
  if (!items.length) return ''
  return `${items[0].label} – ${items[items.length - 1].label}`
}

/** Horizontal milestone strip / carousel — NOT a literal timeline. */
export function LayoutAUpcoming() {
  const all = useMemo(() => allMilestones(), [])
  const [page, setPage] = useState(() => defaultPageIndex(all))
  const { openMilestone, selectedMilestoneId, drawerOpen, projectFilterId, setReturnFocus } =
    useLayoutA()

  const pageCount = Math.max(1, Math.ceil(all.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const visible = all.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  const canPrev = safePage > 0
  const canNext = safePage < pageCount - 1
  const intentionalFilter = !!projectFilterId

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className={a04.sectionTitle}>接下来 14 天</h2>
          {visible.length ? (
            <p className={cn('mt-0.5 tabular-nums', a04.metaSm)}>{rangeLabel(visible)}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          <NavArrow
            direction="prev"
            disabled={!canPrev}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          />
          <NavArrow
            direction="next"
            disabled={!canNext}
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
          />
        </div>
      </div>

      <div className="mt-3 flex min-w-0">
        {!visible.length ? (
          <div className={cn('py-6 text-center', a04.meta)}>暂无里程碑</div>
        ) : (
          visible.map((m, index) => {
            const selected = drawerOpen && selectedMilestoneId === m.id
            const dimmed =
              intentionalFilter && projectFilterId != null && m.projectId !== projectFilterId
            return (
              <button
                key={m.id}
                type="button"
                onClick={(e) => {
                  setReturnFocus(e.currentTarget)
                  openMilestone(m)
                }}
                className={cn(
                  'min-w-0 flex-1 px-3 py-2 text-left transition-colors duration-150',
                  'rounded-md hover:bg-[#FAFAFA]',
                  selected && 'bg-[#F4F4F5]',
                  dimmed && 'opacity-45',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6AD2]/35',
                  index > 0 && 'border-l border-[#E4E4E7]',
                )}
              >
                <span className={cn('block tabular-nums', a04.metaSm)}>{m.label}</span>
                <span className="mt-1.5 block truncate text-[13px] font-medium leading-5 tracking-[-0.01em] text-[#18181B]">
                  {m.title}
                </span>
                <span className={cn('mt-0.5 block truncate', a04.meta)}>{m.projectName}</span>
              </button>
            )
          })
        )}
      </div>
    </section>
  )
}

function NavArrow({
  direction,
  disabled,
  onClick,
}: {
  direction: 'prev' | 'next'
  disabled: boolean
  onClick: () => void
}) {
  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={direction === 'prev' ? '上一组里程碑' : '下一组里程碑'}
      className={cn(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E4E4E7] transition-colors duration-150',
        disabled
          ? 'cursor-not-allowed text-[#D4D4D8]'
          : 'bg-white text-[#71717A] hover:bg-[#FAFAFA] hover:text-[#18181B]',
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  )
}
