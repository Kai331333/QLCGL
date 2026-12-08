import type { Project, StageId } from '@/data/types'
import { getStage } from '@/data/stages'
import { getAgreementWorkspace, WORKSPACE_ACTOR } from '@/data/projectWorkspace'
import {
  ActivityRail,
  LifecycleRail,
  StageWorkspaceBody,
  ToastBanner,
  useWorkspaceActions,
} from '../shared'

/** B — Project Cockpit: condition / my work / risks + lower lifecycle & docs. */
export function LayoutB({
  project,
  selectedStageId,
  onSelectStage,
}: {
  project: Project
  selectedStageId: StageId
  onSelectStage: (id: StageId) => void
}) {
  const actions = useWorkspaceActions()
  const agreement = getAgreementWorkspace(project.id)
  const current = project.stages.find((s) => s.id === project.currentStageId)!
  const openTasks = agreement.tasks.filter((t) => t.status !== '已完成')
  const unmet = agreement.prerequisites.filter((p) => !p.met)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4">
      <ToastBanner message={actions.message} onDismiss={actions.dismiss} />

      <div className="grid shrink-0 grid-cols-3 gap-3">
        <section className="border border-border bg-white p-3">
          <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">项目进展</div>
          <div className="mt-2 text-[20px] font-semibold tabular-nums tracking-tight">{project.progress}%</div>
          <div className="mt-1 text-[12px] text-[#3F3F46]">
            当前 {getStage(project.currentStageId).name}
            {current.progressLabel ? ` · ${current.progressLabel}` : ''}
          </div>
          <div className="mt-2 h-1 overflow-hidden bg-[#E4E4E7]">
            <div className="h-full bg-[#181818]" style={{ width: `${project.progress}%` }} />
          </div>
          <button
            type="button"
            className="mt-3 text-[12px] font-medium underline-offset-2 hover:underline"
            onClick={() => onSelectStage(project.currentStageId)}
          >
            查看当前阶段
          </button>
        </section>

        <section className="border border-border bg-white p-3">
          <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">我的协议工作</div>
          <div className="mt-2 text-[13px] font-medium text-[#18181B]">{WORKSPACE_ACTOR.role}</div>
          <ul className="mt-2 space-y-1.5">
            {openTasks.slice(0, 3).map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className="w-full text-left text-[12px] hover:underline"
                  onClick={() => {
                    onSelectStage('contract')
                    actions.setTaskId(t.id)
                  }}
                >
                  {t.title}
                  <span className="text-muted-foreground"> · {t.status}</span>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="mt-3 text-[12px] font-medium underline-offset-2 hover:underline"
            onClick={() => onSelectStage('contract')}
          >
            打开协议工作区
          </button>
        </section>

        <section className="border border-border bg-white p-3">
          <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">依赖与风险</div>
          <ul className="mt-2 space-y-2 text-[12px] text-[#3F3F46]">
            <li>
              健康度 <span className="font-medium text-[#18181B]">{project.health}</span>
            </li>
            {current.blocker ? <li>{current.blocker}</li> : <li>等待 {project.pendingWith}</li>}
            <li>协议前置未满足 {unmet.length} 项</li>
          </ul>
          <button
            type="button"
            className="mt-3 text-[12px] font-medium underline-offset-2 hover:underline"
            onClick={actions.requestInfo}
          >
            请求补充材料
          </button>
        </section>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.4fr)_minmax(240px,0.9fr)] gap-3 overflow-hidden">
        <div className="flex min-h-0 flex-col gap-3 overflow-hidden">
          <div className="shrink-0 border border-border bg-white p-3">
            <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">生命周期</div>
            <LifecycleRail
              project={project}
              selectedStageId={selectedStageId}
              onSelect={onSelectStage}
              compact
            />
          </div>
          <section className="min-h-0 flex-1 overflow-y-auto border border-border bg-white p-4">
            <StageWorkspaceBody project={project} stageId={selectedStageId} actions={actions} />
          </section>
        </div>
        <aside className="flex min-h-0 flex-col gap-4 overflow-y-auto border border-border bg-[#fafafa] p-4">
          <div>
            <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">关键文件</div>
            <ul className="space-y-1.5 text-[12px]">
              {agreement.versions.map((v) => (
                <li key={v.id} className="flex justify-between gap-2 border-b border-border/70 py-1.5">
                  <span>
                    {v.name} {v.version}
                  </span>
                  <span className="text-muted-foreground">{v.reviewStatus}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">即将到来</div>
            <ul className="space-y-1.5 text-[12px] text-[#3F3F46]">
              {project.milestones.slice(0, 3).map((m) => (
                <li key={m.id}>
                  {m.title}
                  <span className="text-muted-foreground"> · {m.date}</span>
                </li>
              ))}
            </ul>
          </div>
          <ActivityRail project={project} />
        </aside>
      </div>
    </div>
  )
}
