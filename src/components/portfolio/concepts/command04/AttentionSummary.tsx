import { cn } from '@/lib/utils'
import { HealthBadge } from '../../HealthBadge'
import { useCommand04 } from './Command04Context'
import { c04 } from './tokens'

export function AttentionSummary({ className }: { className?: string }) {
  const { attention, focusProjectId, selectPulseProject } = useCommand04()

  return (
    <section
      className={cn(c04.cardRadius, c04.cardBorder, c04.cardPad, c04.surfaceAttention, className)}
    >
      <h2 className={c04.sectionTitle}>需要关注</h2>
      <p className={cn('mt-1', c04.metaSm)}>{attention.length} 个项目</p>
      <ul className="mt-2.5 space-y-2.5">
        {attention.length ? (
          attention.map((p) => (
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
                <span className={cn('mt-0.5 flex items-center gap-2', c04.metaSm)}>
                  <HealthBadge health={p.health} />
                  <span>{p.region}</span>
                </span>
              </button>
            </li>
          ))
        ) : (
          <li className={c04.metaSm}>暂无风险项目</li>
        )}
      </ul>
    </section>
  )
}
