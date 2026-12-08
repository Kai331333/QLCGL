import { Navigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ConceptCommandCenter } from '@/components/portfolio/concepts/ConceptCommandCenter'
import { ConceptFocus } from '@/components/portfolio/concepts/ConceptFocus'
import { ConceptLandscape } from '@/components/portfolio/concepts/ConceptLandscape'
import { Inspector } from '@/components/portfolio/Inspector'
import { PortfolioHeader } from '@/components/portfolio/PortfolioHeader'
import { UpcomingMilestoneRail } from '@/components/portfolio/UpcomingMilestoneRail'
import { ViewToolbar } from '@/components/portfolio/ViewToolbar'
import { ExpandableGanttView } from '@/components/portfolio/views/ExpandableGanttView'
import { PortfolioLifecycleView } from '@/components/portfolio/views/PortfolioLifecycleView'
import { ProjectLandscapeCanvas } from '@/components/portfolio/views/ProjectLandscapeCanvas'
import { ProjectListView } from '@/components/portfolio/views/ProjectListView'
import { StageBoardView } from '@/components/portfolio/views/StageBoardView'
import { usePortfolio } from '@/state/portfolio-context'

function PortfolioWorkspace() {
  const { view } = usePortfolio()

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PortfolioHeader />
      <ViewToolbar />
      <div key={view} className="ui-page-enter flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {view === 'lifecycle' ? <PortfolioLifecycleView /> : null}
          {view === 'landscape' ? <ProjectLandscapeCanvas /> : null}
          {view === 'timeline' ? <ExpandableGanttView /> : null}
          {view === 'stage-board' ? <StageBoardView /> : null}
          {view === 'list' ? <ProjectListView /> : null}
        </div>
        {view === 'lifecycle' ? <UpcomingMilestoneRail /> : null}
      </div>
    </div>
  )
}

export function PortfolioHomePage() {
  const { homepageConcept } = usePortfolio()

  // Concept 05 owns /concept-05*; never render a blank / when that concept is selected.
  if (homepageConcept === 'workspace') {
    return <Navigate to="/concept-05" replace />
  }

  return (
    <AppShell nav="concepts">
      <div
        key={homepageConcept}
        className="ui-page-enter flex h-full min-h-0 flex-col overflow-hidden bg-background"
      >
        {homepageConcept === 'lifecycle' ? <PortfolioWorkspace /> : null}
        {homepageConcept === 'landscape' ? <ConceptLandscape /> : null}
        {homepageConcept === 'focus' ? <ConceptFocus /> : null}
        {homepageConcept === 'command' ? <ConceptCommandCenter /> : null}
      </div>
      <Inspector />
    </AppShell>
  )
}
