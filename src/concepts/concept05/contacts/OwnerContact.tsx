import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Mail } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import { resolveDemoContact, type DemoContact } from './demoContacts'

const PANEL_WIDTH = 240
const SIDE_OFFSET = 4
const OPEN_DELAY_MS = 100
const CLOSE_DELAY_MS = 300
const COLLISION_PADDING = 12

type OwnerContactProps = {
  name: string
  className?: string
  prefix?: ReactNode
}

/**
 * Compact contact HoverCard for Concept 05 responsibility fields.
 * Portal content is positioned under the trigger (bottom / start).
 */
export function OwnerContact({ name, className, prefix }: OwnerContactProps) {
  const contact = resolveDemoContact(name)
  if (!contact?.email) {
    return (
      <span className={cn('inline-flex items-center gap-1', className)}>
        {prefix}
        <span>{name}</span>
      </span>
    )
  }

  return <ContactTrigger contact={contact} className={className} prefix={prefix} />
}

function ContactTrigger({
  contact,
  className,
  prefix,
}: {
  contact: DemoContact
  className?: string
  prefix?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'err'>('idle')
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const bridgeRef = useRef<HTMLDivElement | null>(null)
  const [pos, setPos] = useState<CSSProperties>({})
  const [bridgeStyle, setBridgeStyle] = useState<CSSProperties>({})
  const contentId = useId()
  const openTimer = useRef<number | null>(null)
  const closeTimer = useRef<number | null>(null)
  const copyResetTimer = useRef<number | null>(null)
  const overTrigger = useRef(false)
  const overSurface = useRef(false)
  /** Blocks hover-open when Drawer autofocus / mount places the pointer over the trigger. */
  const hoverLocked = useRef(false)

  const clearOpenTimer = () => {
    if (openTimer.current != null) {
      window.clearTimeout(openTimer.current)
      openTimer.current = null
    }
  }

  const clearCloseTimer = () => {
    if (closeTimer.current != null) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }

  const clearCopyTimer = () => {
    if (copyResetTimer.current != null) {
      window.clearTimeout(copyResetTimer.current)
      copyResetTimer.current = null
    }
  }

  const close = useCallback(() => {
    clearOpenTimer()
    clearCloseTimer()
    clearCopyTimer()
    overTrigger.current = false
    overSurface.current = false
    setOpen(false)
    setCopyState('idle')
  }, [])

  const scheduleOpen = () => {
    clearCloseTimer()
    if (open || hoverLocked.current) return
    clearOpenTimer()
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null
      if (hoverLocked.current || !overTrigger.current) return
      setOpen(true)
    }, OPEN_DELAY_MS)
  }

  const scheduleClose = () => {
    clearOpenTimer()
    clearCloseTimer()
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null
      if (!overTrigger.current && !overSurface.current) {
        setOpen(false)
        setCopyState('idle')
        clearCopyTimer()
      }
    }, CLOSE_DELAY_MS)
  }

  const onEnterTrigger = () => {
    overTrigger.current = true
    if (hoverLocked.current) return
    scheduleOpen()
  }

  const onLeaveTrigger = () => {
    overTrigger.current = false
    // Unlock after the pointer leaves — next deliberate enter can open.
    hoverLocked.current = false
    scheduleClose()
  }

  // Reset closed whenever the resolved contact changes (Drawer project/stage switch).
  useLayoutEffect(() => {
    close()
    const el = triggerRef.current
    // If the trigger appeared under a stationary cursor, ignore until mouseleave.
    hoverLocked.current = !!(el && el.matches(':hover'))
  }, [contact.id, close])

  const onEnterSurface = () => {
    overSurface.current = true
    clearCloseTimer()
    clearOpenTimer()
    setOpen(true)
  }

  const onLeaveSurface = () => {
    overSurface.current = false
    scheduleClose()
  }

  const updatePosition = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    // side=bottom, align=start — card opens directly under the trigger.
    let left = r.left
    if (left + PANEL_WIDTH > window.innerWidth - COLLISION_PADDING) {
      left = window.innerWidth - PANEL_WIDTH - COLLISION_PADDING
    }
    left = Math.max(COLLISION_PADDING, left)

    const top = r.bottom + SIDE_OFFSET
    const placeAbove = top + 120 > window.innerHeight - COLLISION_PADDING
    const finalTop = placeAbove ? Math.max(COLLISION_PADDING, r.top - SIDE_OFFSET) : top

    setPos({
      position: 'fixed',
      top: finalTop,
      left,
      width: PANEL_WIDTH,
      transform: placeAbove ? 'translateY(-100%)' : undefined,
      zIndex: 120,
      pointerEvents: 'auto',
    })

    // Thin bridge covering the gap so pointer can travel into the card.
    const bridgeTop = placeAbove ? finalTop - 0 : r.bottom
    const bridgeHeight = placeAbove ? SIDE_OFFSET : SIDE_OFFSET + 2
    setBridgeStyle({
      position: 'fixed',
      top: placeAbove ? r.top - SIDE_OFFSET : bridgeTop,
      left: Math.min(r.left, left),
      width: Math.max(r.width, Math.min(PANEL_WIDTH, r.width + 24)),
      height: Math.max(bridgeHeight, 6),
      zIndex: 119,
      pointerEvents: 'auto',
    })
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onKey = (e: Event) => {
      if ((e as globalThis.KeyboardEvent).key === 'Escape') close()
    }
    const onScroll = () => updatePosition()
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (triggerRef.current?.contains(t)) return
      if (panelRef.current?.contains(t)) return
      if (bridgeRef.current?.contains(t)) return
      close()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onScroll)
    window.addEventListener('scroll', onScroll, true)
    document.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('scroll', onScroll, true)
      document.removeEventListener('mousedown', onDown)
    }
  }, [open, close, updatePosition])

  useEffect(
    () => () => {
      clearOpenTimer()
      clearCloseTimer()
      clearCopyTimer()
    },
    [],
  )

  const onCopy = async (e: ReactMouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(contact.email)
      setCopyState('ok')
      clearCopyTimer()
      copyResetTimer.current = window.setTimeout(() => {
        setCopyState('idle')
        copyResetTimer.current = null
      }, 1500)
    } catch {
      setCopyState('err')
      clearCopyTimer()
      copyResetTimer.current = window.setTimeout(() => {
        setCopyState('idle')
        copyResetTimer.current = null
      }, 1500)
    }
  }

  const onMail = (e: ReactMouseEvent) => {
    e.stopPropagation()
  }

  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      e.stopPropagation()
      overTrigger.current = true
      clearOpenTimer()
      setOpen(true)
    }
  }

  return (
    <span className={cn('inline-flex items-center gap-0.5', className)}>
      {prefix}
      <button
        ref={triggerRef}
        type="button"
        className="group inline-flex max-w-full items-center gap-1 rounded text-left text-inherit hover:text-[#18181B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? contentId : undefined}
        onMouseEnter={onEnterTrigger}
        onMouseLeave={onLeaveTrigger}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onTriggerKey}
      >
        <span className="truncate">{contact.name}</span>
        <Mail
          size={14}
          className={cn(
            'shrink-0 text-[#A1A1AA] transition-colors group-hover:text-[#71717A]',
            open && 'text-[#71717A]',
          )}
          aria-hidden
        />
      </button>

      {open
        ? createPortal(
            <>
              <div
                ref={bridgeRef}
                aria-hidden
                style={bridgeStyle}
                onMouseEnter={onEnterSurface}
                onMouseLeave={onLeaveSurface}
              />
              <div
                ref={panelRef}
                id={contentId}
                role="dialog"
                aria-label={`${contact.name} 联系方式`}
                style={pos}
                className="rounded-lg border border-[#E3E7EA] bg-white shadow-[0_4px_14px_rgba(16,24,40,0.10)]"
                onMouseEnter={onEnterSurface}
                onMouseLeave={onLeaveSurface}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-3 py-2.5">
                  <div className="text-[13px] font-semibold leading-5 text-[#303741]">
                    {contact.name}
                  </div>
                  <div className="mt-0.5 text-[12px] leading-4 text-[#71717A]">
                    {contact.title}
                  </div>
                  <div
                    className="mt-2 text-[12px] leading-[18px] text-[#3F3F46]"
                    style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
                  >
                    {contact.email}
                  </div>
                  <div className="mt-2 flex items-center gap-0.5">
                    <button
                      type="button"
                      className="inline-flex size-[28px] items-center justify-center rounded text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#303741] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
                      aria-label="复制邮箱"
                      title="复制邮箱"
                      onClick={onCopy}
                    >
                      {copyState === 'ok' ? (
                        <Check size={15} aria-hidden />
                      ) : (
                        <Copy size={15} aria-hidden />
                      )}
                    </button>
                    <a
                      href={`mailto:${contact.email}`}
                      className="inline-flex size-[28px] items-center justify-center rounded text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#303741] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
                      aria-label="发送邮件"
                      title="发送邮件"
                      onClick={onMail}
                    >
                      <Mail size={15} aria-hidden />
                    </a>
                    {copyState === 'ok' ? (
                      <span className="ml-1 text-[11px] text-[#52525B]">已复制</span>
                    ) : null}
                    {copyState === 'err' ? (
                      <span className="ml-1 text-[11px] text-[#B45353]">复制失败</span>
                    ) : null}
                  </div>
                </div>
              </div>
            </>,
            document.body,
          )
        : null}
    </span>
  )
}
