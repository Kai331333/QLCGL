import { useState } from 'react'
import type { Project } from '@/data/types'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { NotificationBell } from '@/concepts/concept05/notifications/NotificationBell'
import { isCentralCommerceRole } from '../roleJourney/permissions'
import { FlowConfigDialog } from '../roleJourney/FlowConfigDialog'
import { useConcept05Role } from '../roleJourney/roleStore'

/** Concept 05 project workspace header — Layout A only, no A/B/C/D switcher. */
export function ProjectWorkspaceHeader({ project }: { project: Project }) {
  const navigate = useNavigate()
  useConcept05Role()
  const [flowOpen, setFlowOpen] = useState(false)
  const showFlowConfig = isCentralCommerceRole()

  return (
    <header className="shrink-0 border-b border-[#E3E7EA] bg-white px-8">
      <div className="flex h-14 items-center gap-x-4">
        <nav
          aria-label="面包屑"
          className="flex min-w-0 items-center gap-1.5 text-[18px] leading-[26px] tracking-tight"
        >
          <button
            type="button"
            onClick={() => navigate('/concept-05')}
            className="shrink-0 text-[18px] leading-[26px] font-normal text-[#66717D] hover:text-[#002D54] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002D54]/25"
          >
            工作总览
          </button>
          <span className="shrink-0 font-normal text-[#D7DCE2]" aria-hidden>
            /
          </span>
          <h1 className="min-w-0 truncate text-[18px] leading-[26px] font-semibold text-[#002D54]">
            {project.name}
          </h1>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {showFlowConfig ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setFlowOpen(true)}
              className="h-9 shrink-0 rounded-lg border-[#E3E7EA] bg-white px-2.5 text-[13px] font-medium text-[#002D54] hover:bg-[#F4F7F9]"
            >
              后台配置
            </Button>
          ) : null}
          <NotificationBell />
        </div>
      </div>
      <FlowConfigDialog
        open={flowOpen}
        onOpenChange={setFlowOpen}
        projects={[project]}
        fixedProjectId={project.id}
      />
    </header>
  )
}
