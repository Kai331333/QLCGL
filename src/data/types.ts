export const STAGE_IDS = [
  'demand',
  'feasibility',
  'terminal',
  'policy',
  'approval',
  'contract',
  'payment',
] as const

export type StageId = (typeof STAGE_IDS)[number]

export type ProjectStatus = '草稿' | '进行中' | '暂停' | '已完成' | '已取消'

export type ProjectHealth = '正常' | '需要关注' | '存在风险' | '已逾期' | '已阻塞'

export type StageStatus =
  | '未开始'
  | '进行中'
  | '等待反馈'
  | '待审批'
  | '已退回'
  | '已完成'

export type PendingRole =
  | '中央商务'
  | '区域商务'
  | '法务'
  | '财务'
  | '外部医院'
  | '系统处理'

export type PortfolioViewId =
  | 'lifecycle'
  | 'landscape'
  | 'density'
  | 'timeline'
  | 'stage-board'
  | 'list'

/** Prototype homepage concept exploration modes. */
export type HomepageConceptId =
  | 'lifecycle'
  | 'landscape'
  | 'focus'
  | 'command'
  | 'workspace'

export interface StageDefinition {
  id: StageId
  name: string
  short: string
}

export interface ProjectStage {
  id: StageId
  status: StageStatus
  progressLabel?: string
  pendingWith?: PendingRole
  dwellDays?: number
  deadline?: string
  owner?: string
  blocker?: string
  notes?: string
  /** This node is not part of the project's path. */
  skipped?: boolean
  metrics?: Record<string, string | number>
  /** Inclusive month index 0-11 for timeline prototype. */
  rangeStart?: number
  rangeEnd?: number
}

export interface Milestone {
  id: string
  title: string
  date: string
  stageId?: StageId
  kind?: 'deadline' | 'payment' | 'approval' | 'contract'
}

export interface WorkObjectSummary {
  id: string
  label: string
  type: 'hospital' | 'payment-cycle' | 'approval-item' | 'document'
  stageId: StageId
}

export interface Project {
  id: string
  name: string
  region: string
  owner: string
  status: ProjectStatus
  health: ProjectHealth
  progress: number
  currentStageId: StageId
  pendingWith: PendingRole
  dwellDays: number
  nextStep: string
  deadline: string
  updatedAt: string
  year: number
  stages: ProjectStage[]
  milestones: Milestone[]
  recentActivity: Array<{ title: string; meta: string }>
  workObjects?: WorkObjectSummary[]
  /** Timeline plan range in month indices 0-11. */
  planStart: number
  planEnd: number
}

export interface PortfolioFilters {
  query: string
  region: string
  health: ProjectHealth | '全部'
  view: PortfolioViewId
}

export interface InspectorSelection {
  projectId: string
  stageId?: StageId
}
