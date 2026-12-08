import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

type PopoverCtx = {
  open: boolean
  setOpen: (v: boolean) => void
  triggerRef: React.MutableRefObject<HTMLElement | null>
  contentId: string
}

const Ctx = createContext<PopoverCtx | null>(null)

function Popover({
  open: openProp,
  onOpenChange,
  children,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: ReactNode
}) {
  const [uncontrolled, setUncontrolled] = useState(false)
  const open = openProp ?? uncontrolled
  const setOpen = useCallback(
    (v: boolean) => {
      onOpenChange?.(v)
      if (openProp === undefined) setUncontrolled(v)
    },
    [onOpenChange, openProp],
  )
  const triggerRef = useRef<HTMLElement | null>(null)
  const contentId = useId()
  const value = useMemo(
    () => ({ open, setOpen, triggerRef, contentId }),
    [open, setOpen, contentId],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

function usePopover() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('Popover components must be used within <Popover>')
  return ctx
}

function PopoverTrigger({
  asChild,
  children,
}: {
  asChild?: boolean
  children: ReactElement
}) {
  const { open, setOpen, triggerRef, contentId } = usePopover()

  const props = {
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': open,
    'aria-controls': contentId,
    onClick: (e: MouseEvent) => {
      const childOnClick = (children.props as { onClick?: (e: MouseEvent) => void }).onClick
      childOnClick?.(e)
      setOpen(!open)
    },
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node
    },
  }

  if (asChild && isValidElement(children)) {
    return cloneElement(children, props)
  }
  return (
    <button type="button" {...props}>
      {children}
    </button>
  )
}

/** Prefer the interactive button inside a wrapper span used for asChild + non-forwardRef Button. */
function resolveTriggerEl(node: HTMLElement | null): HTMLElement | null {
  if (!node) return null
  if (node.matches('button, [role="button"]')) return node
  return node.querySelector('button, [role="button"]') ?? node
}

function PopoverContent({
  children,
  className,
  align = 'end',
  sideOffset = 8,
}: {
  children: ReactNode
  className?: string
  align?: 'start' | 'center' | 'end'
  sideOffset?: number
}) {
  const { open, setOpen, triggerRef, contentId } = usePopover()
  const contentRef = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<CSSProperties>({
    position: 'fixed',
    top: 0,
    left: 0,
    zIndex: 80,
    visibility: 'hidden',
  })

  const updatePosition = useCallback(() => {
    const trigger = resolveTriggerEl(triggerRef.current)
    const content = contentRef.current
    if (!trigger || !content) return

    const rect = trigger.getBoundingClientRect()
    const width = content.offsetWidth
    const height = content.offsetHeight
    if (width <= 0) return

    let left = rect.left
    if (align === 'end') left = rect.right - width
    if (align === 'center') left = rect.left + rect.width / 2 - width / 2

    // Keep trigger alignment when possible; only nudge if clipped by the viewport.
    const minLeft = 8
    const maxLeft = Math.max(minLeft, window.innerWidth - width - 8)
    if (left < minLeft) left = minLeft
    else if (left > maxLeft) left = maxLeft

    let top = rect.bottom + sideOffset
    if (top + height > window.innerHeight - 8) {
      top = Math.max(8, rect.top - height - sideOffset)
    }

    setStyle({ position: 'fixed', top, left, zIndex: 80, visibility: 'visible' })
  }, [align, sideOffset, triggerRef])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    const content = contentRef.current
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => updatePosition()) : null
    if (content && ro) ro.observe(content)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: Event) => {
      const t = e.target as Node
      if (contentRef.current?.contains(t)) return
      if (triggerRef.current?.contains(t)) return
      setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, setOpen, triggerRef])

  if (!open) return null

  return createPortal(
    <div
      ref={contentRef}
      id={contentId}
      role="dialog"
      style={style}
      className={cn(
        'rounded-lg border border-[#E4E4E7] bg-white p-3 shadow-[0_8px_28px_rgba(24,24,27,0.12)]',
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  )
}

export { Popover, PopoverTrigger, PopoverContent }
