import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { StageId } from '@/data/types'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import type { DemandPilotParticipant } from '../demandPilot/demandPilotData'
import { DemandDiscussionPanel } from '../demandPilot/DemandDiscussionPanel'
import { useDemandPilotState } from '../demandPilot/demandPilotStore'

const LEFT_W = 300

/**
 * Shared Layout A stage template:
 * LEFT fixed Activity / Records · RIGHT Working Canvas.
 */
export function StageWorkspaceShell({
  header,
  left,
  canvas,
  className,
}: {
  header?: ReactNode
  left?: ReactNode | null
  canvas: ReactNode
  className?: string
}) {
  return (
    <div className={cn('relative flex h-full min-h-0 flex-1 flex-col', className)}>
      {/* Padding lives inside shell so the canvas scrollbar sits on the card’s far right. */}
      {header != null ? (
        <div className="shrink-0 border-b border-[#E8ECF0] px-5 py-2.5">{header}</div>
      ) : null}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {left != null ? (
          <aside
            className="flex h-full min-h-0 shrink-0 flex-col overflow-hidden border-r border-[#E8ECF0] pl-5 pr-0"
            style={{ width: LEFT_W, minWidth: LEFT_W }}
          >
            {left}
          </aside>
        ) : null}

        <main
          className={cn(
            'min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden',
            left != null ? 'pl-4' : 'pl-5',
            /* Faint rail on the outer right of the white stage card */
            '[scrollbar-gutter:stable]',
            '[scrollbar-width:thin]',
            '[scrollbar-color:#E3E7EA_transparent]',
            '[&::-webkit-scrollbar]:w-1.5',
            '[&::-webkit-scrollbar-track]:bg-transparent',
            '[&::-webkit-scrollbar-thumb]:rounded-full',
            '[&::-webkit-scrollbar-thumb]:bg-[#E3E7EA]/80',
            '[&::-webkit-scrollbar-thumb]:hover:bg-[#D7DCE2]',
          )}
        >
          <div className="min-w-0 pb-5 pr-4">{canvas}</div>
        </main>
      </div>
    </div>
  )
}

/** Quick comment — list + composer; deep-links via ?comment= open & highlight. */
export function StageCommentPopover({
  count,
  projectId,
  projectName,
  participants,
  stageId = 'demand',
}: {
  count?: number
  projectId: string
  projectName: string
  participants: DemandPilotParticipant[]
  stageId?: StageId
}) {
  const [open, setOpen] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const pilot = useDemandPilotState(projectId)
  const focusCommentId = searchParams.get('comment')
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const stageComments = useMemo(
    () => pilot.comments.filter((c) => c.stageId === stageId),
    [pilot.comments, stageId],
  )
  const displayCount = typeof count === 'number' ? count : stageComments.length

  useEffect(() => {
    if (!focusCommentId) return
    const hit = pilot.comments.find((c) => c.id === focusCommentId)
    if (!hit || hit.stageId !== stageId) return
    setHighlightId(focusCommentId)
    setOpen(true)
    const next = new URLSearchParams(searchParams)
    next.delete('comment')
    setSearchParams(next, { replace: true })
  }, [focusCommentId, stageId, pilot.comments, searchParams, setSearchParams])

  useEffect(() => {
    if (!open || !highlightId) return
    const t = window.setTimeout(() => {
      const el = listRef.current?.querySelector(`[data-comment-id="${highlightId}"]`)
      el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }, 40)
    return () => window.clearTimeout(t)
  }, [open, highlightId, stageComments.length])

  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (!v) setHighlightId(null)
      }}
    >
      <PopoverTrigger asChild>
        <span className="inline-flex">
          <Button type="button" variant="outline" size="sm">
            评论
            {displayCount > 0 ? (
              <span className="ml-1 tabular-nums text-[#71717A]">({displayCount})</span>
            ) : null}
          </Button>
        </span>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-[320px] flex-col gap-2.5 p-3">
        <div className="shrink-0">
          <div className="text-[13px] font-semibold text-[#18181B]">阶段留言板</div>
          <p className="mt-0.5 text-[11px] text-[#71717A]">
            仅本阶段可见 · 发送后通知负责人并记入阶段动态
          </p>
        </div>
        <div ref={listRef} className="flex h-[280px] min-h-0 flex-col overflow-hidden">
          <DemandDiscussionPanel
            projectId={projectId}
            projectName={projectName}
            participants={participants}
            comments={stageComments}
            stageId={stageId}
            highlightId={highlightId}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** @deprecated Prefer StageCommentPopover */
export function StageCommentButton({
  count,
  onClick,
}: {
  count?: number
  onClick: () => void
}) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick}>
      评论
      {typeof count === 'number' && count > 0 ? (
        <span className="ml-1 tabular-nums text-[#71717A]">({count})</span>
      ) : null}
    </Button>
  )
}
