import type { RefObject } from 'react'
import type { Project, StageId } from '@/data/types'
import { getStage } from '@/data/stages'
import {
  getStageActivities,
  getStageOutcomeSummary,
  getStageSubsteps,
} from '@/data/stageActivity'
import { PAYMENT_SUMMARY } from '@/data/projectWorkspace'
import { MetaRow, ReadonlyMark, SectionLabel } from '../shared'
import { Button } from '@/components/ui/button'
import { StageActivityTimeline } from './StageActivityTimeline'
import { SubStageProgress } from './SubStageProgress'

type Actions = {
  versionId: string | null
  setVersionId: (id: string) => void
  taskId: string | null
  setTaskId: (id: string) => void
  onAction: (actionId: string) => void
  requestInfo: () => void
}

/**
 * Layout A Record Mode — full-width stage record for non-agreement stages.
 * Header → Summary → Sub-steps → Activity / Related → read-only actions.
 */
export function LayoutAStageDetail({
  project,
  stageId,
  actions,
}: {
  project: Project
  stageId: StageId
  actions: Actions
  scrollParentRef?: RefObject<HTMLElement | null>
}) {
  const stage = project.stages.find((s) => s.id === stageId)!
  const activities = getStageActivities(project.id, stageId, stage.status)
  const meta = getStage(stageId)
  const outcome = getStageOutcomeSummary(project.id, stageId, stage)
  const substeps = getStageSubsteps(project.id, stageId, stage)
  const related = [
    ...(project.workObjects ?? [])
      .filter((w) => w.stageId === stageId)
      .map((w) => ({ id: w.id, label: w.label, meta: w.type })),
    ...project.milestones
      .filter((m) => m.stageId === stageId)
      .map((m) => ({ id: m.id, label: m.title, meta: m.date })),
  ]
  const owner = stage.owner || stage.pendingWith || project.pendingWith
  const isFuture = stage.status === '未开始'
  const isPayment = stageId === 'payment'
  const timelineActivities = isFuture && activities.length === 0 ? [] : activities

  return (
    <div className="space-y-5">
      {/* A. Stage Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#18181B]">{meta.name}</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            {stage.status}
            {stage.progressLabel ? ` · ${stage.progressLabel}` : ''}
          </p>
        </div>
        <ReadonlyMark stageId={stageId} />
      </div>

      {/* B. Compact summary */}
      <section>
        <SectionLabel>阶段摘要</SectionLabel>
        {isPayment ? (
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 md:grid-cols-4">
            <MetaRow label="支付频率" value={PAYMENT_SUMMARY.frequency} />
            <MetaRow label="计划周期" value={PAYMENT_SUMMARY.plannedCycle} />
            <MetaRow label="负责团队" value={PAYMENT_SUMMARY.owner} />
            <MetaRow label="状态" value={PAYMENT_SUMMARY.status} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 md:grid-cols-4">
            <MetaRow label="状态" value={stage.status} />
            {owner ? <MetaRow label="负责人" value={owner} /> : null}
            {outcome ? <MetaRow label="完成结果" value={outcome.outcome} /> : null}
            {outcome ? <MetaRow label="完成时间" value={outcome.completedAt} /> : null}
            {!outcome && stage.deadline ? <MetaRow label="节点" value={stage.deadline} /> : null}
            {!outcome && stage.dwellDays != null ? (
              <MetaRow label="阶段停留" value={`${stage.dwellDays} 天`} />
            ) : null}
            {!outcome && stage.progressLabel ? (
              <MetaRow label="当前进度" value={stage.progressLabel} />
            ) : null}
          </div>
        )}
        {stage.blocker ? (
          <p className="mt-3 border border-border bg-[#f1f1ef] px-3 py-2 text-[12px] leading-relaxed">
            {stage.blocker}
          </p>
        ) : null}
        {!outcome && stage.notes ? (
          <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">{stage.notes}</p>
        ) : null}
        {isPayment ? (
          <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
            返利执行由财务团队推进。当前角色可查看计划，不可操作支付执行。
          </p>
        ) : null}
      </section>

      {/* C. Sub-stage Progress */}
      {substeps && substeps.length > 0 ? <SubStageProgress steps={substeps} /> : null}

      {/* D + E. Timeline and related records — use width when both present */}
      <div
        className={
          related.length > 0
            ? 'grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(220px,0.8fr)]'
            : undefined
        }
      >
        <StageActivityTimeline activities={timelineActivities} />
        {related.length > 0 ? (
          <section>
            <SectionLabel>相关记录</SectionLabel>
            <ul className="space-y-1.5 text-[12px] text-[#3F3F46]">
              {related.map((r) => (
                <li key={r.id} className="flex justify-between gap-3 border-b border-border/70 py-1.5">
                  <span>{r.label}</span>
                  <span className="shrink-0 text-muted-foreground">{r.meta}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {/* F. Permission-based Actions — read-only only */}
      {!isFuture ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={actions.requestInfo}>
            请求补充
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={actions.requestInfo}>
            联系负责人
          </Button>
        </div>
      ) : null}
    </div>
  )
}
