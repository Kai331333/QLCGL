import { MiniTimeline } from './MiniTimeline'
import { DenseWorkTable } from './DenseWorkTable'
import { c04 } from './tokens'
import { cn } from '@/lib/utils'

/** Layout B — Timeline-first: multi-project mini Gantt + dense work table. */
export function Concept04LayoutB() {
  return (
    <div className={cn('flex min-h-full flex-col gap-6', c04.pagePad)}>
      <MiniTimeline />
      <DenseWorkTable />
    </div>
  )
}
