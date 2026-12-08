import { useEffect, useState } from 'react'
import {
  getAgreementWorkflow,
  type AgreementStepId,
} from '@/data/agreementWorkflow'
import { getStageActivities } from '@/data/stageActivity'
import { AgreementWorkflowSteps } from './AgreementWorkflowSteps'
import { AgreementStepDetail } from './AgreementStepDetail'
import { StageActivityTimeline } from './StageActivityTimeline'

/** Layout A — narrow workflow navigator + wide working canvas. */
export function AgreementWorkflowCanvas({
  projectId,
  versionId,
  onSelectVersion,
  onAction,
  focusStepId,
}: {
  projectId: string
  versionId: string | null
  onSelectVersion: (id: string) => void
  onAction: (actionId: string) => void
  /** Optional deep-link focus from Concept 05 notifications. */
  focusStepId?: AgreementStepId | null
}) {
  const snapshot = getAgreementWorkflow(projectId)
  const [selectedStepId, setSelectedStepId] = useState<AgreementStepId>(
    focusStepId && snapshot.steps.some((s) => s.id === focusStepId)
      ? focusStepId
      : snapshot.currentStepId,
  )

  useEffect(() => {
    if (!focusStepId) return
    if (!snapshot.steps.some((s) => s.id === focusStepId)) return
    setSelectedStepId(focusStepId)
  }, [focusStepId, projectId])

  const step = snapshot.steps.find((s) => s.id === selectedStepId) ?? snapshot.steps[2]
  const activities = getStageActivities(projectId, 'contract')

  return (
    <div className="flex min-h-0 flex-1 gap-4 overflow-hidden">
      <aside className="flex w-[248px] shrink-0 flex-col overflow-y-auto border border-border bg-white py-3">
        <AgreementWorkflowSteps
          steps={snapshot.steps}
          selectedStepId={selectedStepId}
          onSelect={setSelectedStepId}
        />
      </aside>

      <section className="min-h-0 min-w-0 flex-1 overflow-y-auto border border-border bg-white p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#18181B]">协议签署</h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              协议追踪闭环 · 当前 {snapshot.steps.find((s) => s.id === snapshot.currentStepId)?.title}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded bg-[#181818] px-1.5 py-0.5 text-[10px] font-medium text-white">
              可编辑
            </span>
          </div>
        </div>

        <AgreementStepDetail
          snapshot={snapshot}
          step={step}
          onAction={onAction}
          onSelectVersion={onSelectVersion}
          selectedVersionId={versionId}
        />

        <div className="mt-6">
          <StageActivityTimeline activities={activities} />
        </div>
      </section>
    </div>
  )
}
