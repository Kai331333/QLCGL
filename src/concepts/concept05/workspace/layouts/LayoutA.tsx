import { useRef } from 'react'
import { useLocation } from 'react-router-dom'
import type { AgreementStepId } from '@/data/agreementWorkflow'
import type { Project, StageId } from '@/data/types'
import { concept05StageAccess } from '@/concepts/concept05/roleJourney/permissions'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { cn } from '@/lib/utils'
import { LifecycleRail, ToastBanner, useWorkspaceActions } from '../shared'
import { LayoutAStageDetail } from '../layoutA/LayoutAStageDetail'
import { AgreementWorkflowCanvas } from '../layoutA/AgreementWorkflowCanvas'
import { DemandCollaborationPilot } from '../demandPilot/DemandCollaborationPilot'
import { FeasibilityCollaborationPilot } from '../feasibilityPilot/FeasibilityCollaborationPilot'

/** A — Lifecycle Workspace: Work Mode (editable stage) vs Record Mode. */
export function LayoutA({
  project,
  selectedStageId,
  onSelectStage,
  focusStepId,
}: {
  project: Project
  selectedStageId: StageId
  onSelectStage: (id: StageId) => void
  focusStepId?: AgreementStepId | null
}) {
  const role = useConcept05Role()
  const location = useLocation()
  const actions = useWorkspaceActions()
  const recordScrollRef = useRef<HTMLElement>(null)
  const handoffEnterRef = useRef(false)
  // Old multi-step agreement canvas stays for agreement_owner only.
  // Steven / 王悦 use the single AgreementSignPanel table.
  const isWorkMode =
    selectedStageId === 'contract' &&
    role.id === 'agreement_owner' &&
    concept05StageAccess(project, 'contract') === 'edit'
  const isDemandPilot = selectedStageId === 'demand'
  const isFeasibilityPilot = selectedStageId === 'feasibility'
  if (
    isFeasibilityPilot &&
    Boolean((location.state as { fromDemandSubmit?: boolean } | null)?.fromDemandSubmit)
  ) {
    handoffEnterRef.current = true
  }
  if (!isFeasibilityPilot) handoffEnterRef.current = false
  const handoffEnter = isFeasibilityPilot && handoffEnterRef.current

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-4 pt-3">
      <ToastBanner message={actions.message} onDismiss={actions.dismiss} />
      <div className="shrink-0">
        <LifecycleRail project={project} selectedStageId={selectedStageId} onSelect={onSelectStage} />
      </div>

      {isWorkMode ? (
        <AgreementWorkflowCanvas
          key={`contract-${selectedStageId}`}
          projectId={project.id}
          versionId={actions.versionId}
          onSelectVersion={actions.setVersionId}
          onAction={actions.onAction}
          focusStepId={focusStepId}
        />
      ) : (
        <section
          key={selectedStageId}
          ref={recordScrollRef}
          className={cn(
            'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border border-border bg-white',
            isDemandPilot && 'border-[#E8ECF0]',
            handoffEnter ? 'ui-stage-enter-handoff' : 'ui-stage-enter',
          )}
        >
          {isDemandPilot ? (
            <DemandCollaborationPilot project={project} />
          ) : isFeasibilityPilot ? (
            <FeasibilityCollaborationPilot project={project} />
          ) : (
            <LayoutAStageDetail
              project={project}
              stageId={selectedStageId}
              actions={actions}
              scrollParentRef={recordScrollRef}
            />
          )}
        </section>
      )}
    </div>
  )
}
