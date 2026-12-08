import { useMemo } from 'react'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { cn } from '@/lib/utils'
import { buildHomeOverviewMetrics } from './homeOverviewMetrics'
import { a04 } from './tokens'

function TinySparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null
  const w = 56
  const h = 18
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w
      const y = h - ((v - min) / span) * (h - 2) - 1
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 text-[#A1A1AA]" aria-hidden>
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={pts}
      />
    </svg>
  )
}

/** Compact four-metric strip for Home bottom section — fits existing height. */
export function LayoutADataOverview() {
  const { filteredProjects } = useConcept05()
  const metrics = useMemo(() => buildHomeOverviewMetrics(filteredProjects), [filteredProjects])

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label="数据概览">
      {metrics.map((m) => (
        <div
          key={m.id}
          className="flex min-h-[88px] flex-col justify-between rounded-lg border border-[#E4E4E7] bg-white px-3 py-2.5"
        >
          <div className={cn(a04.metaSm)}>{m.label}</div>
          <div className="mt-1.5 text-[20px] font-semibold leading-none tracking-[-0.02em] text-[#18181B]">
            {m.value}
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span
              className={cn(
                'min-w-0 truncate text-[10px] leading-[14px]',
                m.trendIsDemo ? 'text-[#A1A1AA]' : 'text-[#71717A]',
              )}
              title={m.trendLabel}
            >
              {m.trendLabel}
            </span>
            <TinySparkline values={m.spark} />
          </div>
        </div>
      ))}
    </div>
  )
}
