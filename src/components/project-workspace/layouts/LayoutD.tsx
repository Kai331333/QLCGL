import type { ReactNode } from 'react'
import type { Project, StageId } from '@/data/types'
import { STAGES, getStage } from '@/data/stages'
import { stageAccess, WORKSPACE_ACTOR } from '@/data/projectWorkspace'
import {
  ActivityRail,
  MyWorkRail,
  StageWorkspaceBody,
  ToastBanner,
  useWorkspaceActions,
} from '../shared'
import { cn } from '@/lib/utils'

type NavId = 'overview' | StageId | 'files' | 'activity'

/** D — Context navigator + canvas + activity. */
export function LayoutD({
  project,
  selectedStageId,
  onSelectStage,
}: {
  project: Project
  selectedStageId: StageId
  onSelectStage: (id: StageId) => void
}) {
  const actions = useWorkspaceActions()
  const nav: NavId = selectedStageId

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <nav className="flex w-[220px] shrink-0 flex-col border-r border-border bg-[#fafafa]">
        <div className="border-b border-border px-3 py-3">
          <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">项目导航</div>
          <div className="mt-1 text-[12px] font-medium text-[#18181B]">{project.name}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          <NavGroup label="概览">
            <NavItem
              active={false}
              label="项目概览"
              hint={`${project.progress}% · ${getStage(project.currentStageId).short}`}
              onClick={() => onSelectStage(project.currentStageId)}
            />
          </NavGroup>
          <NavGroup label="生命周期">
            {STAGES.map((s) => {
              const st = project.stages.find((x) => x.id === s.id)!
              const access = stageAccess(s.id)
              return (
                <NavItem
                  key={s.id}
                  active={nav === s.id}
                  label={s.name}
                  hint={`${st.status}${access === 'edit' ? ' · 可编辑' : ' · 只读'}`}
                  onClick={() => onSelectStage(s.id)}
                />
              )
            })}
          </NavGroup>
          <NavGroup label="资料与动态">
            <NavItem
              active={false}
              label="项目资料"
              hint="协议版本 / 审批摘要"
              onClick={() => onSelectStage('contract')}
            />
            <NavItem
              active={false}
              label="项目动态"
              hint={`${project.recentActivity.length} 条`}
              onClick={() => onSelectStage(project.currentStageId)}
            />
          </NavGroup>
        </div>
      </nav>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <ToastBanner message={actions.message} onDismiss={actions.dismiss} />
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_280px] overflow-hidden">
          <main className="min-h-0 overflow-y-auto border-r border-border bg-white p-5">
            <div className="mb-3 text-[11px] text-muted-foreground">
              工作画布 · {getStage(selectedStageId).name}
            </div>
            <StageWorkspaceBody project={project} stageId={selectedStageId} actions={actions} />
          </main>
          <aside className="flex min-h-0 flex-col gap-4 overflow-y-auto bg-[#fafafa] p-4">
            <div>
              <div className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">上下文</div>
              <ul className="space-y-1.5 text-[12px] text-[#3F3F46]">
                <li>角色 {WORKSPACE_ACTOR.role}</li>
                <li>项目阶段 {getStage(project.currentStageId).name}</li>
                <li>选中阶段 {getStage(selectedStageId).name}</li>
                <li>
                  权限{' '}
                  {stageAccess(selectedStageId) === 'edit' ? '可编辑本环节' : '只读 · 可请求补充'}
                </li>
              </ul>
            </div>
            <MyWorkRail
              projectId={project.id}
              selectedTaskId={actions.taskId}
              onSelectTask={actions.setTaskId}
            />
            <ActivityRail project={project} />
          </aside>
        </div>
      </div>
    </div>
  )
}

function NavGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-3">
      <div className="px-2 py-1 text-[10px] font-semibold tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  )
}

function NavItem({
  label,
  hint,
  active,
  onClick,
}: {
  label: string
  hint: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full flex-col items-start rounded-sm px-2 py-1.5 text-left transition-colors',
        active ? 'bg-[#181818] text-white' : 'hover:bg-white',
      )}
    >
      <span className="text-[12px] font-medium">{label}</span>
      <span className={cn('text-[10px]', active ? 'text-white/70' : 'text-muted-foreground')}>{hint}</span>
    </button>
  )
}
