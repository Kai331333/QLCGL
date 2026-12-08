import type { StageId } from './types'

export type WorkItemKind = 'action' | 'waiting' | 'approaching' | 'done'

/** Display work stream for 协议签署负责人 — derived from the shared portfolio. */
export interface WorkItem {
  id: string
  kind: WorkItemKind
  action: string
  projectId: string
  projectName: string
  stageId: StageId
  why: string
  deadline: string
  dependency: string
  dateLabel?: string
}

/** 待我处理 — current-user action items */
export const MY_FOCUS_MINE: WorkItem[] = [
  {
    id: 'w1',
    kind: 'action',
    action: '确认最终协议版本',
    projectId: 'p4',
    projectName: '肿瘤合作项目',
    stageId: 'contract',
    why: '当前处于协议签署，终稿待中央商务确认',
    deadline: '今天截止',
    dependency: '待我确认终稿',
  },
  {
    id: 'w2',
    kind: 'action',
    action: '回应协议条款修改',
    projectId: 'p3',
    projectName: '心血管准入项目',
    stageId: 'approval',
    why: '审批退回后涉及协议条款调整，需协议签署负责人会签意见',
    deadline: '明天前',
    dependency: '法务昨日返回补件清单',
  },
  {
    id: 'w5',
    kind: 'action',
    action: '核对签署授权范围',
    projectId: 'p2',
    projectName: 'Y26 EP 项目',
    stageId: 'policy',
    why: '政策测算推进中，协议签署前需锁定授权范围',
    deadline: '本周内',
    dependency: '待我确认授权边界',
  },
  {
    id: 'w6',
    kind: 'action',
    action: '补充协议附件清单',
    projectId: 'p1',
    projectName: '全国民营医院合作项目',
    stageId: 'terminal',
    why: '终端收口后进入协议，需提前整理附件',
    deadline: '本周内',
    dependency: '待我整理附件',
  },
]

/** 等待他人 */
export const MY_FOCUS_WAITING: WorkItem[] = [
  {
    id: 'w3',
    kind: 'waiting',
    action: '检查签署材料',
    projectId: 'p1',
    projectName: '全国民营医院合作项目',
    stageId: 'terminal',
    why: '终端验证收口后预计进入协议签署，需提前核验签署主体材料',
    deadline: '预计 3 天后进入协议签署',
    dependency: '等待区域商务完成医院反馈',
  },
  {
    id: 'w4',
    kind: 'waiting',
    action: '确认待签署主体信息',
    projectId: 'p2',
    projectName: 'Y26 EP 项目',
    stageId: 'policy',
    why: '政策测算推进中，协议签署前需锁定签署主体与授权范围',
    deadline: '本周内',
    dependency: '等待中央商务确认指标拆分',
  },
  {
    id: 'w7',
    kind: 'waiting',
    action: '等待法务审阅修订稿',
    projectId: 'p4',
    projectName: '肿瘤合作项目',
    stageId: 'contract',
    why: '终稿确认前需法务完成修订稿审阅',
    deadline: '明天前',
    dependency: '等待法务',
  },
]

/** 即将进入协议签署责任 */
export const MY_FOCUS_APPROACHING: WorkItem[] = [
  {
    id: 'u1',
    kind: 'approaching',
    action: '预计进入协议阶段',
    projectId: 'p2',
    projectName: 'Y26 EP 项目',
    stageId: 'policy',
    why: '测算完成后进入审批，随后到协议签署',
    deadline: '2026-11-12',
    dependency: '政策测算进行中',
    dateLabel: '11/12',
  },
  {
    id: 'u2',
    kind: 'approaching',
    action: '协议节点',
    projectId: 'p3',
    projectName: '心血管准入项目',
    stageId: 'approval',
    why: '补件完成后可能快速转入协议签署',
    deadline: '2026-11-15',
    dependency: '审批补件中',
    dateLabel: '11/15',
  },
]

/** Flat list used by shared helpers / other layouts */
export const MY_FOCUS_TODAY: WorkItem[] = [...MY_FOCUS_MINE, ...MY_FOCUS_WAITING]

export const MY_FOCUS_UPCOMING: WorkItem[] = [...MY_FOCUS_APPROACHING]

export const MY_FOCUS_SUMMARY = {
  mine: MY_FOCUS_MINE.length,
  waitingOthers: MY_FOCUS_WAITING.length,
  approaching: MY_FOCUS_APPROACHING.length,
  doneThisMonth: 6,
}
