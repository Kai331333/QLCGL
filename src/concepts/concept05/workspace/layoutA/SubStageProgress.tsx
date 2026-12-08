import type { StageSubstep } from '@/data/stageActivity'
import { SectionLabel } from '../shared'
import { cn } from '@/lib/utils'

/** Compact horizontal sub-stage progress — distinct from activity history. */
export function SubStageProgress({ steps }: { steps: StageSubstep[] }) {
  return (
    <section>
      <SectionLabel>子步骤进度</SectionLabel>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-2">
        {steps.map((step, i) => (
          <li key={step.id} className="flex min-w-0 items-center gap-1">
            {i > 0 ? (
              <span
                aria-hidden
                className={cn(
                  'mx-0.5 h-px w-3 shrink-0',
                  step.state === 'future' && steps[i - 1]?.state === 'future'
                    ? 'bg-[#E4E4E7]'
                    : 'bg-[#A1A1AA]',
                )}
              />
            ) : null}
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded px-1.5 py-1 text-[11px] leading-none',
                step.state === 'completed' && 'text-[#18181B]',
                step.state === 'current' && 'bg-[#f1f1ef] font-semibold text-[#18181B]',
                step.state === 'future' && 'text-[#A1A1AA]',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'h-1.5 w-1.5 shrink-0 rounded-full',
                  step.state === 'completed' && 'bg-[#303741]',
                  step.state === 'current' && 'border border-[#181818] bg-white',
                  step.state === 'future' && 'border border-[#D4D4D8] bg-white',
                )}
              />
              {step.label}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
