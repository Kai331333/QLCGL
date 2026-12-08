import type { StageDefinition, StageId } from './types'

export const STAGES: StageDefinition[] = [
  { id: 'demand', name: '需求发起', short: '需求' },
  { id: 'feasibility', name: '可行性评估', short: '可行' },
  { id: 'terminal', name: '终端筛选及验证', short: '终端' },
  { id: 'policy', name: '政策及指标测算', short: '政策' },
  { id: 'approval', name: '政策及指标审批', short: '审批' },
  { id: 'contract', name: '协议签署', short: '协议签署' },
  { id: 'payment', name: '返利计算与支付', short: '返利支付' },
]

/** Display-only substeps for stage workspace composition in Inspector. */
export const STAGE_SUBSTEPS: Record<string, string[]> = {
  demand: ['需求起草', '干系人确认', '立项提交', '中央商务受理'],
  feasibility: ['资料收集', '法律风险评估', '合规边界确认', '可行性结论'],
  terminal: ['清单上传', '商务确认', '邮件发送', '等待医院反馈', '完整性检查', '最终验证'],
  policy: ['指标拆分', '政策测算', '财务影响', '测算确认'],
  approval: ['材料提交', '法务审查', '审批决议', '意见归档'],
  contract: ['协议模板', '签署数据', '协议发送', '返回登记', '未返回提醒', '协议盖章', '协议存档'],
  payment: ['批次计算', '财务复核', '支付确认', '回执归档'],
}

export function getStage(id: StageId) {
  return STAGES.find((s) => s.id === id)!
}
