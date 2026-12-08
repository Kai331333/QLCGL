import { Fragment } from 'react'
import { STAGES } from '@/data/stages'
import type { StageId } from '@/data/types'
import { LoaderCircle } from '@/icons/lucide'
import { cn } from '@/lib/utils'

function stageLabel(short: string) {
  if (short === '协议签署') return '协议'
  if (short === '返利支付') return '支付'
  return short
}

/**
 * Compact stage cue for My Work cards:
 * current = loading spinner · next = muted ring · further = fade away.
 *
 * Each stage is an equal-width column with a fixed size-4 icon slot so the
 * circle stays centered over the label regardless of ring diameter.
 */
export function WorkItemStageRail({
  stageId,
  className,
}: {
  stageId: StageId
  className?: string
}) {
  const idx = STAGES.findIndex((s) => s.id === stageId)
  if (idx < 0) return null

  // Current + next + two ghosts (fade)
  const nodes = STAGES.slice(idx, Math.min(STAGES.length, idx + 4))

  return (
    <div
      className={cn('flex min-w-0 items-start', className)}
      aria-label={`当前阶段 ${STAGES[idx].name}`}
    >
      {nodes.map((stage, i) => {
        const isCurrent = i === 0
        const isNext = i === 1
        const fade = i >= 2
        const fadeOpacity = i === 2 ? 0.45 : i === 3 ? 0.22 : 1
        return (
          <Fragment key={stage.id}>
            {i > 0 ? (
              <span
                className="flex h-4 w-3 shrink-0 items-center sm:w-3.5"
                style={fade ? { opacity: fadeOpacity } : undefined}
                aria-hidden
              >
                <span
                  className={cn(
                    'h-px w-full',
                    isNext ? 'bg-[#D4D4D8]' : 'bg-[#E4E4E7]',
                  )}
                />
              </span>
            ) : null}
            <div
              className={cn(
                'flex w-7 shrink-0 flex-col items-center gap-0.5',
                fade && 'pointer-events-none',
              )}
              style={fade ? { opacity: fadeOpacity, filter: 'blur(0.6px)' } : undefined}
            >
              {/* Fixed slot so current/next/ghost rings share the same center */}
              <span className="relative flex size-4 shrink-0 items-center justify-center" aria-hidden>
                <span
                  className={cn(
                    'flex items-center justify-center rounded-full',
                    isCurrent &&
                      'size-4 border-2 border-[#002D54] bg-[#002D54] text-white',
                    isNext && 'size-3 border-[1.5px] border-[#A1A1AA] bg-white',
                    fade && 'size-2.5 border border-[#D7DCE2] bg-[#F4F7F9]',
                  )}
                >
                  {isCurrent ? (
                    <LoaderCircle className="size-2.5 animate-spin" strokeWidth={2.5} />
                  ) : null}
                </span>
              </span>
              {isCurrent || isNext ? (
                <span
                  className={cn(
                    'w-full text-center text-[9px] leading-none',
                    isCurrent ? 'font-medium text-[#002D54]' : 'text-[#9099A3]',
                  )}
                >
                  {stageLabel(stage.short)}
                </span>
              ) : null}
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}
