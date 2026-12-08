import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

/**
 * Portal tooltip — renders into document.body so parent overflow
 * (ConceptCommandCenter: overflow-y-auto / overflow-x-hidden) cannot clip it.
 */

type Side = 'top' | 'bottom'

type TooltipCtx = {
  open: boolean
  setOpen: (v: boolean) => void
  triggerRef: React.MutableRefObject<HTMLElement | null>
  contentId: string
  delayDuration: number
}

const Ctx = createContext<TooltipCtx | null>(null)
const DelayCtx = createContext(120)

function TooltipProvider({
  children,
  delayDuration = 120,
}: {
  children: ReactNode
  delayDuration?: number
  skipDelayDuration?: number
}) {
  return <DelayCtx.Provider value={delayDuration}>{children}</DelayCtx.Provider>
}

function Tooltip({ children }: { children: ReactNode }) {
  const delayDuration = useContext(DelayCtx)
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLElement | null>(null)
  const contentId = useId()
  const value = useMemo(
    () => ({ open, setOpen, triggerRef, contentId, delayDuration }),
    [open, contentId, delayDuration],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

function mergeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (node: T) => {
    for (const ref of refs) {
      if (!ref) continue
      if (typeof ref === 'function') ref(node)
      else (ref as { current: T }).current = node
    }
  }
}

function TooltipTrigger({
  children,
  asChild = false,
}: {
  children: ReactNode
  asChild?: boolean
}) {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('TooltipTrigger requires Tooltip')
  const timer = useRef<number | null>(null)

  const show = () => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => ctx.setOpen(true), ctx.delayDuration)
  }
  const hide = () => {
    if (timer.current) window.clearTimeout(timer.current)
    ctx.setOpen(false)
  }

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  if (asChild && isValidElement(children)) {
    const child = Children.only(children) as ReactElement<{
      onMouseEnter?: (e: MouseEvent) => void
      onMouseLeave?: (e: MouseEvent) => void
      onFocus?: (e: FocusEvent) => void
      onBlur?: (e: FocusEvent) => void
      ref?: Ref<HTMLElement>
    }>
    return cloneElement(child, {
      ref: mergeRefs(ctx.triggerRef, child.props.ref),
      onMouseEnter: (e: MouseEvent) => {
        child.props.onMouseEnter?.(e)
        show()
      },
      onMouseLeave: (e: MouseEvent) => {
        child.props.onMouseLeave?.(e)
        hide()
      },
      onFocus: (e: FocusEvent) => {
        child.props.onFocus?.(e)
        show()
      },
      onBlur: (e: FocusEvent) => {
        child.props.onBlur?.(e)
        hide()
      },
    })
  }

  return (
    <span
      ref={ctx.triggerRef as Ref<HTMLSpanElement>}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      className="inline-flex"
    >
      {children}
    </span>
  )
}

function computePosition(
  trigger: DOMRect,
  tip: { width: number; height: number },
  sideOffset: number,
  collisionPadding: number,
  preferredSide: Side = 'top',
): { top: number; left: number; side: Side } {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const pad = collisionPadding
  const spaceAbove = trigger.top - pad
  const spaceBelow = vh - trigger.bottom - pad

  const topCandidate = {
    side: 'top' as const,
    top: trigger.top - tip.height - sideOffset,
    left: trigger.left + trigger.width / 2 - tip.width / 2,
  }
  const bottomCandidate = {
    side: 'bottom' as const,
    top: trigger.bottom + sideOffset,
    left: trigger.left + trigger.width / 2 - tip.width / 2,
  }

  const preferred = preferredSide === 'bottom' ? bottomCandidate : topCandidate
  const fallback = preferredSide === 'bottom' ? topCandidate : bottomCandidate
  const preferredFits =
    preferredSide === 'bottom'
      ? tip.height + sideOffset <= spaceBelow
      : tip.height + sideOffset <= spaceAbove
  const fallbackFits =
    preferredSide === 'bottom'
      ? tip.height + sideOffset <= spaceAbove
      : tip.height + sideOffset <= spaceBelow

  let chosen = preferredFits
    ? preferred
    : fallbackFits
      ? fallback
      : preferredSide === 'bottom'
        ? spaceBelow >= spaceAbove
          ? bottomCandidate
          : topCandidate
        : spaceAbove >= spaceBelow
          ? topCandidate
          : bottomCandidate

  let { top, left, side } = chosen
  left = Math.min(Math.max(left, pad), Math.max(pad, vw - tip.width - pad))
  top = Math.min(Math.max(top, pad), Math.max(pad, vh - tip.height - pad))
  return { top, left, side }
}

function TooltipContent({
  children,
  className,
  sideOffset = 9,
  collisionPadding = 14,
  side = 'top',
}: {
  children: ReactNode
  className?: string
  sideOffset?: number
  collisionPadding?: number
  side?: Side
}) {
  const ctx = useContext(Ctx)
  const tipRef = useRef<HTMLDivElement | null>(null)
  const [style, setStyle] = useState<CSSProperties>({
    position: 'fixed',
    top: -9999,
    left: -9999,
    zIndex: 80,
  })

  const place = useCallback(() => {
    if (!ctx?.open || !ctx.triggerRef.current || !tipRef.current) return
    const tr = ctx.triggerRef.current.getBoundingClientRect()
    const tip = tipRef.current.getBoundingClientRect()
    const pos = computePosition(
      tr,
      { width: tip.width || 232, height: tip.height || 120 },
      sideOffset,
      collisionPadding,
      side,
    )
    setStyle({
      position: 'fixed',
      top: pos.top,
      left: pos.left,
      zIndex: 80,
    })
  }, [ctx, sideOffset, collisionPadding, side])

  useEffect(() => {
    if (!ctx?.open) return
    // Double rAF so content has laid out before measuring
    const id = requestAnimationFrame(() => requestAnimationFrame(place))
    const onScroll = () => place()
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [ctx?.open, place, children])

  if (!ctx?.open) return null

  return createPortal(
    <div
      ref={tipRef}
      id={ctx.contentId}
      role="tooltip"
      style={style}
      className={cn('pointer-events-none', className)}
    >
      {children}
    </div>,
    document.body,
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
