import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Left-rail activity scroller.
 * Scrollbar sits flush on the stage divider (aside border-r); width always reserved
 * so hover only paints the thumb — timeline text never shifts.
 */
export function StageActivityScroll({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [showFade, setShowFade] = useState(false)

  const updateFade = () => {
    const el = ref.current
    if (!el) return
    const canScroll = el.scrollHeight > el.clientHeight + 2
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 6
    setShowFade(canScroll && !atBottom)
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    updateFade()
    const ro = new ResizeObserver(() => updateFade())
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => ro.disconnect()
  }, [children])

  return (
    <div className={cn('relative min-h-0 flex-1', className)}>
      <div
        ref={ref}
        onScroll={updateFade}
        className="ui-stage-activity-scroll h-full min-h-0 overflow-x-hidden overflow-y-auto pr-2.5"
      >
        {children}
      </div>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-11 pr-[3px]',
          'bg-gradient-to-t from-white via-white/80 to-transparent',
          'transition-opacity duration-200 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)]',
          showFade ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  )
}
