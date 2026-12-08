import { PortfolioLifecycleView } from '@/components/portfolio/views/PortfolioLifecycleView'
import { UpcomingMilestoneRail } from '@/components/portfolio/UpcomingMilestoneRail'

/**
 * Concept 01 wrapper — reuses the approved Portfolio Lifecycle baseline.
 * Kept for concept exploration; homepage now hosts the multi-view workspace directly.
 */
export function ConceptLifecycle() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-hidden">
        <PortfolioLifecycleView />
      </div>
      <UpcomingMilestoneRail />
    </div>
  )
}
