import { cn } from '@/lib/utils'
import type { Command04LayoutId } from './shared'
import { useCommand04UiOptional } from './Command04UiContext'

const LAYOUTS: Array<{ id: Command04LayoutId; label: string }> = [
  { id: 'A', label: '组合与工作' },
  { id: 'B', label: '上下总览' },
  { id: 'C', label: '行动优先' },
  { id: 'D', label: '模块总览' },
]

/** Compact 2×2 icon layout switcher — sidebar only, Concept 04. */
export function Concept04LayoutSwitcher({ className }: { className?: string }) {
  const ui = useCommand04UiOptional()
  if (!ui) return null

  const { layout, setLayout } = ui

  return (
    <div
      className={cn('mt-2 grid grid-cols-2 gap-1 px-1', className)}
      role="group"
      aria-label="工作总览布局"
    >
      {LAYOUTS.map((item) => {
        const active = layout === item.id
        return (
          <button
            key={item.id}
            type="button"
            title={item.label}
            aria-label={item.label}
            aria-pressed={active}
            onClick={() => setLayout(item.id)}
            className={cn(
              'grid h-8 w-full place-items-center rounded-md border transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]',
              active
                ? 'border-[#303741] bg-[#303741] text-white'
                : 'border-[#E6E9EC] bg-white text-[#9099A3] hover:border-[#D7DCE2] hover:text-[#66717D]',
            )}
          >
            <LayoutIcon id={item.id} />
          </button>
        )
      })}
    </div>
  )
}

function LayoutIcon({ id }: { id: Command04LayoutId }) {
  const stroke = 'currentColor'
  if (id === 'A') {
    return (
      <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden>
        <rect x="1" y="1" width="10" height="12" rx="1" stroke={stroke} strokeWidth="1.2" />
        <rect x="12.5" y="1" width="4.5" height="12" rx="1" stroke={stroke} strokeWidth="1.2" />
      </svg>
    )
  }
  if (id === 'B') {
    return (
      <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden>
        <rect x="1" y="1" width="16" height="5.5" rx="1" stroke={stroke} strokeWidth="1.2" />
        <rect x="1" y="8" width="7.5" height="5" rx="1" stroke={stroke} strokeWidth="1.2" />
        <rect x="9.5" y="8" width="7.5" height="5" rx="1" stroke={stroke} strokeWidth="1.2" />
      </svg>
    )
  }
  if (id === 'C') {
    return (
      <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden>
        <rect x="1" y="1" width="4.5" height="12" rx="1" stroke={stroke} strokeWidth="1.2" />
        <rect x="7" y="1" width="10" height="12" rx="1" stroke={stroke} strokeWidth="1.2" />
      </svg>
    )
  }
  return (
    <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden>
      <rect x="1" y="1" width="7.5" height="7" rx="1" stroke={stroke} strokeWidth="1.2" />
      <rect x="9.5" y="1" width="7.5" height="7" rx="1" stroke={stroke} strokeWidth="1.2" />
      <rect x="1" y="9.5" width="4.5" height="3.5" rx="0.8" stroke={stroke} strokeWidth="1.2" />
      <rect x="6.5" y="9.5" width="4.5" height="3.5" rx="0.8" stroke={stroke} strokeWidth="1.2" />
      <rect x="12" y="9.5" width="5" height="3.5" rx="0.8" stroke={stroke} strokeWidth="1.2" />
    </svg>
  )
}
