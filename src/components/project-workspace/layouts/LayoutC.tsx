import { useState } from 'react'
import type { Project, StageId } from '@/data/types'
import { STAGES, getStage } from '@/data/stages'
import {
  AGREEMENT_LANE_STEPS,
  LANE_DEPENDENCIES,
  stageAccess,
  type AgreementLaneStepId,
} from '@/data/projectWorkspace'
import {
  StageWorkspaceBody,
  ToastBanner,
  useWorkspaceActions,
} from '../shared'
import { cn } from '@/lib/utils'

/** C — Dual-Lane: project path ↔ agreement responsibilities. */
export function LayoutC({
  project,
  selectedStageId,
  onSelectStage,
}: {
  project: Project
  selectedStageId: StageId
  onSelectStage: (id: StageId) => void
}) {
  const actions = useWorkspaceActions()
  const [laneStep, setLaneStep] = useState<AgreementLaneStepId>('entity')
  const currentIdx = STAGES.findIndex((s) => s.id === project.currentStageId)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4">
      <ToastBanner message={actions.message} onDismiss={actions.dismiss} />

      <div className="relative shrink-0 border border-border bg-white p-4">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">双轨流程</div>
          <div className="text-[11px] text-muted-foreground">
            项目路径与协议职责并行 · 依赖关系见虚线标注
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <div className="mb-2 text-[11px] font-medium text-[#18181B]">PROJECT LANE</div>
            <div className="relative grid grid-cols-7 gap-2">
              {STAGES.map((s, i) => {
                const st = project.stages.find((x) => x.id === s.id)!
                const selected = selectedStageId === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectStage(s.id)}
                    className={cn(
                      'relative z-[1] border px-2 py-2.5 text-left',
                      selected ? 'border-[#181818] bg-[#f1f1ef]' : 'border-border hover:bg-[#fafafa]',
                    )}
                  >
                    <div className="text-[11px] font-semibold">{s.short}</div>
                    <div className="mt-1 text-[10px] text-muted-foreground">{st.status}</div>
                    {i === currentIdx ? (
                      <div className="mt-1 text-[10px] font-medium">项目当前位置</div>
                    ) : null}
                    {stageAccess(s.id) === 'edit' ? (
                      <div className="mt-1 text-[10px]">可编辑</div>
                    ) : null}
                  </button>
                )
              })}
              <div
                className="pointer-events-none absolute top-[18px] right-3 left-3 z-0 h-px bg-[#D4D4D8]"
                aria-hidden
              />
            </div>
          </div>

          <div className="relative px-2">
            {LANE_DEPENDENCIES.map((dep) => {
              const fromIdx = STAGES.findIndex((s) => s.id === dep.fromStage)
              const toIdx = AGREEMENT_LANE_STEPS.findIndex((s) => s.id === dep.toStep)
              if (fromIdx < 0 || toIdx < 0) return null
              return (
                <div
                  key={dep.label}
                  className="mb-1 text-[10px] text-muted-foreground"
                  style={{ marginLeft: `${(fromIdx / 7) * 100}%` }}
                >
                  ⇢ {dep.label}
                </div>
              )
            })}
          </div>

          <div>
            <div className="mb-2 text-[11px] font-medium text-[#18181B]">MY AGREEMENT LANE</div>
            <div className="relative grid grid-cols-6 gap-2">
              {AGREEMENT_LANE_STEPS.map((step) => {
                const selected = laneStep === step.id
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => {
                      setLaneStep(step.id)
                      onSelectStage('contract')
                    }}
                    className={cn(
                      'relative z-[1] border px-2 py-2.5 text-left',
                      selected ? 'border-[#181818] bg-[#181818] text-white' : 'border-border hover:bg-[#fafafa]',
                    )}
                  >
                    <div className="text-[11px] font-semibold">{step.label}</div>
                    <div className={cn('mt-1 text-[10px]', selected ? 'text-white/70' : 'text-muted-foreground')}>
                      协议职责
                    </div>
                  </button>
                )
              })}
              <div
                className="pointer-events-none absolute top-[18px] right-3 left-3 z-0 h-px border-t border-dashed border-[#A1A1AA]"
                aria-hidden
              />
            </div>
          </div>
        </div>
      </div>

      <section className="min-h-0 flex-1 overflow-y-auto border border-border bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
          <span>
            画布 · {getStage(selectedStageId).name}
            {selectedStageId === 'contract' ? ` · ${AGREEMENT_LANE_STEPS.find((s) => s.id === laneStep)?.label}` : ''}
          </span>
        </div>
        <StageWorkspaceBody project={project} stageId={selectedStageId} actions={actions} />
      </section>
    </div>
  )
}
