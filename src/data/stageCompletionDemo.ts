import type { StageId } from './types'

/**
 * DEMO-ONLY completion metadata for lifecycle Tooltips.
 * Not production source of truth — do not use for business logic.
 */
export type StageCompletionDemo = {
  completedAt: string
  completedBy: string
  outcome: string
}

const DEFAULTS: Record<StageId, StageCompletionDemo> = {
  demand: { completedAt: '10 月 12 日', completedBy: '中央商务', outcome: '需求已登记' },
  feasibility: { completedAt: '10 月 28 日', completedBy: '法务', outcome: '可行性评估通过' },
  terminal: { completedAt: '11 月 3 日', completedBy: '区域商务', outcome: '终端验证已归档' },
  policy: { completedAt: '11 月 5 日', completedBy: '中央商务', outcome: '政策测算完成' },
  approval: { completedAt: '11 月 8 日', completedBy: '法务', outcome: '审批通过' },
  contract: { completedAt: '11 月 10 日', completedBy: '中央商务', outcome: '协议已签署' },
  payment: { completedAt: '11 月 12 日', completedBy: '财务', outcome: '支付批次确认' },
}

/** Project-specific overrides aligned with existing activity copy where possible. */
const OVERRIDES: Partial<Record<string, StageCompletionDemo>> = {
  'p1:demand': { completedAt: '9 月 20 日', completedBy: '中央商务', outcome: '需求已登记' },
  'p1:feasibility': { completedAt: '10 月 8 日', completedBy: '法务', outcome: '可行性评估通过' },
  'p2:demand': { completedAt: '9 月 28 日', completedBy: '中央商务', outcome: '需求已登记' },
  'p2:feasibility': { completedAt: '10 月 15 日', completedBy: '法务', outcome: '可行性评估通过' },
  'p2:terminal': { completedAt: '11 月 3 日', completedBy: '系统', outcome: '终端验证已归档' },
  'p3:demand': { completedAt: '9 月 18 日', completedBy: '中央商务', outcome: '需求已登记' },
  'p3:feasibility': { completedAt: '10 月 6 日', completedBy: '法务', outcome: '可行性评估通过' },
  'p3:terminal': { completedAt: '10 月 22 日', completedBy: '区域商务', outcome: '终端验证已归档' },
  'p3:policy': { completedAt: '11 月 1 日', completedBy: '中央商务', outcome: '政策测算完成' },
}

export function getStageCompletionDemo(
  projectId: string,
  stageId: StageId,
): StageCompletionDemo {
  return OVERRIDES[`${projectId}:${stageId}`] ?? DEFAULTS[stageId]
}
