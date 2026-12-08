import { useEffect } from 'react'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { usePortfolio } from '@/state/portfolio-context'
import { Concept05Provider } from '../Concept05Provider'
import { Concept05Home } from '../home/Concept05Home'

export function Concept05HomePage() {
  const { setHomepageConcept } = usePortfolio()

  useEffect(() => {
    setHomepageConcept('workspace')
  }, [setHomepageConcept])

  return (
    <Concept05Provider>
      <PlatformShell>
        <div className="ui-page-enter flex h-full min-h-0 flex-col overflow-hidden bg-background">
          <Concept05Home />
        </div>
      </PlatformShell>
    </Concept05Provider>
  )
}
