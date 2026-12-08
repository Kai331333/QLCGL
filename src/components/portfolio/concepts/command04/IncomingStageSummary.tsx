import { cn } from '@/lib/utils'
import { getStage } from '@/data/stages'
import { useCommand04 } from './Command04Context'
import { c04 } from './tokens'

export function IncomingStageSummary({ className }: { className?: string }) {
  const { incoming, focusProjectId, selectPulseProject } = useCommand04()

  return (
    <section
      className={cn(c04.cardRadius, c04.cardBorder, c04.cardPad, c04.surfaceIncoming, className)}
    >
      <h2 className={c04.sectionTitle}>即将进入我的环节</h2>
      <p className={cn('mt-1', c04.metaSm)}>临近协议签署</p>
      <ul className="mt-2.5 space-y-2.5">
        {incoming.length ? (
          incoming.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => selectPulseProject(p)}
                className={cn(
                  'w-full text-left',
                  focusProjectId === p.id && 'font-medium',
                  focusProjectId && focusProjectId !== p.id && 'text-[#A5ADB7]',
                )}
              >
                <span className={cn('block truncate', c04.itemTitle)}>{p.name}</span>
                <span className={cn('mt-0.5 block', c04.metaSm)}>
                  当前{' '}
                  {getStage(p.currentStageId).short === '协议签署'
                    ? '协议'
                    : getStage(p.currentStageId).short}
                </span>
              </button>
            </li>
          ))
        ) : (
          <li className={c04.metaSm}>暂无临近项目</li>
        )}
      </ul>
    </section>
  )
}
