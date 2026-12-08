import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ProjectContextBar } from '@/components/project-workspace/ProjectContextBar'
import { ProjectWorkspaceHeader } from '@/components/project-workspace/ProjectWorkspaceHeader'
import { LayoutA } from '@/components/project-workspace/layouts/LayoutA'
import { LayoutB } from '@/components/project-workspace/layouts/LayoutB'
import { LayoutC } from '@/components/project-workspace/layouts/LayoutC'
import { LayoutD } from '@/components/project-workspace/layouts/LayoutD'
import { getProject } from '@/data/projects'
import { WORKSPACE_ACTOR, type WorkspaceLayoutId } from '@/data/projectWorkspace'
import type { StageId } from '@/data/types'
import { TooltipProvider } from '@/components/ui/tooltip'
import { usePortfolio } from '@/state/portfolio-context'

/**
 * Project Workspace exploration — four designer layouts (A–D).
 * Renders inside the shared Concept 04 prototype shell (ConceptSwitcher).
 */
export function ProjectWorkspacePage() {
  const { projectId = '' } = useParams()
  const project = getProject(projectId)
  const { setHomepageConcept } = usePortfolio()
  const [layout, setLayout] = useState<WorkspaceLayoutId>('A')
  const [selectedStageId, setSelectedStageId] = useState<StageId>(WORKSPACE_ACTOR.editableStageId)

  useEffect(() => {
    setHomepageConcept('command')
  }, [setHomepageConcept])

  useEffect(() => {
    setSelectedStageId(WORKSPACE_ACTOR.editableStageId)
    setLayout('A')
  }, [projectId])

  if (!project) {
    return (
      <AppShell nav="concepts">
        <div className="flex h-full flex-col items-start gap-3 bg-white p-6">
          <p className="text-sm text-muted-foreground">未找到项目。请从项目组合重新进入。</p>
          <Link to="/" className="text-[13px] underline-offset-2 hover:underline">
            返回项目组合
          </Link>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell nav="concepts">
      <TooltipProvider delayDuration={100}>
        <div className="flex h-full min-h-0 flex-col bg-[#f6f6f4]">
          <ProjectWorkspaceHeader project={project} layout={layout} onLayoutChange={setLayout} />
          {layout === 'A' ? <ProjectContextBar project={project} /> : null}
          <div key={layout} className="ui-page-enter flex min-h-0 flex-1 flex-col overflow-hidden">
            {layout === 'A' ? (
              <LayoutA
                project={project}
                selectedStageId={selectedStageId}
                onSelectStage={setSelectedStageId}
              />
            ) : null}
            {layout === 'B' ? (
              <LayoutB
                project={project}
                selectedStageId={selectedStageId}
                onSelectStage={setSelectedStageId}
              />
            ) : null}
            {layout === 'C' ? (
              <LayoutC
                project={project}
                selectedStageId={selectedStageId}
                onSelectStage={setSelectedStageId}
              />
            ) : null}
            {layout === 'D' ? (
              <LayoutD
                project={project}
                selectedStageId={selectedStageId}
                onSelectStage={setSelectedStageId}
              />
            ) : null}
          </div>
        </div>
      </TooltipProvider>
    </AppShell>
  )
}
