import type { StageId } from './types'

/** Current prototype actor — agreement signing owner at Central Commercial. */
export const WORKSPACE_ACTOR = {
  org: '商务中央',
  role: '协议签署负责人',
  editableStageId: 'contract' as StageId,
} as const

export type WorkspaceLayoutId = 'A' | 'B' | 'C' | 'D'

export const WORKSPACE_LAYOUTS: Array<{ id: WorkspaceLayoutId; label: string; name: string }> = [
  { id: 'A', label: 'A', name: 'Lifecycle Workspace' },
  { id: 'B', label: 'B', name: 'Project Cockpit' },
  { id: 'C', label: 'C', name: 'Dual-Lane Workspace' },
  { id: 'D', label: 'D', name: 'Context + Canvas' },
]

export type StageAccess = 'edit' | 'view'

export function stageAccess(stageId: StageId): StageAccess {
  return stageId === WORKSPACE_ACTOR.editableStageId ? 'edit' : 'view'
}

export type AgreementStatus = '尚未开始' | '准备中' | '进行中'

export interface AgreementDocVersion {
  id: string
  name: string
  version: string
  uploader: string
  updatedAt: string
  reviewStatus: '草稿' | '评审中' | '候选' | '已确认'
}

export interface SigningEntity {
  name: string
  representative: string
  status: '未确认' | '待确认' | '已确认'
}

export interface ReviewParty {
  party: string
  status: '未开始' | '进行中' | '已确认' | '待补充'
}

export interface AgreementTask {
  id: string
  title: string
  status: '待办' | '进行中' | '已完成'
  due?: string
}

export interface AgreementPrerequisite {
  id: string
  label: string
  met: boolean
  detail: string
}

export interface AgreementWorkspaceData {
  status: AgreementStatus
  prerequisites: AgreementPrerequisite[]
  versions: AgreementDocVersion[]
  entity: SigningEntity
  reviews: ReviewParty[]
  tasks: AgreementTask[]
  primaryActions: Array<{ id: string; label: string; enabled: boolean }>
}

/** DEMO agreement-work content keyed by project. Shared across layouts A–D. */
export const AGREEMENT_BY_PROJECT: Record<string, AgreementWorkspaceData> = {
  p1: {
    status: '准备中',
    prerequisites: [
      {
        id: 'pr-approval',
        label: '政策及指标审批完成',
        met: false,
        detail: '项目当前仍在终端验证，审批尚未开始',
      },
      {
        id: 'pr-entity',
        label: '签署主体已确认',
        met: false,
        detail: '候选主体待中央商务确认',
      },
      {
        id: 'pr-terms',
        label: '商务条款终稿',
        met: false,
        detail: '依赖审批结论后的条款锁定',
      },
      {
        id: 'pr-legal',
        label: '法务初审意见',
        met: false,
        detail: '可先发起预审，正式确认需审批通过后',
      },
    ],
    versions: [
      {
        id: 'v1',
        name: '协议草稿',
        version: 'v1',
        uploader: '王笑笑',
        updatedAt: '11 月 2 日',
        reviewStatus: '草稿',
      },
      {
        id: 'v2',
        name: '协议草稿',
        version: 'v2',
        uploader: '王笑笑',
        updatedAt: '11 月 7 日',
        reviewStatus: '评审中',
      },
      {
        id: 'vc',
        name: '最终候选版本',
        version: '候选',
        uploader: '待上传',
        updatedAt: '未生成',
        reviewStatus: '草稿',
      },
    ],
    entity: {
      name: '华东民营医院联盟总院',
      representative: '待指定',
      status: '待确认',
    },
    reviews: [
      { party: '中央商务', status: '进行中' },
      { party: '区域商务', status: '未开始' },
      { party: '法务', status: '待补充' },
    ],
    tasks: [
      { id: 't1', title: '确认签署主体', status: '进行中', due: '11 月 20 日' },
      { id: 't2', title: '准备协议草稿材料包', status: '待办', due: '11 月 22 日' },
      { id: 't3', title: '核对已审批政策口径输入', status: '待办' },
      { id: 't4', title: '请求终端反馈收口材料', status: '待办' },
    ],
    primaryActions: [
      { id: 'upload', label: '上传协议版本', enabled: true },
      { id: 'confirm-entity', label: '确认签署主体', enabled: true },
      { id: 'legal-review', label: '发起法务确认', enabled: true },
      { id: 'request-info', label: '请求补充材料', enabled: true },
      { id: 'complete', label: '完成签署', enabled: false },
    ],
  },
}

const AGREEMENT_FALLBACK: AgreementWorkspaceData = AGREEMENT_BY_PROJECT.p1

export function getAgreementWorkspace(projectId: string): AgreementWorkspaceData {
  return AGREEMENT_BY_PROJECT[projectId] ?? AGREEMENT_FALLBACK
}

/** Dual-lane “my agreement” process nodes (Layout C). */
export const AGREEMENT_LANE_STEPS = [
  { id: 'preview', label: '材料预览' },
  { id: 'entity', label: '签署主体确认' },
  { id: 'draft', label: '协议草稿准备' },
  { id: 'legal', label: '法务确认' },
  { id: 'commercial', label: '商务确认' },
  { id: 'sign', label: '最终签署' },
] as const

export type AgreementLaneStepId = (typeof AGREEMENT_LANE_STEPS)[number]['id']

/** Spatial dependency edges between project stages and agreement lane. */
export const LANE_DEPENDENCIES: Array<{ fromStage: StageId; toStep: AgreementLaneStepId; label: string }> =
  [
    { fromStage: 'approval', toStep: 'draft', label: '审批完成 → 协议草稿确认' },
    { fromStage: 'policy', toStep: 'preview', label: '测算结果 → 材料预览' },
    { fromStage: 'terminal', toStep: 'entity', label: '终端收口 → 主体确认' },
  ]

export interface PaymentStageSummary {
  frequency: string
  plannedCycle: string
  owner: string
  status: string
}

export const PAYMENT_SUMMARY: PaymentStageSummary = {
  frequency: '按季度结算',
  plannedCycle: 'Q4 2026 首批次',
  owner: '财务',
  status: '未开始',
}

export function readonlyTooltip(stageId: StageId): string {
  if (stageId === WORKSPACE_ACTOR.editableStageId) {
    return '当前角色可在协议签署环节编辑与推进'
  }
  return '当前角色仅可查看；如需变更请联系阶段负责人或请求补充'
}
