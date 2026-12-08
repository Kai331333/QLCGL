import { ContextDetailDrawer } from './layoutA/ContextDetailDrawer'
import { LayoutAProvider } from './layoutA/LayoutAContext'
import { LayoutAMyWork } from './layoutA/LayoutAMyWork'
import { LayoutAPortfolio } from './layoutA/LayoutAPortfolio'
import { LayoutAUpcoming } from './layoutA/LayoutAUpcoming'
import { Concept05Header } from './Concept05Header'
import { Concept05HomeNavProvider } from './Concept05HomeNavContext'
import { cn } from '@/lib/utils'

/** Concept 05 home — faithful copy of Concept 04 Layout A. */
export function Concept05Home() {
  return (
    <Concept05HomeNavProvider>
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white">
        <Concept05Header />
        <LayoutAProvider>
          <div className="grid h-full min-h-0 flex-1 grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)] bg-[#F8F9FA]">
            <div className="flex min-h-0 min-w-0 flex-col overflow-hidden border-r border-[#E3E7EA] bg-[#F8F9FA] px-8 pt-2.5 pb-5">
              <LayoutAPortfolio />
              <div className="mt-5 shrink-0">
                <LayoutAUpcoming />
              </div>
            </div>
            <div className={cn('flex min-h-0 min-w-0 flex-col bg-white px-5 py-2.5')}>
              <LayoutAMyWork />
            </div>
          </div>
          <ContextDetailDrawer />
        </LayoutAProvider>
      </div>
    </Concept05HomeNavProvider>
  )
}
