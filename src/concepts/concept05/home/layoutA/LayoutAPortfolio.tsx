import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useCommand04 } from '../Concept05HomeNavContext'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { sharesStevenPortfolio } from '@/concepts/concept05/roleJourney/permissions'
import { TooltipProvider } from '@/components/ui/tooltip'
import { a04 } from './tokens'
import { HomePortfolioViewSwitcher } from './HomePortfolioViewSwitcher'
import {
  HomePortfolioActiveView,
  type HomePortfolioViewId,
} from './HomePortfolioViews'
import { DemandOwnerEmptyPortfolio } from './DemandOwnerEmptyState'

export function LayoutAPortfolio() {
  const { summary } = useCommand04()
  const { projects, filteredProjects, query, setQuery, region, setRegion } = useConcept05()
  const [homePortfolioView, setHomePortfolioView] = useState<HomePortfolioViewId>('lifecycle')

  const demandEmpty = sharesStevenPortfolio() && projects.length === 0
  if (demandEmpty) {
    return <DemandOwnerEmptyPortfolio />
  }

  const filteredZero = projects.length > 0 && filteredProjects.length === 0

  const clearFilters = () => {
    setQuery('')
    setRegion('全部')
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className={a04.sectionTitle}>项目动态</h2>
          <p className={cn('mt-1 text-[12px] leading-[18px]', a04.secondary)}>
            <span className="font-medium text-[#18181B]">{summary.active}</span> 个进行中
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索项目…"
            aria-label="项目搜索"
            className="h-8 w-[180px] rounded-lg border-[#E3E7EA] bg-white text-[13px] text-[#1F2A37] placeholder:text-[#9099A3] focus-visible:border-[#002D54] focus-visible:ring-[#002D54]/20"
          />
          <HomePortfolioViewSwitcher value={homePortfolioView} onChange={setHomePortfolioView} />
        </div>
      </div>

      <TooltipProvider delayDuration={120} skipDelayDuration={80}>
        <div className="relative mt-2.5 flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-[#E4E4E7] bg-white px-3 pt-1.5 pb-0.5">
          {filteredZero ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-10 text-center">
              <p className="text-[13px] font-medium text-[#3F3F46]">没有符合条件的项目</p>
              <p className="text-[12px] text-[#A1A1AA]">
                {[query && `搜索「${query}」`, region !== '全部' && region]
                  .filter(Boolean)
                  .join(' · ') || '请调整筛选条件'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-1 text-[12px] text-[#52525B] underline-offset-2 hover:underline"
              >
                清除筛选
              </button>
            </div>
          ) : (
            <HomePortfolioActiveView view={homePortfolioView} />
          )}
        </div>
      </TooltipProvider>
    </section>
  )
}
