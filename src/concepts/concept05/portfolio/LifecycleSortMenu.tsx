import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import {
  directionLabelForField,
  LIFECYCLE_SORT_FIELDS,
  resolveLifecycleSortField,
  type LifecycleSortDirection,
  type LifecycleSortField,
  type LifecycleSortState,
} from './sortPortfolioProjects'

export function LifecycleSortHeader({
  sort,
  onChange,
  className,
  labelClassName,
}: {
  sort: LifecycleSortState
  onChange: (next: LifecycleSortState) => void
  className?: string
  labelClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  const field: LifecycleSortField = resolveLifecycleSortField(sort.field)
  /** Field-menu owns sort when no stage column pin is active. */
  const fieldOwnsSort = !sort.pinStageId

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) {
      setMenuPos(null)
      return
    }
    const rect = buttonRef.current.getBoundingClientRect()
    setMenuPos({ top: rect.bottom + 4, left: rect.left })
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        const menu = document.getElementById(menuId)
        if (menu?.contains(e.target as Node)) return
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onScroll = () => setOpen(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open, menuId])

  const applyFieldSort = (next: Partial<LifecycleSortState> & Pick<LifecycleSortState, 'field' | 'direction'>) => {
    onChange({
      ...sort,
      ...next,
      pinStageId: null,
    })
  }

  const menu =
    open && menuPos
      ? createPortal(
          <div
            id={menuId}
            role="menu"
            className="fixed z-[80] w-[168px] rounded-md border border-[#E4E4E7] bg-white py-1.5 shadow-[0_8px_24px_rgba(24,24,27,0.1)]"
            style={{ top: menuPos.top, left: menuPos.left }}
          >
            <MenuSection title="排序依据">
              {LIFECYCLE_SORT_FIELDS.map((f) => (
                <MenuItem
                  key={f.id}
                  selected={fieldOwnsSort && field === f.id}
                  onSelect={() => {
                    applyFieldSort({
                      field: f.id,
                      direction: fieldOwnsSort && field === f.id ? sort.direction : 'asc',
                    })
                    setOpen(false)
                  }}
                >
                  {f.label}
                </MenuItem>
              ))}
            </MenuSection>
            <div className="my-1 border-t border-[#F4F4F5]" />
            <MenuSection title="排序方向">
              {(['asc', 'desc'] as LifecycleSortDirection[]).map((dir) => (
                <MenuItem
                  key={dir}
                  selected={fieldOwnsSort && sort.direction === dir}
                  onSelect={() => {
                    applyFieldSort({ field, direction: dir })
                    setOpen(false)
                  }}
                >
                  {directionLabelForField(field, dir)}
                </MenuItem>
              ))}
            </MenuSection>
          </div>,
          document.body,
        )
      : null

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex items-center gap-0.5 rounded px-0.5 py-0.5 text-left transition-colors duration-150',
          'text-[#A1A1AA] hover:text-[#71717A]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]/20',
          (open || fieldOwnsSort) && 'text-[#18181B]',
          labelClassName,
        )}
      >
        <span className="text-[11px] font-medium">项目</span>
        <ChevronDown
          size={12}
          className={cn('opacity-70', (open || fieldOwnsSort) && 'opacity-100')}
          aria-hidden
        />
      </button>
      {menu}
    </div>
  )
}

function MenuSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-1">
      <div className="px-2 py-1 text-[10px] font-medium tracking-[0.02em] text-[#A1A1AA]">
        {title}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  )
}

function MenuItem({
  selected,
  onSelect,
  children,
}: {
  selected?: boolean
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[12px] text-[#3F3F46]',
        'hover:bg-[#F4F4F5]',
        selected && 'font-medium text-[#18181B]',
      )}
    >
      <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
        {selected ? <Check size={12} aria-hidden /> : null}
      </span>
      {children}
    </button>
  )
}

/** Re-export field type for callers. */
export type { LifecycleSortField }
