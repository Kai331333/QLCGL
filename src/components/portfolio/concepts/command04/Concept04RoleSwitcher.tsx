import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

const CURRENT_ROLE = {
  title: '协议签署负责人',
  org: '商务中央',
}

/**
 * Compact account/role context — Concept 04 sidebar chrome.
 * Softened type; only current role is interactive.
 */
export function Concept04RoleSwitcher({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-label="切换角色"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        title="切换角色"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left',
          'hover:bg-[#F8F9FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]',
        )}
      >
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#E6E9EC] bg-[#FAFAFB] text-[#9099A3]"
          aria-hidden
        >
          <UserGlyph />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium leading-[19px] text-[#303741]">
            {CURRENT_ROLE.title}
          </span>
          <span className="mt-0.5 block truncate text-[12px] leading-[17px] text-[#9099A3]">
            {CURRENT_ROLE.org}
          </span>
        </span>
        <span className="shrink-0 text-[#9099A3]" aria-hidden>
          <ChevronGlyph open={open} />
        </span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="切换角色"
          className="absolute top-[calc(100%+4px)] right-0 left-0 z-30 rounded-md border border-[#E6E9EC] bg-white py-1 shadow-[0_1px_2px_rgba(15,23,42,0.035)]"
        >
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center px-3 py-2 text-left text-[13px] font-medium text-[#303741]"
            onClick={() => setOpen(false)}
          >
            <span className="min-w-0">
              <span className="block">{CURRENT_ROLE.title}</span>
              <span className="mt-0.5 block text-[12px] text-[#9099A3]">{CURRENT_ROLE.org}</span>
            </span>
            <span className="ml-auto text-[11px] text-[#9099A3]">当前</span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled
            className="flex w-full cursor-not-allowed items-center px-3 py-2 text-left text-[13px] text-[#BCC3CB]"
          >
            区域商务负责人
            <span className="ml-auto text-[11px]">即将开放</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}

function UserGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M3.5 13.5c.6-2.2 2.2-3.5 4.5-3.5s3.9 1.3 4.5 3.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ChevronGlyph({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden
      className={cn('transition-transform', open && 'rotate-180')}
    >
      <path d="M3.5 5.25 7 8.75l3.5-3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}
