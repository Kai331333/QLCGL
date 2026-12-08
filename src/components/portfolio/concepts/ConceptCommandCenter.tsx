import { useCallback, useState } from 'react'
import type { PortfolioViewId } from '@/data/types'
import { usePortfolio } from '@/state/portfolio-context'
import { Command04Provider } from './command04/Command04Context'
import { Concept04Header } from './command04/Concept04Header'
import { Concept04LayoutA } from './command04/Concept04LayoutA'
import { Concept04LayoutB } from './command04/Concept04LayoutB'
import { Concept04LayoutC } from './command04/Concept04LayoutC'
import { Concept04LayoutD } from './command04/Concept04LayoutD'
import { Concept04PortfolioWorkspace } from './command04/Concept04PortfolioWorkspace'
import { useCommand04Ui } from './command04/Command04UiContext'

/**
 * Concept 04 — Command Center.
 * Home = layout overview. All Projects = portfolio workspace.
 * Concepts 01–03 remain untouched.
 */
export function ConceptCommandCenter() {
  const [portfolioView, setPortfolioView] = useState<PortfolioViewId>('lifecycle')
  const { layout } = useCommand04Ui()
  const { setHomepageConcept, clearSelection, commandZone, setCommandZone } = usePortfolio()

  const openAllProjects = useCallback(() => {
    clearSelection()
    setPortfolioView('lifecycle')
    setCommandZone('portfolio')
  }, [clearSelection, setCommandZone])

  const openTimeline = useCallback(() => {
    clearSelection()
    setPortfolioView('timeline')
    setCommandZone('portfolio')
  }, [clearSelection, setCommandZone])

  const openFullFocus = useCallback(() => {
    setHomepageConcept('focus')
  }, [setHomepageConcept])

  const backHome = useCallback(() => {
    setCommandZone('home')
  }, [setCommandZone])

  if (commandZone === 'portfolio') {
    return (
      <div key="portfolio" className="ui-page-enter h-full min-h-0">
        <Concept04PortfolioWorkspace
          view={portfolioView}
          onViewChange={setPortfolioView}
          onBackHome={backHome}
        />
      </div>
    )
  }

  return (
    <div key="home" className="ui-page-enter h-full min-h-0 overflow-hidden">
      <Command04Provider
        onOpenAllProjects={openAllProjects}
        onOpenTimeline={openTimeline}
        onOpenFullFocus={openFullFocus}
      >
        <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white">
          <Concept04Header />
          <div
            key={layout}
            className={
              layout === 'A'
                ? 'ui-page-enter min-h-0 flex-1 overflow-hidden'
                : 'ui-page-enter min-h-0 flex-1 overflow-y-auto overflow-x-hidden'
            }
          >
            {layout === 'A' ? <Concept04LayoutA /> : null}
            {layout === 'B' ? <Concept04LayoutB /> : null}
            {layout === 'C' ? <Concept04LayoutC /> : null}
            {layout === 'D' ? <Concept04LayoutD /> : null}
          </div>
        </div>
      </Command04Provider>
    </div>
  )
}
