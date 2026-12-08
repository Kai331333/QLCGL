import { getAgreementWorkspace, type AgreementDocVersion, type SigningEntity } from './projectWorkspace'

/**
 * DEMO-ONLY agreement-signing workflow for Project Workspace Layout A.
 * Sequence derived from workbook sheet「协议签署细化流程及重点-qinming」.
 * Not production source of truth.
 */

export type AgreementStepId =
  | 'gate'
  | 'template'
  | 'data'
  | 'send'
  | 'return'
  | 'loop'
  | 'stamp'
  | 'archive'

/** Visual / interaction state — not only color. */
export type AgreementStepState =
  | 'completed'
  | 'current'
  | 'preparation'
  | 'locked'
  | 'loop'
  | 'archive'

export interface AgreementWorkflowAction {
  id: string
  label: string
  primary?: boolean
}

export interface AgreementWorkflowStepDef {
  id: AgreementStepId
  stepNo: string
  title: string
  kind: 'gate' | 'step' | 'loop' | 'archive'
  checklist: string[]
  /** What unlocks this step when locked. */
  blockedBy?: string
  loopExit?: string
}

export interface AgreementWorkflowStepView extends AgreementWorkflowStepDef {
  state: AgreementStepState
  preparationAllowed: boolean
  availableActions: AgreementWorkflowAction[]
  nextAction?: string
  owner?: string
  deadline?: string
  blockingInputs?: string[]
}

export interface AgreementWorkflowTaskGroup {
  id: 'now' | 'prepare' | 'later'
  label: string
  tasks: Array<{ id: string; title: string; available: boolean; due?: string }>
}

export interface AgreementWorkflowSnapshot {
  currentStepId: AgreementStepId
  steps: AgreementWorkflowStepView[]
  taskGroups: AgreementWorkflowTaskGroup[]
  entity: SigningEntity
  versions: AgreementDocVersion[]
  commercialName: string
  thirdPartyName: string
  missingFields: string[]
  gateMetCount: number
  gateTotal: number
}

export const AGREEMENT_WORKFLOW_DEFS: AgreementWorkflowStepDef[] = [
  {
    id: 'gate',
    stepNo: '0',
    title: '前置条件',
    kind: 'gate',
    checklist: ['政策及指标审批通过', '协议审批通过', '上游输入材料完整', '商务口径已锁定'],
  },
  {
    id: 'template',
    stepNo: '1',
    title: '协议模板',
    kind: 'step',
    checklist: [
      '接收并确认协议模板',
      '选择适用年度模板',
      '关联原协议与补充协议 A+1',
      '保存模板接收邮件及文件',
    ],
    blockedBy: '完成前置条件核验后推进',
  },
  {
    id: 'data',
    stepNo: '2',
    title: '协议签署数据',
    kind: 'step',
    checklist: [
      '确认商业名称',
      '确认第三方名称',
      '确认签署主体',
      '确认授权代表',
      '补充协议签署数据',
      '归档相关邮件',
    ],
    blockedBy: '等待「协议模板」完成后开放',
  },
  {
    id: 'send',
    stepNo: '3',
    title: '协议发送',
    kind: 'step',
    checklist: [
      '在协议库录入协议',
      '关联协议及商业信息',
      '发送协议或生成下载链接',
      '通知相关区域和商务',
      '保存发送邮件',
    ],
    blockedBy: '等待「协议签署数据」完成后开放',
  },
  {
    id: 'return',
    stepNo: '4',
    title: '返回登记',
    kind: 'step',
    checklist: [
      '关联协议编号',
      '登记到达日期',
      '登记快递单号及份数',
      '检查商务签字',
      '检查客户盖章',
      '检查客户签字',
      '检查骑缝章',
      '上传返回文件或邮件',
      '判断返回合格 / 未合格',
    ],
    blockedBy: '等待「协议发送」完成后开放',
  },
  {
    id: 'loop',
    stepNo: '5',
    title: '未返回提醒',
    kind: 'loop',
    checklist: [
      '未返回进入提醒清单',
      '未合格发送补正邮件',
      '保存提醒时间和收件人',
      '保存邮件记录',
      '收到补正后返回「返回登记」重新校验',
      '返回合格后退出循环',
    ],
    blockedBy: '协议发送后进入循环追踪',
    loopExit: '返回合格后停止提醒，回到返回登记确认',
  },
  {
    id: 'stamp',
    stepNo: '6',
    title: '协议盖章',
    kind: 'step',
    checklist: [
      '绑定协议库及返回登记数据',
      '生成或补充 CLMS Date Summary',
      '记录公章日期',
      '记录回寄日期',
      '记录回寄单号',
      '保存回寄联系人、电话、地址',
      '保存回寄凭证',
    ],
    blockedBy: '等待返回校验合格后开放',
  },
  {
    id: 'archive',
    stepNo: '7',
    title: '协议存档',
    kind: 'archive',
    checklist: [
      '批量上传最终版协议',
      '保存相关邮件与凭证',
      '写入协议签署库',
      '输出正式签署协议和项目提报信息',
    ],
    blockedBy: '等待协议盖章完成后批量存档',
  },
]

/** Activity category labels for timeline association. */
export const AGREEMENT_ACTIVITY_CATEGORY: Record<string, string> = {
  template: '模板接收',
  data: '数据确认',
  send: '协议发送',
  return: '返回登记',
  loop: '补正提醒',
  stamp: '协议盖章',
  archive: '协议存档',
  gate: '前置条件',
}

/** Prototype focus: STEP 2 签署数据准备 · 确认签署主体. */
const PROTOTYPE_CURRENT: AgreementStepId = 'data'

function gateChecklistStatus(projectId: string): Array<{ label: string; met: boolean; detail?: string }> {
  const data = getAgreementWorkspace(projectId)
  const byLabel: Record<string, { met: boolean; detail?: string }> = {
    政策及指标审批通过: {
      met: false,
      detail: data.prerequisites.find((p) => p.id === 'pr-approval')?.detail,
    },
    协议审批通过: {
      met: false,
      detail: '协议审批尚未完成（演示）',
    },
    上游输入材料完整: {
      met: false,
      detail: data.prerequisites.find((p) => p.id === 'pr-terms')?.detail ?? '终端反馈等材料仍待收口',
    },
    商务口径已锁定: {
      met: false,
      detail: data.prerequisites.find((p) => p.id === 'pr-legal')?.detail ?? '依赖审批结论后的口径锁定',
    },
  }
  return AGREEMENT_WORKFLOW_DEFS[0].checklist.map((label) => ({
    label,
    met: byLabel[label]?.met ?? false,
    detail: byLabel[label]?.detail,
  }))
}

function stepState(id: AgreementStepId): AgreementStepState {
  if (id === 'gate') return 'preparation' // gate incomplete but inspectable; not the work focus
  if (id === 'template') return 'preparation'
  if (id === PROTOTYPE_CURRENT) return 'current'
  if (id === 'loop') return 'loop'
  if (id === 'archive') return 'archive'
  // send, return, stamp
  return 'locked'
}

function actionsFor(id: AgreementStepId, state: AgreementStepState): AgreementWorkflowAction[] {
  if (state === 'current' && id === 'data') {
    return [
      { id: 'confirm-entity', label: '确认签署主体', primary: true },
      { id: 'view-draft', label: '查看协议草稿' },
      { id: 'request-sign-info', label: '请求补充签署信息' },
    ]
  }
  if (state === 'preparation' && id === 'template') {
    return [{ id: 'upload', label: '上传协议版本' }]
  }
  if (state === 'preparation' && id === 'gate') {
    return [{ id: 'request-info', label: '请求补充上游材料' }]
  }
  return []
}

export function getAgreementWorkflow(projectId: string): AgreementWorkflowSnapshot {
  const data = getAgreementWorkspace(projectId)
  const gateItems = gateChecklistStatus(projectId)
  const gateMetCount = gateItems.filter((g) => g.met).length

  const missingFields: string[] = []
  if (data.entity.status !== '已确认') missingFields.push('签署主体未确认')
  if (data.entity.representative === '待指定') missingFields.push('授权代表待指定')
  if (!data.prerequisites.find((p) => p.id === 'pr-approval')?.met) {
    missingFields.push('政策及指标审批未完成（上游）')
  }

  const steps: AgreementWorkflowStepView[] = AGREEMENT_WORKFLOW_DEFS.map((def) => {
    const state = stepState(def.id)
    const preparationAllowed = state === 'preparation' || state === 'current'
    return {
      ...def,
      state,
      preparationAllowed,
      availableActions: actionsFor(def.id, state),
      nextAction: state === 'current' ? '确认签署主体' : undefined,
      owner: state === 'current' ? '协议签署负责人 · 商务中央' : undefined,
      deadline: state === 'current' ? data.tasks.find((t) => t.id === 't1')?.due : undefined,
      blockingInputs:
        state === 'current'
          ? missingFields
          : state === 'locked' || state === 'loop' || state === 'archive'
            ? def.blockedBy
              ? [def.blockedBy]
              : undefined
            : gateItems.filter((g) => !g.met).map((g) => g.label),
    }
  })

  // Attach gate checklist details onto gate step via blockingInputs (unmet)
  const gateStep = steps.find((s) => s.id === 'gate')!
  gateStep.blockingInputs = gateItems.filter((g) => !g.met).map((g) => `${g.label}${g.detail ? ` · ${g.detail}` : ''}`)

  const taskGroups: AgreementWorkflowTaskGroup[] = [
    {
      id: 'now',
      label: '现在',
      tasks: [{ id: 't1', title: '确认签署主体', available: true, due: '11 月 20 日' }],
    },
    {
      id: 'prepare',
      label: '可提前准备',
      tasks: [{ id: 't-prep-send', title: '准备协议发送所需材料', available: false }],
    },
    {
      id: 'later',
      label: '稍后',
      tasks: [
        { id: 't-send', title: '协议发送', available: false },
        { id: 't-return', title: '返回登记', available: false },
        { id: 't-loop', title: '补正追踪', available: false },
        { id: 't-stamp', title: '盖章与回寄', available: false },
        { id: 't-archive', title: '完成归档', available: false },
      ],
    },
  ]

  return {
    currentStepId: PROTOTYPE_CURRENT,
    steps,
    taskGroups,
    entity: data.entity,
    versions: data.versions,
    commercialName: data.entity.name,
    thirdPartyName: '待补充',
    missingFields,
    gateMetCount,
    gateTotal: gateItems.length,
  }
}

export function getAgreementWorkflowStep(projectId: string, stepId: AgreementStepId) {
  return getAgreementWorkflow(projectId).steps.find((s) => s.id === stepId)!
}
