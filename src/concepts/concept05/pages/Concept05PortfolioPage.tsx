import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { STAGE_IDS, type PortfolioViewId, type StageId } from '@/data/types'
import { usePortfolio } from '@/state/portfolio-context'
import { Concept05Provider, useConcept05 } from '../Concept05Provider'
import { Concept05PortfolioWorkspace } from '../portfolio/Concept05PortfolioWorkspace'
import { Concept05Inspector } from '../portfolio/Concept05Inspector'

function Concept05PortfolioBody() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { clearSelection, view, setView, selectProject, selectStage } = useConcept05()
  const [portfolioView, setPortfolioView] = useState<PortfolioViewId>(view)

  useEffect(() => {
    setView(portfolioView)
  }, [portfolioView, setView])

  // Deep-link from Concept 05 notifications (UPDATE → Project Drawer).
  useEffect(() => {
    const projectId = searchParams.get('project')
    if (!projectId) return
    const stageRaw = searchParams.get('stage')
    const stageId =
      stageRaw && (STAGE_IDS as readonly string[]).includes(stageRaw)
        ? (stageRaw as StageId)
        : null
    if (stageId) selectStage(projectId, stageId)
    else selectProject(projectId)
  }, [searchParams, selectProject, selectStage])

  return (
    <>
      <div className="ui-page-enter h-full min-h-0">
        <Concept05PortfolioWorkspace
          view={portfolioView}
          onViewChange={setPortfolioView}
          onBackHome={() => {
            clearSelection()
            navigate('/concept-05')
          }}
        />
      </div>
      <Concept05Inspector />
    </>
  )
}

export function Concept05PortfolioPage() {
  const { setHomepageConcept } = usePortfolio()

  useEffect(() => {
    setHomepageConcept('workspace')
  }, [setHomepageConcept])

  return (
    <Concept05Provider>
      <PlatformShell>
        <Concept05PortfolioBody />
      </PlatformShell>
    </Concept05Provider>
  )
}
