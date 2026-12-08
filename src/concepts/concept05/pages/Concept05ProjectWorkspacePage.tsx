import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { PlatformShell } from '@/components/layout/PlatformShell'
import type { AgreementStepId } from '@/data/agreementWorkflow'
import { isSessionCreatedProject, useConcept05Project } from '../roleJourney/projectStore'
import { useConcept05Role } from '../roleJourney/roleStore'
import { STAGE_IDS, type StageId } from '@/data/types'
import { TooltipProvider } from '@/components/ui/tooltip'
import { usePortfolio } from '@/state/portfolio-context'
import { Concept05Provider } from '../Concept05Provider'
import { ProjectWorkspaceHeader } from '../workspace/ProjectWorkspaceHeader'
import { LayoutA } from '../workspace/layouts/LayoutA'

const AGREEMENT_STEPS: AgreementStepId[] = [
  'gate',
  'template',
  'data',
  'send',
  'return',
  'loop',
  'stamp',
  'archive',
]

function parseStageId(value: string | null): StageId | null {
  if (!value) return null
  return (STAGE_IDS as readonly string[]).includes(value) ? (value as StageId) : null
}

function parseStepId(value: string | null): AgreementStepId | null {
  if (!value) return null
  return AGREEMENT_STEPS.includes(value as AgreementStepId) ? (value as AgreementStepId) : null
}

/** Initial selected stage: URL/explicit → project current → first lifecycle stage. Never role ownership. */
function resolveSelectedStage(
  stageFromUrl: StageId | null,
  projectCurrentStageId: StageId | undefined,
): StageId {
  if (stageFromUrl) return stageFromUrl
  if (projectCurrentStageId && (STAGE_IDS as readonly string[]).includes(projectCurrentStageId)) {
    return projectCurrentStageId
  }
  return STAGE_IDS[0]
}

function Concept05ProjectBody() {
  const { projectId = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const project = useConcept05Project(projectId)
  const role = useConcept05Role()
  const stageFromUrl = parseStageId(searchParams.get('stage'))
  const stepFromUrl = parseStepId(searchParams.get('step'))
  const [selectedStageId, setSelectedStageId] = useState<StageId>(() =>
    resolveSelectedStage(stageFromUrl, project?.currentStageId),
  )
  const viewedStageRef = useRef(selectedStageId)
  const currentStageRef = useRef(project?.currentStageId)
  const trackedProjectRef = useRef(projectId)
  const jumpTimerRef = useRef<number | null>(null)
  viewedStageRef.current = selectedStageId

  const selectStage = (id: StageId) => {
    setSelectedStageId(id)
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params)
        next.set('stage', id)
        return next
      },
      { replace: true },
    )
  }

  // Follow an explicit stage in the address bar. Do not pull the view backward when the project advances.
  useEffect(() => {
    if (!stageFromUrl) return
    setSelectedStageId(stageFromUrl)
  }, [projectId, stageFromUrl])

  // After a node is submitted, leave the finished page and open the next one.
  useEffect(() => {
    const switchedProject = trackedProjectRef.current !== projectId
    trackedProjectRef.current = projectId
    const previous = currentStageRef.current
    const next = project?.currentStageId
    currentStageRef.current = next
    if (switchedProject || !previous || !next || previous === next) return
    if (viewedStageRef.current !== previous) return
    if (jumpTimerRef.current != null) window.clearTimeout(jumpTimerRef.current)
    jumpTimerRef.current = window.setTimeout(() => {
      jumpTimerRef.current = null
      selectStage(next)
    }, 1600)
  }, [projectId, project?.currentStageId])

  useEffect(
    () => () => {
      if (jumpTimerRef.current != null) window.clearTimeout(jumpTimerRef.current)
    },
    [],
  )

  // 商务王悦仅在可行性评估通过后才可见项目；未通过时不可通过链接进入，回首页.
  if (project && role.id === 'regional_commerce' && isSessionCreatedProject(project.id)) {
    const feasibility = project.stages.find((s) => s.id === 'feasibility')
    if (feasibility?.status !== '已完成') return <Navigate to="/concept-05" replace />
  }

  if (!project) {
    return (
      <div className="flex h-full flex-col items-start gap-3 bg-white p-6">
        <p className="text-sm text-muted-foreground">未找到项目。请从项目组合重新进入。</p>
        <Link to="/concept-05/projects" className="text-[13px] underline-offset-2 hover:underline">
          返回项目组合
        </Link>
      </div>
    )
  }

  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex h-full min-h-0 flex-col bg-[#f6f6f4]">
        <ProjectWorkspaceHeader project={project} />
        <div className="ui-page-enter flex min-h-0 flex-1 flex-col overflow-hidden">
          <LayoutA
            project={project}
            selectedStageId={selectedStageId}
            onSelectStage={selectStage}
            focusStepId={stepFromUrl}
          />
        </div>
      </div>
    </TooltipProvider>
  )
}

export function Concept05ProjectWorkspacePage() {
  const { setHomepageConcept } = usePortfolio()

  useEffect(() => {
    setHomepageConcept('workspace')
  }, [setHomepageConcept])

  return (
    <Concept05Provider>
      <PlatformShell>
        <Concept05ProjectBody />
      </PlatformShell>
    </Concept05Provider>
  )
}
