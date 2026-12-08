import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { CONCEPT05_ROLE_LIST, type Concept05RoleId } from './roles'
import { setConcept05Role, useConcept05Role } from './roleStore'

/**
 * Compact account/role context — Concept 05 sidebar identity area only.
 * Does not change sidebar dimensions or add nav items.
 */
export function Concept05RoleSwitcher({
  className,
  variant = 'compact',
}: {
  className?: string
  variant?: 'compact' | 'welcome'
}) {
  const role = useConcept05Role()
  const navigate = useNavigate()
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

  const select = (id: Concept05RoleId) => {
    setConcept05Role(id)
    setOpen(false)
    // 切换到商务王悦时回到首页，不停留在项目节点页（项目可能尚未对商务可见）.
    if (id === 'regional_commerce') navigate('/concept-05')
  }

  if (CONCEPT05_ROLE_LIST.length < 2) {
    return variant === 'welcome' ? (
      <span className={cn('whitespace-nowrap text-[14px] font-semibold text-[#243044]', className)}>
        Welcome, {role.actorName}
      </span>
    ) : (
      <div className={cn('flex w-full items-center gap-2 px-1.5 py-1.5', className)}>
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#E6E9EC] bg-[#FAFAFB] text-[#9099A3]"
          aria-hidden
        >
          <UserGlyph />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium leading-[19px] text-[#303741]">{role.actorName}</span>
          <span className="mt-0.5 block truncate text-[12px] leading-[17px] text-[#9099A3]">{role.org}</span>
        </span>
      </div>
    )
  }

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
          variant === 'welcome'
            ? 'inline-flex items-center gap-1 text-[14px] font-semibold text-[#243044] focus-visible:outline-none'
            : 'flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left hover:bg-[#F8F9FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]',
        )}
      >
        {variant === 'welcome' ? (
          <>
            <span className="whitespace-nowrap">Welcome, {role.actorName}</span>
            <ChevronGlyph open={open} />
          </>
        ) : (
          <>
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#E6E9EC] bg-[#FAFAFB] text-[#9099A3]"
              aria-hidden
            >
              <UserGlyph />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium leading-[19px] text-[#303741]">
                {role.title}
              </span>
              <span className="mt-0.5 block truncate text-[12px] leading-[17px] text-[#9099A3]">
                {role.org}
              </span>
            </span>
            <span className="shrink-0 text-[#9099A3]" aria-hidden>
              <ChevronGlyph open={open} />
            </span>
          </>
        )}
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="切换角色"
          className={cn(
            'absolute top-[calc(100%+6px)] z-40 rounded-md border border-[#E6E9EC] bg-white py-1 shadow-[0_8px_20px_rgba(15,23,42,0.08)]',
            variant === 'welcome' ? 'right-0 w-[220px]' : 'right-0 left-0',
          )}
        >
          {CONCEPT05_ROLE_LIST.map((r) => {
            const current = r.id === role.id
            return (
              <button
                key={r.id}
                type="button"
                role="menuitem"
                className={cn(
                  'flex w-full items-center px-3 py-2 text-left text-[13px]',
                  current ? 'font-medium text-[#303741]' : 'text-[#303741] hover:bg-[#F8F9FA]',
                )}
                onClick={() => select(r.id)}
              >
                <span className="min-w-0">
                  <span className="block">{r.actorName}</span>
                  <span className="mt-0.5 block text-[12px] text-[#9099A3]">
                    {r.title === r.actorName ? r.org : `${r.title} · ${r.org}`}
                  </span>
                </span>
                {current ? (
                  <span className="ml-auto text-[11px] text-[#9099A3]">当前</span>
                ) : null}
              </button>
            )
          })}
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
