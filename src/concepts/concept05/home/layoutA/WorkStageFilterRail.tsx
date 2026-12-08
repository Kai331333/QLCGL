import { STAGES } from '@/data/stages'
import type { StageId } from '@/data/types'
import { cn } from '@/lib/utils'

function shortLabel(short: string) {
  if (short === '协议签署') return '协议'
  if (short === '返利支付') return '支付'
  return short
}

export type WorkStageFilter = StageId | 'all'

/**
 * Node-style stage filter for My Work — complements status pills (mine/waiting/…).
 * Only stages that currently have tasks are offered; hidden when ≤1 stage.
 */
export function WorkStageFilterRail({
  counts,
  value,
  onChange,
  className,
}: {
  counts: Partial<Record<StageId, number>>
  value: WorkStageFilter
  onChange: (next: WorkStageFilter) => void
  className?: string
}) {
  const present = STAGES.filter((s) => (counts[s.id] ?? 0) > 0)
  if (present.length < 2) return null

  const total = present.reduce((n, s) => n + (counts[s.id] ?? 0), 0)

  return (
    <div
      role="tablist"
      aria-label="按阶段筛选"
      className={cn(
        'flex min-w-0 items-end gap-0 overflow-x-auto pb-0.5',
        '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className,
      )}
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === 'all'}
        onClick={() => onChange('all')}
        className={cn(
          'flex shrink-0 flex-col items-center gap-0.5 rounded-md px-1.5 py-1',
          'transition-colors duration-150 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]',
          'hover:bg-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]',
          value === 'all' ? 'text-[#002D54]' : 'text-[#9099A3]',
        )}
      >
        <span
          className={cn(
            'flex size-3.5 items-center justify-center rounded-full border transition-[border-color,background-color,transform] duration-150',
            '[transition-timing-function:cubic-bezier(0.23,1,0.32,1)]',
            value === 'all'
              ? 'scale-105 border-[#002D54] bg-[#002D54]'
              : 'border-[#D7DCE2] bg-white',
          )}
          aria-hidden
        />
        <span
          className={cn(
            'text-[10px] leading-none',
            value === 'all' ? 'font-semibold' : 'font-medium',
          )}
        >
          全部
        </span>
        <span className="tabular-nums text-[9px] leading-none text-[#A1A1AA]">{total}</span>
      </button>

      {present.map((stage) => {
        const count = counts[stage.id] ?? 0
        const selected = value === stage.id
        return (
          <div key={stage.id} className="flex min-w-0 shrink-0 items-end">
            <span
              className="mb-[22px] h-px w-2.5 shrink-0 bg-[#E4E4E7] sm:w-3"
              aria-hidden
            />
            <button
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange(selected ? 'all' : stage.id)}
              className={cn(
                'flex shrink-0 flex-col items-center gap-0.5 rounded-md px-1.5 py-1',
                'transition-colors duration-150 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]',
                'hover:bg-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]',
                selected ? 'text-[#002D54]' : 'text-[#66717D]',
              )}
            >
              <span
                className={cn(
                  'flex size-3.5 items-center justify-center rounded-full border transition-[border-color,background-color,transform] duration-150',
                  '[transition-timing-function:cubic-bezier(0.23,1,0.32,1)]',
                  selected
                    ? 'scale-105 border-[#E20044] bg-[#E20044]'
                    : 'border-[#A1A1AA] bg-white',
                )}
                aria-hidden
              >
                {selected ? (
                  <span className="size-1 rounded-full bg-white" />
                ) : null}
              </span>
              <span
                className={cn(
                  'max-w-[2.5rem] truncate text-[10px] leading-none',
                  selected ? 'font-semibold' : 'font-medium',
                )}
              >
                {shortLabel(stage.short)}
              </span>
              <span className="tabular-nums text-[9px] leading-none text-[#A1A1AA]">
                {count}
              </span>
            </button>
          </div>
        )
      })}
    </div>
  )
}
