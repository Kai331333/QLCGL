import type { ProjectHealth } from '@/data/types'
import { cn } from '@/lib/utils'

/** Monochrome status via shape, not color. */
export function HealthBadge({ health, className }: { health: ProjectHealth; className?: string }) {
  const mark =
    health === '正常'
      ? '●'
      : health === '需要关注'
        ? '◐'
        : health === '存在风险' || health === '已逾期'
          ? '■'
          : '○'

  return (
    <span className={cn('inline-flex items-center gap-1 text-[11px] font-medium text-foreground', className)}>
      <span aria-hidden className="tabular-nums">
        {mark}
      </span>
      {health}
    </span>
  )
}
