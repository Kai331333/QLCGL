import { cn } from '@/lib/utils'

export type CompactListSortDir = 'asc' | 'desc' | false

/**
 * Adapted from ReUI c-data-grid-11 / DataGridColumnHeader sort-button pattern
 * (ghost header + ChevronsUpDown / ArrowUp / ArrowDown).
 * Full Data Grid stack not installed — npm registry unreachable in this environment.
 */
export function SortableColumnHeader({
  label,
  sorted,
  onSort,
  className,
}: {
  label: string
  sorted: CompactListSortDir
  onSort: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onSort()
      }}
      className={cn(
        'inline-flex h-6 max-w-full items-center gap-1 rounded-md px-1.5 text-[11px] font-medium',
        'text-[#A1A1AA] hover:bg-[#F4F4F5] hover:text-[#71717A]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]/20',
        sorted && 'text-[#18181B]',
        className,
      )}
      aria-label={`按${label}排序`}
    >
      <span className="truncate">{label}</span>
      <SortIcon sorted={sorted} />
    </button>
  )
}

function SortIcon({ sorted }: { sorted: CompactListSortDir }) {
  if (sorted === 'asc') {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 opacity-80">
        <path d="m6 14 6-6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (sorted === 'desc') {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 opacity-80">
        <path d="m6 10 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden className="mt-px shrink-0 opacity-50">
      <path d="m7 9 5-5 5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m7 15 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** ReUI-style cycle: unsorted → asc → desc → unsorted */
export function cycleSortDir(current: CompactListSortDir, isSameColumn: boolean): CompactListSortDir {
  if (!isSameColumn) return 'asc'
  if (current === 'asc') return 'desc'
  if (current === 'desc') return false
  return 'asc'
}
