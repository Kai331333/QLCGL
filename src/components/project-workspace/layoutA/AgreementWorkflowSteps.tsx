import type { AgreementStepId, AgreementWorkflowStepView } from '@/data/agreementWorkflow'
import { cn } from '@/lib/utils'

function stateLabel(step: AgreementWorkflowStepView): string {
  switch (step.state) {
    case 'completed':
      return '已完成'
    case 'current':
      return '当前步骤'
    case 'preparation':
      return '可提前准备'
    case 'locked':
      return '等待前置'
    case 'loop':
      return '循环处理'
    case 'archive':
      return '等待前置'
    default:
      return ''
  }
}

function stepNumber(step: AgreementWorkflowStepView): string {
  if (step.kind === 'gate') return '00'
  return step.stepNo.padStart(2, '0')
}

/** Compact fixed-width workflow navigator rows. */
export function AgreementWorkflowSteps({
  steps,
  selectedStepId,
  onSelect,
}: {
  steps: AgreementWorkflowStepView[]
  selectedStepId: AgreementStepId
  onSelect: (id: AgreementStepId) => void
}) {
  return (
    <nav aria-label="协议签署工作流">
      <div className="mb-2 px-2 text-[11px] font-semibold tracking-wide text-muted-foreground">
        协议签署流程
      </div>
      <ol className="flex flex-col">
        {steps.map((step) => {
          const selected = selectedStepId === step.id
          const muted = step.state === 'locked' || step.state === 'archive'
          const label = stateLabel(step)
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelect(step.id)}
                aria-current={step.state === 'current' ? 'step' : undefined}
                className={cn(
                  'flex min-h-12 w-full flex-col justify-center gap-0.5 px-2 py-2 text-left transition-colors',
                  'hover:bg-[#fafafa]',
                  selected && 'bg-[#f1f1ef]',
                  muted && !selected && 'text-[#A1A1AA]',
                )}
              >
                <div className="flex min-w-0 items-baseline gap-2">
                  <span
                    className={cn(
                      'shrink-0 text-[11px] tabular-nums text-muted-foreground',
                      selected && 'text-[#52525B]',
                      step.state === 'current' && 'font-medium text-[#18181B]',
                    )}
                  >
                    {stepNumber(step)}
                  </span>
                  <span
                    className={cn(
                      'min-w-0 truncate text-[13px] leading-snug',
                      step.state === 'current' || selected
                        ? 'font-semibold text-[#18181B]'
                        : 'font-medium text-[#3F3F46]',
                      muted && !selected && 'font-medium text-[#71717A]',
                    )}
                  >
                    {step.title}
                  </span>
                </div>
                <div
                  className={cn(
                    'truncate pl-7 text-[11px] leading-none',
                    step.state === 'current' && 'font-medium text-[#18181B]',
                    step.state === 'preparation' && 'text-[#52525B]',
                    step.state === 'loop' && 'text-[#52525B]',
                    (step.state === 'locked' || step.state === 'archive') && 'text-[#A1A1AA]',
                    step.state === 'completed' && 'text-[#52525B]',
                  )}
                >
                  {label}
                </div>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
