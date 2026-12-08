import { useRef } from 'react'
import type { Project, StageId } from '@/data/types'
import { LifecycleRail, ToastBanner, useWorkspaceActions } from '../shared'
import { LayoutAStageDetail } from '../layoutA/LayoutAStageDetail'
import { AgreementWorkflowCanvas } from '../layoutA/AgreementWorkflowCanvas'

/** A — Lifecycle Workspace: Work Mode (协议签署) vs Record Mode (other stages). */
export function LayoutA({
  project,
  selectedStageId,
  onSelectStage,
}: {
  project: Project
  selectedStageId: StageId
  onSelectStage: (id: StageId) => void
}) {
  const actions = useWorkspaceActions()
  const recordScrollRef = useRef<HTMLElement>(null)
  const isWorkMode = selectedStageId === 'contract'

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4">
      <ToastBanner message={actions.message} onDismiss={actions.dismiss} />
      <div className="shrink-0">
        <LifecycleRail project={project} selectedStageId={selectedStageId} onSelect={onSelectStage} />
      </div>

      {isWorkMode ? (
        <AgreementWorkflowCanvas
          projectId={project.id}
          versionId={actions.versionId}
          onSelectVersion={actions.setVersionId}
          onAction={actions.onAction}
        />
      ) : (
        <section
          ref={recordScrollRef}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto border border-border bg-white p-5"
        >
          <LayoutAStageDetail
            project={project}
            stageId={selectedStageId}
            actions={actions}
            scrollParentRef={recordScrollRef}
          />
        </section>
      )}
    </div>
  )
}
