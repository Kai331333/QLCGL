import type { ReactNode } from 'react'
import type { ProjectHealth, StageId } from '@/data/types'
import { getStage } from '@/data/stages'
import { cn } from '@/lib/utils'

/** Layout A–only UI grammar. Do not import from Concepts 01–03 / Layout B–D. */

export function RegionTag({ region, className }: { region: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[18px] items-center rounded px-1.5 text-[11px] font-normal text-[#71717A]',
        'bg-[#F4F4F5]',
        className,
      )}
    >
      {region}
    </span>
  )
}

/** HealthBadge — semantic project health family. */
export function StatusBadge({ health, className }: { health: ProjectHealth; className?: string }) {
  const tone =
    health === '正常'
      ? 'bg-[#E8F0EA] text-[#3F6B4C]'
      : health === '需要关注'
        ? 'bg-[#F5EDE3] text-[#8A6A3C]'
        : health === '存在风险' || health === '已逾期' || health === '已阻塞'
          ? 'bg-[#F3E8E7] text-[#8B4A45]'
          : 'bg-[#F0F1F3] text-[#66717D]'
  const dot =
    health === '正常'
      ? 'bg-[#5A8A66]'
      : health === '需要关注'
        ? 'bg-[#C4924A]'
        : health === '存在风险' || health === '已逾期' || health === '已阻塞'
          ? 'bg-[#B05A54]'
          : 'bg-[#9099A3]'

  return (
    <span
      className={cn(
        'inline-flex h-[18px] items-center gap-1 rounded px-1.5 text-[11px] font-medium',
        tone,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dot)} aria-hidden />
      {health}
    </span>
  )
}

export function StagePill({
  stageId,
  label,
  className,
}: {
  stageId?: StageId
  label?: string
  className?: string
}) {
  const text =
    label ??
    (stageId
      ? (() => {
          const s = getStage(stageId).short
          return s === '协议签署' ? '协议签署' : s === '返利支付' ? '支付' : s
        })()
      : '—')
  return (
    <span
      className={cn(
        'inline-flex h-[18px] items-center rounded px-1.5 text-[11px] font-medium text-[#3F3F46]',
        'border border-[#E4E4E7] bg-white',
        className,
      )}
    >
      {text}
    </span>
  )
}

export type OwnershipKind = 'mine' | 'waiting' | 'incoming' | 'from' | 'neutral'

export function OwnershipBadge({
  label,
  kind = 'neutral',
  className,
}: {
  label: string
  kind?: OwnershipKind
  className?: string
}) {
  const tone =
    kind === 'mine'
      ? 'bg-[#EEF0FA] text-[#5E6AD2] font-medium'
      : kind === 'incoming'
        ? 'bg-[#FFF7ED] text-[#B45309]'
        : kind === 'from'
          ? 'bg-[#FEF2F2] text-[#B45353]'
          : 'bg-[#F4F4F5] text-[#71717A]'
  return (
    <span className={cn('inline-flex h-[18px] items-center rounded px-1.5 text-[11px]', tone, className)}>
      {label}
    </span>
  )
}

export type DeadlineUrgency = 'today' | 'soon' | 'later' | 'overdue' | 'neutral'

export function DeadlineBadge({
  label,
  urgency = 'neutral',
  className,
}: {
  label: string
  urgency?: DeadlineUrgency
  className?: string
}) {
  const tone =
    urgency === 'today' || urgency === 'overdue'
      ? 'bg-[#F3E8E7] text-[#8B4A45] font-medium'
      : urgency === 'soon'
        ? 'bg-[#F5EDE3] text-[#8A6A3C] font-medium'
        : 'bg-transparent text-[#8A95A0]'
  return (
    <span className={cn('inline-flex h-[18px] items-center rounded px-1.5 text-[11px] tabular-nums', tone, className)}>
      {label}
    </span>
  )
}

export function ProgressIndicator({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span className="text-[12px] font-medium tabular-nums text-[#71717A]">{pct}%</span>
      <span className="relative h-[3px] w-9 overflow-hidden rounded-full bg-[#E4E4E7]" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full bg-[#18181B]" style={{ width: `${pct}%` }} />
      </span>
    </span>
  )
}

export function FilterPill({
  active,
  children,
  onClick,
  className,
}: {
  active?: boolean
  children: ReactNode
  onClick?: () => void
  className?: string
}) {
  const Comp = onClick ? 'button' : 'span'
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'inline-flex h-[22px] items-center rounded-md px-2 text-[12px] transition-colors duration-150',
        active
          ? 'bg-[#36414C] font-medium text-white'
          : 'bg-[#F3F4F6] font-normal text-[#66717D]',
        onClick && !active && 'hover:bg-[#E8EAED] hover:text-[#303741]',
        className,
      )}
    >
      {children}
    </Comp>
  )
}

export const HealthBadge = StatusBadge

/** Hover-only contextual info — no CTA. Click lives on the node. */
export function LifecycleTooltipPanel({
  stageName,
  status,
  metric,
  pendingWith,
  deadline,
  dwellDays,
}: {
  stageName: string
  status: string
  metric?: string
  pendingWith?: string
  deadline?: string
  dwellDays?: number
}) {
  const statusTone =
    status === '已退回'
      ? 'bg-[#FEF2F2] text-[#B45353]'
      : status === '已完成'
        ? 'bg-[#F4F4F5] text-[#52525B]'
        : status === '等待反馈' || status === '待审批'
          ? 'bg-[#FFF7ED] text-[#B45309]'
          : 'bg-[#EEF0FA] text-[#5E6AD2]'

  return (
    <div className="w-[228px] rounded-md border border-[#E4E4E7] bg-white px-3 py-2.5 text-left shadow-[0_8px_24px_rgba(24,24,27,0.08)]">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[13px] font-semibold leading-5 tracking-[-0.01em] text-[#18181B]">
          {stageName}
        </div>
        <span className={cn('shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium', statusTone)}>
          {status}
        </span>
      </div>
      {metric ? (
        <div className="mt-1.5 text-[13px] font-medium tabular-nums text-[#18181B]">{metric}</div>
      ) : null}
      <div className="mt-2.5 space-y-2 border-t border-[#F4F4F5] pt-2.5">
        <div>
          <div className="text-[10px] font-medium text-[#A1A1AA]">Pending</div>
          <div className="mt-0.5 text-[12px] font-medium text-[#3F3F46]">{pendingWith || '—'}</div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-[10px] font-medium text-[#A1A1AA]">Deadline</div>
            <div className="mt-0.5 text-[12px] font-medium text-[#3F3F46]">{deadline || '—'}</div>
          </div>
          {dwellDays != null ? (
            <div>
              <div className="text-[10px] font-medium text-[#A1A1AA]">当前阶段停留</div>
              <div className="mt-0.5 text-[12px] font-medium tabular-nums text-[#3F3F46]">
                {dwellDays} 天
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
