import type { Project, ProjectStage, StageId, StageStatus } from './types'
import { STAGE_IDS } from './types'

function stages(
  current: StageId,
  map: Partial<Record<StageId, Partial<ProjectStage> & { status: StageStatus }>>,
): ProjectStage[] {
  const order = STAGE_IDS
  const currentIdx = order.indexOf(current)
  return order.map((id, idx) => {
    const override = map[id]
    if (override) {
      return { id, ...override }
    }
    if (idx < currentIdx) {
      return { id, status: '已完成' as const }
    }
    return { id, status: '未开始' as const }
  })
}

/** Shared mock portfolio dataset for all views + inspector. */
export const PROJECTS: Project[] = [
  {
    id: 'p1',
    name: '全国民营医院合作项目',
    region: '全国',
    owner: '李敏',
    status: '进行中',
    health: '需要关注',
    progress: 56,
    currentStageId: 'terminal',
    pendingWith: '区域商务',
    dwellDays: 12,
    nextStep: '完成医院反馈收集',
    deadline: '2026-11-18',
    updatedAt: '今天 09:18',
    year: 2026,
    planStart: 1,
    planEnd: 11,
    stages: stages('terminal', {
      demand: { status: '已完成', rangeStart: 1, rangeEnd: 2 },
      feasibility: { status: '已完成', rangeStart: 2, rangeEnd: 3.5 },
      terminal: {
        status: '等待反馈',
        progressLabel: '25 / 37 已反馈',
        pendingWith: '区域商务',
        dwellDays: 12,
        deadline: '2026-11-18',
        owner: '张倩',
        blocker: '部分医院邮件未回复，3 家材料缺签章页',
        notes: '华东 4 家、华南 3 家、华北 2 家待反馈',
        metrics: { feedbackDone: 25, feedbackTotal: 37, waiting: 9, incomplete: 3 },
        rangeStart: 4,
        rangeEnd: 6,
      },
    }),
    milestones: [
      { id: 'm1', title: '终端验证反馈收口', date: '2026-11-18', stageId: 'terminal', kind: 'deadline' },
    ],
    recentActivity: [
      { title: '区域商务跟进未反馈医院清单', meta: '今天 09:18 · 张倩' },
      { title: '补充 2 家医院配送关系证明', meta: '昨天 16:40 · 区域商务' },
      { title: '中央商务确认终端验证口径', meta: '11月6日 · 王笑笑' },
    ],
    workObjects: [
      { id: 'h1', label: '华东民营医院联盟总院', type: 'hospital', stageId: 'terminal' },
      { id: 'h2', label: '申城综合医院', type: 'hospital', stageId: 'terminal' },
      { id: 'h3', label: '杭城医疗集团', type: 'hospital', stageId: 'terminal' },
    ],
  },
  {
    id: 'p2',
    name: 'Y26 EP 项目',
    region: '华北',
    owner: '赵晨',
    status: '进行中',
    health: '正常',
    progress: 42,
    currentStageId: 'policy',
    pendingWith: '中央商务',
    dwellDays: 5,
    nextStep: '完成指标拆分',
    deadline: '2026-11-22',
    updatedAt: '今天 08:55',
    year: 2026,
    planStart: 2,
    planEnd: 10,
    stages: stages('policy', {
      demand: { status: '已完成', rangeStart: 2, rangeEnd: 3 },
      feasibility: { status: '已完成', rangeStart: 3, rangeEnd: 4 },
      terminal: { status: '已完成', rangeStart: 4, rangeEnd: 5 },
      policy: {
        status: '进行中',
        progressLabel: '指标拆分 60%',
        pendingWith: '中央商务',
        dwellDays: 5,
        deadline: '2026-11-22',
        owner: '赵晨',
        notes: '财务影响评估并行中',
        rangeStart: 5,
        rangeEnd: 6.5,
      },
    }),
    milestones: [
      { id: 'm2', title: '指标拆分完成', date: '2026-11-22', stageId: 'policy', kind: 'deadline' },
    ],
    recentActivity: [
      { title: '提交华北区域指标草案', meta: '今天 08:55 · 赵晨' },
      { title: '终端验证阶段已归档', meta: '11月3日 · 系统' },
    ],
    workObjects: [
      { id: 'pay-q3', label: 'Q3 Payment Cycle', type: 'payment-cycle', stageId: 'payment' },
    ],
  },
  {
    id: 'p3',
    name: '心血管准入项目',
    region: '华南',
    owner: '周宁',
    status: '进行中',
    health: '存在风险',
    progress: 68,
    currentStageId: 'approval',
    pendingWith: '法务',
    dwellDays: 8,
    nextStep: '补充审批材料',
    deadline: '2026-11-15',
    updatedAt: '昨天 19:20',
    year: 2026,
    planStart: 1,
    planEnd: 9,
    stages: stages('approval', {
      demand: { status: '已完成', rangeStart: 1, rangeEnd: 2 },
      feasibility: { status: '已完成', rangeStart: 2, rangeEnd: 3.5 },
      terminal: { status: '已完成', rangeStart: 3.5, rangeEnd: 5 },
      policy: { status: '已完成', rangeStart: 5, rangeEnd: 6 },
      approval: {
        status: '已退回',
        progressLabel: '审批退回 · 待补件',
        pendingWith: '法务',
        dwellDays: 8,
        deadline: '2026-11-15',
        owner: '法务',
        blocker: '法务要求补充合规说明与竞品对照表',
        notes: '退回原因已同步中央商务',
        rangeStart: 6,
        rangeEnd: 7.2,
      },
    }),
    milestones: [
      { id: 'm3', title: '审批补件截止', date: '2026-11-15', stageId: 'approval', kind: 'approval' },
    ],
    recentActivity: [
      { title: '法务退回审批并注明补件清单', meta: '昨天 19:20 · 法务' },
      { title: '中央商务整理补件责任人', meta: '昨天 20:05 · 王笑笑' },
    ],
  },
  {
    id: 'p4',
    name: '肿瘤合作项目',
    region: '华东',
    owner: '陈可',
    status: '进行中',
    health: '正常',
    progress: 78,
    currentStageId: 'contract',
    pendingWith: '中央商务',
    dwellDays: 4,
    nextStep: '确认最终协议版本',
    deadline: '2026-11-26',
    updatedAt: '今天 10:02',
    year: 2026,
    planStart: 0.5,
    planEnd: 10,
    stages: stages('contract', {
      demand: { status: '已完成', rangeStart: 0.5, rangeEnd: 2 },
      feasibility: { status: '已完成', rangeStart: 2, rangeEnd: 3.5 },
      terminal: { status: '已完成', rangeStart: 3.5, rangeEnd: 5 },
      policy: { status: '已完成', rangeStart: 5, rangeEnd: 6.5 },
      approval: { status: '已完成', rangeStart: 6.5, rangeEnd: 7 },
      contract: {
        status: '进行中',
        progressLabel: '协议终稿确认中',
        pendingWith: '中央商务',
        dwellDays: 4,
        deadline: '2026-11-26',
        owner: '陈可',
        notes: '对方法务预计本周反馈',
        rangeStart: 7,
        rangeEnd: 8.5,
      },
    }),
    milestones: [
      { id: 'm4', title: '协议终稿确认', date: '2026-11-26', stageId: 'contract', kind: 'contract' },
    ],
    recentActivity: [{ title: '上传协议 v7 供双方确认', meta: '今天 10:02 · 陈可' }],
  },
  {
    id: 'p5',
    name: '罕见病合作项目',
    region: '华北',
    owner: '刘洋',
    status: '进行中',
    health: '正常',
    progress: 88,
    currentStageId: 'payment',
    pendingWith: '财务',
    dwellDays: 6,
    nextStep: '确认 Q3 支付',
    deadline: '2026-11-20',
    updatedAt: '今天 09:30',
    year: 2026,
    planStart: 0,
    planEnd: 12,
    stages: stages('payment', {
      demand: { status: '已完成', rangeStart: 0, rangeEnd: 1 },
      feasibility: { status: '已完成', rangeStart: 1, rangeEnd: 2 },
      terminal: { status: '已完成', rangeStart: 2, rangeEnd: 4 },
      policy: { status: '已完成', rangeStart: 4, rangeEnd: 5.5 },
      approval: { status: '已完成', rangeStart: 5.5, rangeEnd: 6.5 },
      contract: { status: '已完成', rangeStart: 6.5, rangeEnd: 8 },
      payment: {
        status: '待审批',
        progressLabel: 'Q3 批次待确认',
        pendingWith: '财务',
        dwellDays: 6,
        deadline: '2026-11-20',
        owner: '财务',
        notes: '支付频率：季度 · 下一批次 Q4',
        metrics: { payFreq: '季度', batch: 'Q3' },
        rangeStart: 8.5,
        rangeEnd: 11.5,
      },
    }),
    milestones: [
      { id: 'm5', title: 'Q3 支付确认', date: '2026-11-20', stageId: 'payment', kind: 'payment' },
    ],
    recentActivity: [{ title: '财务收到 Q3 支付确认请求', meta: '今天 09:30 · 财务' }],
    workObjects: [
      { id: 'q1', label: 'Q1 Payment Cycle', type: 'payment-cycle', stageId: 'payment' },
      { id: 'q2', label: 'Q2 Payment Cycle', type: 'payment-cycle', stageId: 'payment' },
      { id: 'q3', label: 'Q3 Payment Cycle', type: 'payment-cycle', stageId: 'payment' },
      { id: 'q4', label: 'Q4 Payment Cycle', type: 'payment-cycle', stageId: 'payment' },
    ],
  },
  {
    id: 'p6',
    name: '基层医疗项目',
    region: '华南',
    owner: '陈浩',
    status: '进行中',
    health: '正常',
    progress: 18,
    currentStageId: 'feasibility',
    pendingWith: '法务',
    dwellDays: 3,
    nextStep: '完成法律风险评估',
    deadline: '2026-11-25',
    updatedAt: '昨天 14:12',
    year: 2026,
    planStart: 8,
    planEnd: 12,
    stages: stages('feasibility', {
      demand: { status: '已完成', rangeStart: 8, rangeEnd: 8.5 },
      feasibility: {
        status: '进行中',
        progressLabel: '法律风险评估进行中',
        pendingWith: '法务',
        dwellDays: 3,
        deadline: '2026-11-25',
        owner: '法务',
        rangeStart: 8.5,
        rangeEnd: 9.5,
      },
    }),
    milestones: [
      { id: 'm6', title: '法律风险评估完成', date: '2026-11-25', stageId: 'feasibility', kind: 'deadline' },
    ],
    recentActivity: [{ title: '发起法律风险评估任务', meta: '昨天 14:12 · 陈浩' }],
  },
  {
    id: 'p7',
    name: '呼吸领域合作项目',
    region: '华东',
    owner: '张倩',
    status: '进行中',
    health: '需要关注',
    progress: 51,
    currentStageId: 'terminal',
    pendingWith: '区域商务',
    dwellDays: 10,
    nextStep: '跟进未反馈医院',
    deadline: '2026-11-17',
    updatedAt: '今天 08:20',
    year: 2026,
    planStart: 2,
    planEnd: 11,
    stages: stages('terminal', {
      demand: { status: '已完成', rangeStart: 2, rangeEnd: 3 },
      feasibility: { status: '已完成', rangeStart: 3, rangeEnd: 4.5 },
      terminal: {
        status: '等待反馈',
        progressLabel: '18 / 24 已反馈',
        pendingWith: '区域商务',
        dwellDays: 10,
        deadline: '2026-11-17',
        owner: '张倩',
        metrics: { feedbackDone: 18, feedbackTotal: 24, waiting: 5, incomplete: 1 },
        rangeStart: 4.5,
        rangeEnd: 6.2,
      },
    }),
    milestones: [
      { id: 'm7', title: '医院反馈收口', date: '2026-11-17', stageId: 'terminal', kind: 'deadline' },
    ],
    recentActivity: [{ title: '催办苏南 3 家医院反馈', meta: '今天 08:20 · 张倩' }],
  },
  {
    id: 'p8',
    name: '女性健康项目',
    region: '华北',
    owner: '赵晨',
    status: '进行中',
    health: '正常',
    progress: 45,
    currentStageId: 'policy',
    pendingWith: '中央商务',
    dwellDays: 5,
    nextStep: '确认财务影响',
    deadline: '2026-11-28',
    updatedAt: '昨天 16:00',
    year: 2026,
    planStart: 3,
    planEnd: 11,
    stages: stages('policy', {
      demand: { status: '已完成', rangeStart: 3, rangeEnd: 4 },
      feasibility: { status: '已完成', rangeStart: 4, rangeEnd: 5 },
      terminal: { status: '已完成', rangeStart: 5, rangeEnd: 5.5 },
      policy: {
        status: '进行中',
        progressLabel: '财务影响测算中',
        pendingWith: '中央商务',
        dwellDays: 5,
        deadline: '2026-11-28',
        owner: '赵晨',
        rangeStart: 5.5,
        rangeEnd: 7,
      },
    }),
    milestones: [
      { id: 'm8', title: '财务影响确认', date: '2026-11-28', stageId: 'policy', kind: 'deadline' },
    ],
    recentActivity: [{ title: '提交财务影响测算请求', meta: '昨天 16:00 · 赵晨' }],
  },
  {
    id: 'p9',
    name: '眼科合作项目',
    region: '华南',
    owner: '王笑笑',
    status: '进行中',
    health: '正常',
    progress: 8,
    currentStageId: 'demand',
    pendingWith: '中央商务',
    dwellDays: 2,
    nextStep: '补充项目需求',
    deadline: '2026-12-02',
    updatedAt: '今天 07:50',
    year: 2026,
    planStart: 9,
    planEnd: 12,
    stages: stages('demand', {
      demand: {
        status: '进行中',
        progressLabel: '需求草案撰写中',
        pendingWith: '中央商务',
        dwellDays: 2,
        deadline: '2026-12-02',
        owner: '王笑笑',
        rangeStart: 9,
        rangeEnd: 9.8,
      },
    }),
    milestones: [
      { id: 'm9', title: '项目需求完成', date: '2026-12-02', stageId: 'demand', kind: 'deadline' },
    ],
    recentActivity: [{ title: '创建项目并填写基础信息', meta: '今天 07:50 · 王笑笑' }],
  },
  {
    id: 'p10',
    name: '数字化合作项目',
    region: '华东',
    owner: '陈可',
    status: '进行中',
    health: '正常',
    progress: 20,
    currentStageId: 'feasibility',
    pendingWith: '法务',
    dwellDays: 4,
    nextStep: '确认合规边界',
    deadline: '2026-12-05',
    updatedAt: '昨天 11:40',
    year: 2026,
    planStart: 8.5,
    planEnd: 12,
    stages: stages('feasibility', {
      demand: { status: '已完成', rangeStart: 8.5, rangeEnd: 8.8 },
      feasibility: {
        status: '进行中',
        progressLabel: '合规边界确认中',
        pendingWith: '法务',
        dwellDays: 4,
        deadline: '2026-12-05',
        owner: '法务',
        rangeStart: 8.8,
        rangeEnd: 10,
      },
    }),
    milestones: [
      { id: 'm10', title: '合规边界确认', date: '2026-12-05', stageId: 'feasibility', kind: 'deadline' },
    ],
    recentActivity: [{ title: '法务启动合规边界评审', meta: '昨天 11:40 · 法务' }],
  },
]

export function getProject(id: string) {
  return PROJECTS.find((p) => p.id === id)
}

export function getProjectStage(project: Project, stageId: StageId) {
  return project.stages.find((s) => s.id === stageId)
}

export function filterProjects(
  projects: Project[],
  opts: { query: string; region: string; health: string },
) {
  const q = opts.query.trim().toLowerCase()
  return projects.filter((p) => {
    if (opts.region !== '全部' && p.region !== opts.region) return false
    if (opts.health !== '全部' && p.health !== opts.health) return false
    if (!q) return true
    const blob = [p.name, p.region, p.owner, p.pendingWith, p.nextStep].join(' ').toLowerCase()
    return blob.includes(q)
  })
}

export function portfolioHealthSummary(projects: Project[]) {
  return {
    active: projects.filter((p) => p.status === '进行中').length,
    normal: projects.filter((p) => p.health === '正常').length,
    watch: projects.filter((p) => p.health === '需要关注').length,
    risk: projects.filter((p) => p.health === '存在风险' || p.health === '已逾期' || p.health === '已阻塞').length,
  }
}

/** Minimal hospital rows for stage workspace prototype. */
export const HOSPITAL_ROWS = [
  ['华东民营医院联盟总院', '华东', '已发送', '已回复', '完整', '已验证', '2027-03-01', '张倩', '今天 08:50'],
  ['申城综合医院', '华东', '已发送', '已回复', '完整', '已验证', '2027-02-12', '张倩', '昨天 17:20'],
  ['杭城医疗集团', '华东', '已发送', '待回复', '-', '未开始', '-', '张倩', '11月7日'],
  ['甬江专科医院', '华东', '已发送', '已回复', '不完整', '待补件', '-', '张倩', '今天 09:05'],
  ['穗城中心医院', '华南', '已发送', '待回复', '-', '未开始', '-', '陈浩', '11月6日'],
  ['深湾医疗中心', '华南', '已发送', '已回复', '完整', '验证中', '-', '陈浩', '昨天 11:30'],
  ['珠西合作医院', '华南', '已发送', '已回复', '不完整', '待补件', '-', '陈浩', '11月8日'],
  ['燕京专科医院', '华北', '已发送', '待回复', '-', '未开始', '-', '刘洋', '11月5日'],
  ['津门综合医院', '华北', '已发送', '已回复', '完整', '已验证', '2027-01-20', '刘洋', '11月4日'],
  ['冀中医疗联盟', '华北', '二次催办', '待回复', '-', '未开始', '-', '刘洋', '今天 09:12'],
  ['蓉城专科医院', '西南', '已发送', '已回复', '完整', '已验证', '2026-12-30', '周宁', '11月3日'],
  ['渝州合作医院', '西南', '已发送', '已回复', '不完整', '待补件', '-', '周宁', '昨天 15:08'],
] as const
