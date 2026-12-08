import { ContextDetailDrawer } from './layoutA/ContextDetailDrawer'
import { LayoutAProvider } from './layoutA/LayoutAContext'
import { LayoutAMyWork } from './layoutA/LayoutAMyWork'
import { LayoutAPortfolio } from './layoutA/LayoutAPortfolio'
import { LayoutAUpcoming } from './layoutA/LayoutAUpcoming'
import { cn } from '@/lib/utils'

/**
 * Layout A — Split workspace (near-final interactive UI).
 * Local drawer + one-click task open. Does not affect B/C/D.
 * Fills viewport height so the page chrome scrollbar stays collapsed.
 */
export function Concept04LayoutA() {
  return (
    <LayoutAProvider>
      <div className="grid h-full min-h-0 grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)] bg-[#F7F7F8]">
        <div className="flex min-h-0 min-w-0 flex-col border-r border-[#E4E4E7] bg-[#F7F7F8] px-8 py-2.5">
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <LayoutAPortfolio />
          </div>
          <div className="mt-3 shrink-0">
            <LayoutAUpcoming />
          </div>
        </div>
        <div className={cn('flex min-h-0 min-w-0 flex-col bg-white px-5 py-2.5')}>
          <LayoutAMyWork />
        </div>
      </div>
      <ContextDetailDrawer />
    </LayoutAProvider>
  )
}
