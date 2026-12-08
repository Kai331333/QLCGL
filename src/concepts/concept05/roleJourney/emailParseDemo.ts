/**
 * Deterministic DEMO email → project draft adapter.
 * No external AI API. Clearly labeled as prototype parsing.
 */

import { STAGES } from '@/data/stages'
import type { StageId, StageStatus } from '@/data/types'

export type FieldParseStatus = '已识别' | '建议值' | '需要确认' | '缺失'

export type StageSuggestion = {
  stageId: StageId
  /** AI suggestion only — never authoritative. */
  suggestedStatus: StageStatus | '待核实'
  completedAt?: string
  owner?: string
  evidence?: string
  verification: '已识别' | '需要确认' | '待核实'
}

export type FieldSource =
  | '邮件主题'
  | '邮件正文'
  | '附件名称'
  | '附件内容'
  | '当前用户'
  | '未识别'

export type ParsedProjectDraft = {
  isDemoParse: true
  label: 'AI 解析草稿 / 演示解析结果'
  warnings: string[]
  subject: string
  emailFileName?: string
  fields: {
    name: { value: string; status: FieldParseStatus; source: FieldSource; excerpt?: string }
    region: { value: string; status: FieldParseStatus; source: FieldSource; excerpt?: string }
    projectType: { value: string; status: FieldParseStatus; source: FieldSource; excerpt?: string }
    demandBackground: {
      value: string
      status: FieldParseStatus
      source: FieldSource
      excerpt?: string
    }
    cooperationScope: {
      value: string
      status: FieldParseStatus
      source: FieldSource
      excerpt?: string
    }
    demandSourcePerson: {
      value: string
      status: FieldParseStatus
      source: FieldSource
      excerpt?: string
    }
    expectedCompletion: {
      value: string
      status: FieldParseStatus
      source: FieldSource
      excerpt?: string
    }
    flowStart: { value: string; status: FieldParseStatus; source: FieldSource; excerpt?: string }
    flowSkip: { value: string; status: FieldParseStatus; source: FieldSource; excerpt?: string }
  }
  suggestedAttachments: Array<{ name: string; note: string }>
  /** Optional lifecycle suggestions for historical-import review (demo). */
  suggestedStages: StageSuggestion[]
}

export type ParseEmailInput = {
  emailFile?: File | null
  pastedBody: string
  supportingFiles: File[]
}

export type ParseEmailResult =
  | { ok: true; draft: ParsedProjectDraft }
  | { ok: false; error: string; allowManual: true }

const DEMO_FIXTURE: ParsedProjectDraft = {
  isDemoParse: true,
  label: 'AI 解析草稿 / 演示解析结果',
  warnings: [],
  subject: '【需求】华东民营医院合作准入项目立项申请',
  fields: {
    name: {
      value: '华东民营医院合作准入',
      status: '已识别',
      source: '邮件主题',
      excerpt: '【需求】华东民营医院合作准入项目立项申请',
    },
    region: {
      value: '华东',
      status: '已识别',
      source: '邮件正文',
      excerpt: '覆盖区域：华东',
    },
    projectType: {
      value: '医院合作',
      status: '建议值',
      source: '邮件正文',
      excerpt: '合作类型偏医院准入',
    },
    demandBackground: {
      value:
        '华东区域拟推进民营医院合作准入，需在需求发起阶段明确医院清单、合作边界与材料要求，便于后续可行性评估。',
      status: '已识别',
      source: '邮件正文',
      excerpt: '拟推进民营医院合作准入…',
    },
    cooperationScope: {
      value: '目标医院清单确认、产品准入范围、商务条款边界（不含签署）',
      status: '需要确认',
      source: '邮件正文',
      excerpt: '合作范围待商务确认',
    },
    demandSourcePerson: {
      value: '王悦',
      status: '已识别',
      source: '邮件正文',
      excerpt: '需求提出：区域商务 王悦',
    },
    expectedCompletion: {
      value: '',
      status: '缺失',
      source: '未识别',
    },
    flowStart: {
      value: '需求发起',
      status: '已识别',
      source: '邮件正文',
      excerpt: '流程起始节点：需求发起',
    },
    flowSkip: {
      value: '无',
      status: '已识别',
      source: '邮件正文',
      excerpt: '跳过：无',
    },
  },
  suggestedAttachments: [{ name: '需求说明草案.xlsx', note: '来自附件名称（演示）' }],
  suggestedStages: [
    {
      stageId: 'demand',
      suggestedStatus: '已完成',
      completedAt: '2026-09-28',
      owner: 'Steven Li',
      evidence: '立项邮件 / 需求说明草案.xlsx',
      verification: '已识别',
    },
    {
      stageId: 'feasibility',
      suggestedStatus: '已完成',
      completedAt: '2026-10-15',
      owner: '法务',
      evidence: '可行性评估纪要（附件名称）',
      verification: '需要确认',
    },
    {
      stageId: 'terminal',
      suggestedStatus: '待核实',
      evidence: '',
      verification: '待核实',
    },
    {
      stageId: 'policy',
      suggestedStatus: '待核实',
      verification: '待核实',
    },
    {
      stageId: 'approval',
      suggestedStatus: '待核实',
      verification: '待核实',
    },
    {
      stageId: 'contract',
      suggestedStatus: '待核实',
      verification: '待核实',
    },
    {
      stageId: 'payment',
      suggestedStatus: '进行中',
      owner: '财务',
      evidence: '支付计划草稿（演示）',
      verification: '需要确认',
    },
  ],
}

/** Demo demand email. Start at 需求发起 and skip nothing. */
export const DEMO_EMAIL_TEMPLATE = `主题：【需求】华东民营医院合作准入项目立项申请

覆盖区域：华东
合作类型偏医院准入

华东区域拟推进民营医院合作准入，需在需求发起阶段明确医院清单、合作边界与材料要求，便于后续可行性评估。

合作范围待商务确认：目标医院清单确认、产品准入范围、商务条款边界（不含签署）。

流程起始节点：需求发起
跳过：无
`

const STAGE_BY_LENGTH = [...STAGES].sort((a, b) => b.name.length - a.name.length)

/** Match a stage label. Longer names win so 政策及指标测算 is not read as 政策. */
export function stageIdFromLabel(label: string): StageId | null {
  const text = label.trim()
  if (!text) return null
  return STAGE_BY_LENGTH.find((stage) => text.includes(stage.name) || text === stage.short)?.id ?? null
}

/** "无" and blank mean the project passes through every later stage. */
export function skipStageIdsFromLabel(label: string): StageId[] {
  const text = label.trim()
  if (!text || /^(无|不跳过|无跳过|没有|—|-)$/.test(text)) return []
  const ids: StageId[] = []
  for (const part of text.split(/[、,，;；]/)) {
    const id = stageIdFromLabel(part)
    if (id && !ids.includes(id)) ids.push(id)
  }
  return ids
}

function hasUsableInput(input: ParseEmailInput) {
  if (input.emailFile) return true
  if (input.pastedBody.trim().length >= 8) return true
  return false
}

function detectUnsupported(file?: File | null) {
  if (!file) return null
  const name = file.name.toLowerCase()
  if (name.endsWith('.msg')) {
    return 'Outlook .msg 在此原型中走演示解析路径（非真实 MSG 解析）'
  }
  if (
    !name.endsWith('.eml') &&
    !name.endsWith('.txt') &&
    !name.endsWith('.msg') &&
    file.type &&
    !file.type.startsWith('text/') &&
    file.type !== 'message/rfc822'
  ) {
    return '附件格式不支持'
  }
  return null
}

/**
 * Synchronous demo parse. Call after staged UI transition.
 */
export function parseEmailToProjectDraft(input: ParseEmailInput): ParseEmailResult {
  if (!hasUsableInput(input)) {
    return { ok: false, error: '无法读取邮件：请上传 .eml/.msg 或粘贴邮件正文', allowManual: true }
  }

  const unsupported = detectUnsupported(input.emailFile)
  if (unsupported === '附件格式不支持') {
    return { ok: false, error: unsupported, allowManual: true }
  }

  const fileName = input.emailFile?.name ?? ''
  const pasted = input.pastedBody.trim()
  const body =
    pasted || (fileName.includes('需求邮件') || fileName.endsWith('.eml') ? DEMO_EMAIL_TEMPLATE : '')
  const lower = `${input.emailFile?.name ?? ''} ${body}`.toLowerCase()

  // Explicit uncertainty path for demo.
  if (/无法识别|无项目名|empty subject/i.test(body) || /no-name/i.test(lower)) {
    const draft: ParsedProjectDraft = {
      ...DEMO_FIXTURE,
      emailFileName: input.emailFile?.name,
      warnings: ['未识别到项目名称', '部分字段需要确认'],
      fields: {
        ...DEMO_FIXTURE.fields,
        name: { value: '', status: '缺失', source: '未识别' },
        cooperationScope: {
          ...DEMO_FIXTURE.fields.cooperationScope,
          status: '需要确认',
        },
      },
    }
    return { ok: true, draft }
  }

  const draft: ParsedProjectDraft = {
    ...DEMO_FIXTURE,
    emailFileName: input.emailFile?.name,
    warnings: [
      ...(unsupported ? [unsupported] : []),
      '部分字段需要确认',
      ...(lower.includes('重复') || lower.includes('已有项目') ? ['重复项目可能存在'] : []),
    ],
    subject: body.match(/^主题[:：]\s*(.+)$/m)?.[1]?.trim() || DEMO_FIXTURE.subject,
  }

  // Light keyword overrides from pasted body (still deterministic).
  const regionMatch = body.match(/区域[:：]\s*(\S+)/)
  if (regionMatch) {
    draft.fields = {
      ...draft.fields,
      region: {
        value: regionMatch[1]!,
        status: '已识别',
        source: '邮件正文',
        excerpt: regionMatch[0],
      },
    }
  }

  const startMatch = body.match(/流程起始节点[:：]\s*([^\n]+)/)
  if (startMatch) {
    const startId = stageIdFromLabel(startMatch[1]!)
    const startName = STAGES.find((stage) => stage.id === startId)?.name ?? startMatch[1]!.trim()
    draft.fields = {
      ...draft.fields,
      flowStart: {
        value: startName,
        status: '已识别',
        source: '邮件正文',
        excerpt: startMatch[0],
      },
    }
  }

  const skipMatch = body.match(/跳过[:：]\s*([^\n]+)/)
  if (skipMatch) {
    draft.fields = {
      ...draft.fields,
      flowSkip: {
        value: skipMatch[1]!.trim(),
        status: '已识别',
        source: '邮件正文',
        excerpt: skipMatch[0],
      },
    }
  }

  return { ok: true, draft }
}

export const PARSE_STAGE_LABELS = [
  '正在读取邮件...',
  '正在识别项目信息...',
  '正在检查缺失字段...',
  '正在生成项目草稿...',
] as const
