import { useSyncExternalStore } from 'react'
import { PROJECTS } from '@/data/projects'
import { getStage } from '@/data/stages'
import {
  STAGE_IDS,
  type Project,
  type ProjectStage,
  type StageId,
  type StageStatus,
} from '@/data/types'
import { pushConcept05Notification } from '@/concepts/concept05/notifications/notificationStore'
import { resolveDemoContactByEmail } from '@/concepts/concept05/contacts/demoContacts'
import type { DemandPilotActivity, DemandPilotDocument } from '../workspace/demandPilot/demandPilotData'
import { CONCEPT05_ROLES, FEASIBILITY_HANDOFF_OWNER } from './roles'
import { getConcept05Role } from './roleStore'
import {
  addDynamicWorkItem,
  bindConcept05WorkItemSource,
  clearAllDynamicWorkItems,
  notifyConcept05WorkItemsChanged,
  removeDynamicWorkItemsForProjectStage,
} from './workItems'

export type DemandProjectMeta = {
  projectType: string
  demandBackground: string
  cooperationScope: string
  expectedCompletion?: string
  /** Person / BU providing the demand (may differ from initiator). */
  demandSourcePerson?: string
  authorized: boolean
  submittedAt?: string
  submittedBy?: string
  /** Who was asked to confirm the demand (submit popover assignee). */
  confirmWith?: string
  completedAt?: string
  completedBy?: string
  /** Feasibility assessment workspace (prototype). */
  feasibility?: {
    conclusion?: '通过' | '不通过' | ''
    notes?: string
    /** 意见与备注列表（追加，不覆盖）. */
    noteEntries?: Array<{ id: string; author: string; text: string; at: string }>
    legalDocIds?: string[]
    contents?: {
      compliance?: string
      business?: string
      cost?: string
      terminal?: string
    }
  }
  /** Policy-stage uploads: 表格上传 / 邮件上传 (legacy policy|indicator kept for old drafts). */
  policyDocs?: Partial<Record<'policy' | 'indicator' | 'table' | 'email', PolicyDocFile[]>>
  /** File names last written to 阶段动态 by 确认, per group. */
  policyDocsConfirmed?: Partial<Record<'policy' | 'indicator' | 'table' | 'email', string[]>>
  /** 政策及指标审批 · 负责人附件，key 为 owner1 / owner2 … */
  approvalOwnerDocs?: Partial<Record<string, PolicyDocFile[]>>
  /** 政策及指标审批 · 负责人意见与备注. */
  approvalOwnerNotes?: Partial<Record<string, string>>
  /** 政策及指标审批 · 负责人顺序（可增删）. */
  approvalApproverKeys?: string[]
  /** 政策及指标审批 · 负责人显示名称（可自定义，默认「负责人 N」）. */
  approvalOwnerLabels?: Partial<Record<string, string>>
  /** 政策及指标审批 · 负责人审批人（邮箱匹配人名）. */
  approvalOwnerAssignees?: Partial<Record<string, { email: string; name: string }>>
  /** 政策及指标审批 · 进入下一步时未填写意见的负责人. */
  approvalMissingOwners?: string[]
  /** 政策及指标审批 · 负责人未填写意见的原因. */
  approvalMissingOwnerReason?: string
  /** 政策及指标测算 · 意见与备注. */
  policyNotes?: string
  /** 需求发起 · 终端验证表附件 document ids. */
  terminalVerificationDocIds?: string[]
  /** 通过 is selected on the approval stage. 提交审批 stays disabled until this is set. */
  approvalPassed?: boolean
  /** Last approval conclusion kept after 提交审批 so the stage can be reviewed later. */
  approvalConclusion?: '通过' | '退回'
  /** 终端验证 · 最终确认 choices, keyed by terminal name. */
  terminalDecisions?: Record<string, { status: '通过' | '不通过'; reason?: string }>
  /** 终端验证 · 区域商务反馈的商务结果，keyed by terminal name. */
  terminalBizFeedback?: Record<string, '通过' | '不通过'>
  /** 终端验证 · 区域商务已提交商务结果后锁定，不可再改. */
  terminalBizFeedbackLocked?: boolean
  /** 配送关系 · 区域商务已提交配送结果后锁定，不可再改. */
  distributionFeedbackLocked?: boolean
  /** 终端验证 · 商务反馈截止日（YYYY-MM-DD），keyed by terminal name. */
  terminalFeedbackDeadlines?: Record<string, string>
  /** 终端验证 · 反馈信息评论，keyed by terminal name. */
  terminalFeedbackComments?: Record<
    string,
    Array<{ id: string; author: string; text: string; at: string }>
  >
  /** 协议签署 · 每行协议阶段，keyed by row id. */
  agreementStages?: Record<
    string,
    '已存档' | '已寄出' | '已登记' | '已盖章' | '已签署' | '未签署' | '已返回'
  >
  /** 协议签署 · 王悦已提交后锁定其协议阶段，不影响蘑菇/超级管理员提交. */
  wangYueAgreementLocked?: boolean
  /** 协议签署 · 蘑菇已提交（与王悦/超级管理员互不覆盖）. */
  moguAgreementLocked?: boolean
  /** 协议签署 · 超级管理员已提交（与王悦/蘑菇互不覆盖）. */
  adminAgreementLocked?: boolean
  /** 协议签署 · 提醒反馈次数，keyed by row id. */
  agreementReminds?: Record<string, number>
  /** 协议签署 · 反馈信息评论，keyed by row id. */
  agreementFeedbackComments?: Record<
    string,
    Array<{ id: string; author: string; text: string; at: string }>
  >
  /** 返利计算与支付 · 意见与备注. */
  paymentNotes?: string
  /** 政策及指标测算 · 意见与备注记录（追加，不覆盖）. */
  policyNoteEntries?: Array<{ id: string; author: string; text: string; at: string }>
  /** 政策及指标审批 · 各负责人意见与备注记录（追加，不覆盖）. */
  approvalOwnerNoteEntries?: Partial<
    Record<string, Array<{ id: string; author: string; text: string; at: string }>>
  >
  /** 返利计算与支付 · 意见与备注记录（追加，不覆盖）. */
  paymentNoteEntries?: Array<{ id: string; author: string; text: string; at: string }>
  /** 返利计算与支付 · 阶段摘要状态（未进行 / 进行中 / 已完成）. */
  paymentSummaryStatus?: '未进行' | '进行中' | '已完成'
  /** 返利计算与支付 · 阶段文件 ids (from documents). */
  paymentDocIds?: string[]
  /** 返利计算与支付 · 支付频率（须先选择）. */
  paymentFrequency?: '年度' | '季度'
  /** 返利计算与支付 · 按季度时各季度情况，key 为 Q1–Q4. */
  paymentQuarters?: Partial<
    Record<
      'Q1' | 'Q2' | 'Q3' | 'Q4',
      {
        status: '未开始' | '待计算' | '计算中' | '待支付' | '已支付'
        baseline?: string
        actual?: string
        amount?: string
        note?: string
      }
    >
  >
  /** Chosen on 流程配置 / 需求发起: 政策审批 or 指标审批. */
  approvalType?: '政策审批' | '指标审批'
  /** 终端验证流程配置：是否包含指标测算（是则审批页拆成政策+指标两段）. */
  includeIndicatorCalc?: boolean
  /** Dual approval conclusions when includeIndicatorCalc is true. */
  policyApprovalConclusion?: '通过' | '退回'
  indicatorApprovalConclusion?: '通过' | '退回'
  /** 终端验证 · 商务拒绝原因，keyed by terminal name. */
  terminalBizRejectReasons?: Record<string, string>
  /** 终端筛选及验证 · 超级管理员已发布任务后，商务才可见反馈表. */
  terminalTaskPublished?: boolean
  /** 终端筛选及验证 · 协议签署撤回后才允许「重新发布」. */
  terminalTaskRepublishAllowed?: boolean
  /** 终端验证 · 最终定版后锁定通过/拒绝. */
  terminalFinalized?: boolean
  /** 终端验证 · 易联/BU 结果存档（多次上传保留历史）. */
  terminalArchiveDocs?: Partial<Record<'yilian' | 'bu', TerminalArchiveFile[]>>
  /** 终端筛选及验证 · 发布任务配置. */
  terminalTaskConfig?: {
    emailAt: string
    terminalDeadline: string
    distributionDeadline: string
    note?: string
  }
  /** 协议签署 · 发布任务配置. */
  agreementTaskConfig?: {
    feedbackDeadline: string
    note?: string
  }
  /** 协议签署 · 超级管理员已发布任务. */
  agreementTaskPublished?: boolean
  /** 终端筛选及验证 · 配送关系确认，keyed by dealer（汇总兼容）. */
  distributionFeedback?: Record<string, '通过' | '不通过'>
  /** 配送关系矩阵：key = `${dealer}|||${terminal}`，含确认/拒绝与原因. */
  distributionMatrix?: Record<string, { status: '通过' | '不通过'; reason?: string }>
  /** 项目结束：every stage is view-only. */
  ended?: boolean
  /** Confirmed or rejected terminal verification and distribution rows. */
  terminalCheck?: {
    terminals: string[]
    distributions: string[]
    rejectedTerminals?: string[]
    rejectedDistributions?: string[]
    /** Tasks sent to a named 商务, one open item per dealer. */
    tasks?: Array<{ dealer: string; assignee: string; status: '待反馈' | '已反馈'; feedback?: string }>
    /** 沟通邮件 attachments under 配送关系. */
    mails?: Array<{ id: string; name: string; url: string }>
    /** BU double-confirm after central commerce judgment. */
    buConfirmed?: boolean
    buName?: string
  }
  /** Archived email metadata from AI-assisted creation (prototype). */
  sourceEmail?: {
    fileName?: string
    subject?: string
    parseMode: 'demo'
  }
  /** Historical import audit (prototype) — separate from business event dates. */
  historicalImport?: {
    importedAt: string
    importedBy: string
    sourceFiles: string[]
    confirmedCurrentStage: StageId
    confirmedStageStatuses: Array<{
      stageId: StageId
      status: StageStatus
      completedAt?: string
      owner?: string
      evidence?: string
      verification: string
    }>
    evidenceReferences: string[]
  }
}

export type HistoricalStageConfirm = {
  stageId: StageId
  status: StageStatus
  completedAt?: string
  owner?: string
  evidence?: string
  verification: string
}

export type LiveDemandDocument = DemandPilotDocument & {
  sizeLabel: string
  objectUrl?: string
}

type ProjectBucket = {
  project: Project
  meta: DemandProjectMeta
  documents: LiveDemandDocument[]
  activities: DemandPilotActivity[]
  createdInSession: boolean
  seq: number
}

const buckets = new Map<string, ProjectBucket>()
const projectOverrides = new Map<string, Project>()
const listeners = new Set<() => void>()
let listCache: Project[] | null = null
let listDirty = true
const LIVE_PROJECTS_KEY = 'c05-live-projects-v3'
/** Stage approval results kept even when the live-project snapshot is empty. */
const STAGE_RESULTS_KEY = 'c05-stage-results-v3'
/** One-shot wipe marker — bumps when demo data must be hard-reset for all browsers. */
const DATA_WIPE_KEY = 'c05-data-wipe-v20261208'
let hydratingLiveProjects = false
const bucketViewCache = new Map<
  string,
  {
    meta: DemandProjectMeta | undefined
    documents: LiveDemandDocument[]
    activities: DemandPilotActivity[]
    createdInSession: boolean
  }
>()

type PersistedStageResults = {
  terminalDecisions?: DemandProjectMeta['terminalDecisions']
  approvalPassed?: boolean
  approvalConclusion?: DemandProjectMeta['approvalConclusion']
}

function readAllStageResults(): Record<string, PersistedStageResults> {
  if (typeof localStorage === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STAGE_RESULTS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, PersistedStageResults>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function persistStageResults(projectId: string, meta: DemandProjectMeta) {
  if (typeof localStorage === 'undefined') return
  const all = readAllStageResults()
  all[projectId] = {
    terminalDecisions: meta.terminalDecisions,
    approvalPassed: meta.approvalPassed,
    approvalConclusion: meta.approvalConclusion,
  }
  try {
    localStorage.setItem(STAGE_RESULTS_KEY, JSON.stringify(all))
  } catch {
    // Private mode or a full disk should not block the in-memory flow.
  }
}

function applyPersistedStageResults(projectId: string, meta: DemandProjectMeta): DemandProjectMeta {
  const saved = readAllStageResults()[projectId]
  if (!saved) return meta
  return {
    ...meta,
    terminalDecisions: saved.terminalDecisions ?? meta.terminalDecisions,
    approvalPassed: saved.approvalPassed ?? meta.approvalPassed,
    approvalConclusion: saved.approvalConclusion ?? meta.approvalConclusion,
  }
}

function emit() {
  listDirty = true
  bucketViewCache.clear()
  persistLiveProjects()
  listeners.forEach((l) => l())
  notifyConcept05WorkItemsChanged()
}

function toPersistable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => toPersistable(item))
  if (!value || typeof value !== 'object') return value
  const out: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if ((key === 'objectUrl' || key === 'url') && typeof child === 'string' && child.startsWith('blob:')) continue
    out[key] = toPersistable(child)
  }
  return out
}

function persistLiveProjects() {
  if (hydratingLiveProjects || typeof localStorage === 'undefined') return
  const payload = [...buckets.values()].filter((bucket) => bucket.createdInSession)
  try {
    localStorage.setItem(LIVE_PROJECTS_KEY, JSON.stringify(toPersistable(payload)))
  } catch {
    // Private mode or a full disk should not block the in-memory flow.
  }
}

const AGREEMENT_SUBMIT_SPLIT_KEY = 'c05-agreement-submit-split-v1'

/** 王悦旧版「提交」会推进整节点；拆分后改回进行中，并只记王悦已提交. */
function migrateSharedAgreementSubmitToPerRole() {
  if (typeof localStorage === 'undefined') return
  try {
    if (localStorage.getItem(AGREEMENT_SUBMIT_SPLIT_KEY)) return
  } catch {
    return
  }
  let changed = false
  for (const bucket of buckets.values()) {
    if (!bucket.createdInSession) continue
    const contract = bucket.project.stages.find((s) => s.id === 'contract')
    if (!contract || contract.status !== '已完成' || contract.progressLabel !== '已提交') continue
    // Only rewrite when the stage is still the current focus (payment skipped / not advanced away).
    if (bucket.project.currentStageId !== 'contract') continue
    if (bucket.meta.wangYueAgreementLocked) continue
    bucket.meta = { ...bucket.meta, wangYueAgreementLocked: true }
    bucket.project = {
      ...bucket.project,
      status: bucket.project.status === '已完成' ? '进行中' : bucket.project.status,
      stages: bucket.project.stages.map((stage) =>
        stage.id === 'contract'
          ? {
              ...stage,
              status: '进行中' as const,
              progressLabel: undefined,
              pendingWith: stage.pendingWith ?? '中央商务',
            }
          : stage,
      ),
    }
    changed = true
  }
  try {
    localStorage.setItem(AGREEMENT_SUBMIT_SPLIT_KEY, '1')
  } catch {
    // ignore
  }
  if (changed) persistLiveProjects()
}

/** Drop legacy concept-05 localStorage once so every browser starts empty. */
function wipeLegacyConcept05Storage() {
  if (typeof localStorage === 'undefined') return
  try {
    if (localStorage.getItem(DATA_WIPE_KEY)) return
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i)
      if (key && key.startsWith('c05-')) localStorage.removeItem(key)
    }
    localStorage.setItem(DATA_WIPE_KEY, '1')
  } catch {
    // ignore quota / private-mode failures
  }
}

function hydrateLiveProjects() {
  if (typeof localStorage === 'undefined') return
  wipeLegacyConcept05Storage()
  const raw = localStorage.getItem(LIVE_PROJECTS_KEY)
  if (!raw) return
  hydratingLiveProjects = true
  try {
    const parsed = JSON.parse(raw) as ProjectBucket[]
    if (!Array.isArray(parsed)) return
    for (const bucket of parsed) {
      if (!bucket?.project?.id || bucket.createdInSession !== true) continue
      const projectId = bucket.project.id
      const meta = applyPersistedStageResults(projectId, {
        projectType: '',
        demandBackground: '',
        cooperationScope: '',
        authorized: false,
        ...bucket.meta,
      })
      buckets.set(projectId, {
        project: bucket.project,
        meta,
        documents: bucket.documents ?? [],
        activities: bucket.activities ?? [],
        createdInSession: true,
        seq: bucket.seq ?? 0,
      })
      persistStageResults(projectId, meta)
    }
  } catch {
    // Ignore a corrupt snapshot and keep the empty in-memory list.
  } finally {
    hydratingLiveProjects = false
  }
  migrateSharedAgreementSubmitToPerRole()
}

hydrateLiveProjects()

/** Wipe session-created projects and stage results (demo reset). */
export function clearAllConcept05SessionProjects() {
  buckets.clear()
  projectOverrides.clear()
  listCache = null
  listDirty = true
  bucketViewCache.clear()
  clearAllDynamicWorkItems()
  if (typeof localStorage !== 'undefined') {
    try {
      for (let i = localStorage.length - 1; i >= 0; i -= 1) {
        const key = localStorage.key(i)
        if (key && key.startsWith('c05-') && key !== DATA_WIPE_KEY) {
          localStorage.removeItem(key)
        }
      }
      localStorage.setItem(DATA_WIPE_KEY, '1')
    } catch {
      // ignore
    }
  }
  emit()
}

if (typeof window !== 'undefined') {
  ;(window as Window & { __clearConcept05Projects?: () => void }).__clearConcept05Projects =
    clearAllConcept05SessionProjects
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function nowLabel() {
  const d = new Date()
  const m = d.getMonth() + 1
  const day = d.getDate()
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${m} 月 ${day} 日 ${hh}:${mm}`
}

function isoNow() {
  return new Date().toISOString()
}

/** Fresh project path: enter at the start node, and mark earlier or chosen nodes as skipped. */
function stagesForFlow(start: StageId, skipStageIds: StageId[], ownerName: string): ProjectStage[] {
  const startIndex = Math.max(0, STAGE_IDS.indexOf(start))
  const skip = new Set(
    skipStageIds.filter((id) => id !== start && STAGE_IDS.indexOf(id) > startIndex),
  )
  return STAGE_IDS.map((id, index) => {
    if (index < startIndex || skip.has(id)) {
      return {
        id,
        status: '已完成' as const,
        progressLabel: '已跳过',
        skipped: true,
      }
    }
    if (index === startIndex) {
      return {
        id,
        status: '进行中' as const,
        pendingWith: ownerName,
        owner: ownerName,
        dwellDays: 0,
      }
    }
    return { id, status: '未开始' as const }
  })
}

function nextActivity(
  projectId: string,
  kind: DemandPilotActivity['kind'],
  action: string,
  extra?: Partial<DemandPilotActivity>,
): DemandPilotActivity {
  const role = getConcept05Role()
  const bucket = buckets.get(projectId)
  const seq = (bucket?.seq ?? 0) + 1
  if (bucket) bucket.seq = seq
  const latest = bucket?.activities.reduce((max, item) => Math.max(max, item.sortKey), 0) ?? 0
  return {
    id: `${projectId}-live-${kind}-${seq}`,
    projectId,
    kind,
    timestamp: nowLabel(),
    sortKey: Math.max(Date.now(), latest + 1),
    actor: role.actorName,
    action,
    ...extra,
  }
}

const INFO_UPDATE_COALESCE_MS = 60_000

function pushActivity(projectId: string, activity: DemandPilotActivity) {
  const bucket = buckets.get(projectId)
  if (!bucket) return
  if (bucket.activities.some((a) => a.id === activity.id)) return
  const windowMs =
    activity.kind === 'demand_information_updated' ? INFO_UPDATE_COALESCE_MS : 800
  const dupIdx = bucket.activities.findIndex(
    (a) =>
      a.kind === activity.kind &&
      a.actor === activity.actor &&
      a.related === activity.related &&
      a.action === activity.action &&
      Math.abs(a.sortKey - activity.sortKey) < windowMs,
  )
  if (dupIdx >= 0) {
    // One summary event per save window — refresh timestamp, do not stack clones.
    const prev = bucket.activities[dupIdx]!
    const refreshed = { ...prev, timestamp: activity.timestamp, sortKey: activity.sortKey }
    bucket.activities = [
      refreshed,
      ...bucket.activities.filter((_, i) => i !== dupIdx),
    ]
    return
  }
  bucket.activities = [activity, ...bucket.activities]
}

function ensureBucket(projectId: string): ProjectBucket | null {
  const existing = buckets.get(projectId)
  if (existing) {
    if (!existing.meta.terminalDecisions && existing.meta.approvalConclusion == null && !existing.meta.approvalPassed) {
      existing.meta = applyPersistedStageResults(projectId, existing.meta)
    }
    return existing
  }
  const project = getConcept05Project(projectId)
  if (!project) return null
  const bucket: ProjectBucket = {
    project,
    meta: applyPersistedStageResults(projectId, {
      projectType: '',
      demandBackground: '',
      cooperationScope: '',
      authorized: false,
    }),
    documents: [],
    activities: [],
    createdInSession: false,
    seq: 0,
  }
  buckets.set(projectId, bucket)
  return bucket
}

/** Writes are refused after 项目结束. */
function writableBucket(projectId: string): ProjectBucket | null {
  const bucket = ensureBucket(projectId)
  if (!bucket || bucket.meta.ended) return null
  return bucket
}

export function isProjectEnded(projectId: string): boolean {
  return Boolean(buckets.get(projectId)?.meta.ended)
}

export function getDemandMeta(projectId: string): DemandProjectMeta | undefined {
  return buckets.get(projectId)?.meta
}

export function isSessionCreatedProject(projectId: string): boolean {
  return buckets.get(projectId)?.createdInSession === true
}

export function getLiveDemandDocuments(projectId: string): LiveDemandDocument[] {
  return buckets.get(projectId)?.documents ?? []
}

export function getLiveDemandActivities(projectId: string): DemandPilotActivity[] {
  return buckets.get(projectId)?.activities ?? []
}

export function listConcept05Projects(): Project[] {
  if (!listDirty && listCache) return listCache
  const created = [...buckets.values()]
    .filter((b) => b.createdInSession)
    .map((b) => b.project)
  const base = PROJECTS.map((p) => projectOverrides.get(p.id) ?? p)
  const createdIds = new Set(created.map((p) => p.id))
  listCache = [...created, ...base.filter((p) => !createdIds.has(p.id))]
  listDirty = false
  return listCache
}

export function getConcept05Project(id: string): Project | undefined {
  const bucket = buckets.get(id)
  if (bucket) return bucket.project
  return projectOverrides.get(id) ?? PROJECTS.find((p) => p.id === id)
}

export type CreateProjectInput = {
  name: string
  region: string
  projectType: string
  demandBackground: string
  cooperationScope: string
  expectedCompletion?: string
  demandSourcePerson?: string
  asDraft: boolean
  files: File[]
  sourceEmail?: {
    fileName?: string
    subject?: string
    parseMode: 'demo'
  }
  onboardingMode?: 'new' | 'historical'
  currentStageId?: StageId
  historicalStages?: HistoricalStageConfirm[]
  /** First node the project actually enters. Stages before it are skipped. */
  startStageId?: StageId
  /** Later nodes the project does not pass through. */
  skipStageIds?: StageId[]
  /** 发起时选择：是否包含指标测算. */
  includeIndicatorCalc?: boolean
}

/** Demand-owner portfolio: session-created projects only (zero-project demo). */
export function listDemandOwnerPortfolioProjects(): Project[] {
  return [...buckets.values()].filter((b) => b.createdInSession).map((b) => b.project)
}

export function findDuplicateConcept05Projects(name: string): Project[] {
  const key = name.trim().toLowerCase()
  if (!key) return []
  return listConcept05Projects().filter((p) => p.name.trim().toLowerCase() === key)
}

function stagesFromHistorical(
  current: StageId,
  rows: HistoricalStageConfirm[],
  ownerName: string,
): ProjectStage[] {
  const byId = new Map(rows.map((r) => [r.stageId, r]))
  return STAGE_IDS.map((id) => {
    const row = byId.get(id)
    if (id === current) {
      const owner = row?.owner || ownerName
      return {
        id,
        status: (row?.status === '已完成' ? '进行中' : row?.status || '进行中') as StageStatus,
        pendingWith: owner,
        owner,
        dwellDays: 0,
        notes: row?.evidence || undefined,
      }
    }
    if (row) {
      return {
        id,
        status: row.status,
        owner: row.owner,
        notes: row.evidence || undefined,
      }
    }
    return { id, status: '未开始' as const }
  })
}

export function createConcept05Project(input: CreateProjectInput): Project {
  const role = getConcept05Role()
  const id = `c05-${Date.now()}`
  const isHistorical = input.onboardingMode === 'historical'
  const startStageId = input.startStageId ?? 'demand'
  const currentStageId = isHistorical ? (input.currentStageId ?? 'demand') : startStageId
  const status = input.asDraft ? ('草稿' as const) : ('进行中' as const)
  const stages =
    isHistorical && input.historicalStages?.length
      ? stagesFromHistorical(currentStageId, input.historicalStages, role.actorName)
      : stagesForFlow(startStageId, input.skipStageIds ?? [], role.actorName)
  const openingName = getStage(currentStageId).name

  const progress = progressFromStages(stages)

  const expectedIso = input.expectedCompletion?.trim() ?? ''
  const deadline =
    /^\d{4}-\d{2}-\d{2}$/.test(expectedIso) ? expectedIso : ''

  const project: Project = {
    id,
    name: input.name.trim(),
    region: input.region,
    owner: role.actorName,
    status,
    health: '正常',
    progress,
    currentStageId,
    pendingWith: role.actorName,
    dwellDays: 0,
    nextStep: isHistorical
      ? '按确认阶段继续推进'
      : currentStageId === 'demand'
        ? '完善需求发起材料'
        : `从${openingName}继续`,
    deadline,
    updatedAt: nowLabel(),
    year: new Date().getFullYear(),
    planStart: new Date().getMonth(),
    planEnd: Math.min(11, new Date().getMonth() + 4),
    stages,
    milestones: [],
    recentActivity: [
      {
        title: isHistorical ? '历史项目补录' : '项目已创建',
        meta: `${nowLabel()} · ${role.actorName}`,
      },
    ],
  }

  const sourceFiles = [
    ...(input.sourceEmail?.fileName ? [input.sourceEmail.fileName] : []),
    ...input.files.map((f) => f.name),
  ]

  const includeIndicatorCalc = Boolean(input.includeIndicatorCalc)
  const bucket: ProjectBucket = {
    project,
    meta: {
      projectType: input.projectType.trim(),
      demandBackground: input.demandBackground.trim(),
      cooperationScope: input.cooperationScope.trim(),
      expectedCompletion: input.expectedCompletion?.trim() || undefined,
      demandSourcePerson:
        input.demandSourcePerson?.trim() ||
        (input.sourceEmail ? '王悦' : undefined),
      includeIndicatorCalc,
      approvalType: includeIndicatorCalc ? '指标审批' : '政策审批',
      authorized: false,
      sourceEmail: input.sourceEmail,
      historicalImport: isHistorical
        ? {
            importedAt: isoNow(),
            importedBy: `${role.title} · ${role.actorName}`,
            sourceFiles,
            confirmedCurrentStage: currentStageId,
            confirmedStageStatuses: (input.historicalStages ?? []).map((r) => ({ ...r })),
            evidenceReferences: (input.historicalStages ?? [])
              .map((r) => r.evidence)
              .filter((e): e is string => !!e?.trim()),
          }
        : undefined,
    },
    documents: [],
    activities: [],
    createdInSession: true,
    seq: 0,
  }
  buckets.set(id, bucket)

  if (isHistorical) {
    pushActivity(
      id,
      nextActivity(id, 'historical_import', '历史补录', {
        related: currentStageId,
        result: 'imported',
      }),
    )
  } else {
    pushActivity(
      id,
      nextActivity(id, 'project_created', '创建了项目', {
        related: project.name,
        result: status,
      }),
    )
  }

  if (input.sourceEmail) {
    const emailLabel =
      input.sourceEmail.fileName || input.sourceEmail.subject || '来源邮件.eml'
    const emailName = emailLabel.includes('.') ? emailLabel : `${emailLabel}.eml`
    const attachments: DemandPilotActivity['attachments'] = []

    bucket.seq += 1
    const emailDoc: LiveDemandDocument = {
      id: `${id}-src-email-${bucket.seq}`,
      name: emailName,
      fileType: emailName.includes('.') ? emailName.split('.').pop()!.toUpperCase() : 'EML',
      version: 'v1',
      uploadedBy: role.actorName,
      uploadedAt: nowLabel(),
      hasDemoContent: true,
      demoBody: `【演示】来源邮件归档\n主题：${input.sourceEmail.subject ?? '—'}\n文件：${emailName}\n`,
      sizeLabel: 'demo',
    }
    bucket.documents = [emailDoc, ...bucket.documents]
    attachments.push({
      id: emailDoc.id,
      name: emailDoc.name,
      sizeLabel: emailDoc.sizeLabel,
      hasDemoContent: true,
      demoBody: emailDoc.demoBody,
    })

    for (const file of input.files) {
      const doc = addDemandDocument(id, file, { skipActivity: true })
      if (doc) {
        attachments.push({
          id: doc.id,
          name: doc.name,
          sizeLabel: doc.sizeLabel,
          objectUrl: doc.objectUrl,
          hasDemoContent: true,
        })
      }
    }

    const attachCount = Math.max(0, attachments.length - 1)
    pushActivity(
      id,
      nextActivity(id, 'source_email_archived', '归档了来源邮件', {
        related: emailName,
        result: attachCount > 0 ? `${attachCount} 个附件` : '已归档',
        attachments,
      }),
    )
  } else {
    for (const file of input.files) {
      addDemandDocument(id, file, { activityKind: 'document_attached', action: '附上了立项材料' })
    }
  }

  if (!input.asDraft && !isHistorical) {
    const skippedNames = stages
      .filter((stage) => stage.skipped)
      .map((stage) => getStage(stage.id).name)
    pushActivity(
      id,
      nextActivity(id, 'demand_stage_started', `进入${openingName}阶段`, {
        result: '进行中',
        related: skippedNames.length ? `跳过 ${skippedNames.join('、')}` : undefined,
        stageId: currentStageId,
      }),
    )
  }

  /**
   * My Work + bell: non-draft projects that land on an open node get a follow-up task.
   * Cleared when that stage is submitted / handed off.
   */
  const openingStage = stages.find((s) => s.id === currentStageId)
  const openingAction =
    currentStageId === 'demand' ? '完善并提交需求确认' : `推进${openingName}`
  if (!input.asDraft && openingStage && openingStage.status !== '已完成' && !openingStage.skipped) {
    addDynamicWorkItem({
      id: `wi-${currentStageId}-${id}`,
      kind: 'action',
      action: openingAction,
      projectId: id,
      projectName: project.name,
      stageId: currentStageId,
      why: isHistorical
        ? `历史补录项目仍处于${openingName}，待完善后提交`
        : `新建项目已进入${openingName}，请完善材料后提交`,
      deadline: '',
      dependency: '待我处理',
      roleId: 'demand_owner',
    })
    pushConcept05Notification({
      id: `n-${currentStageId}-create-${id}`,
      type: 'TASK',
      projectId: id,
      stageId: currentStageId,
      taskId: `wi-${currentStageId}-${id}`,
      title: `新任务：${openingAction}`,
      description: isHistorical
        ? `${project.name} 已补录，请完善${openingName}后提交。`
        : `${project.name} 已创建，请完善${openingName}后提交。`,
      createdAt: isoNow(),
      readAt: null,
      priority: 'high',
      target: { surface: 'workspace' },
      recipientId: role.actorId,
    })
  }

  emit()
  return project
}

function progressFromStages(stages: Project['stages']) {
  const active = stages.filter((stage) => !stage.skipped)
  const completedCount = active.filter((stage) => stage.status === '已完成').length
  return Math.min(95, Math.round((completedCount / Math.max(active.length, 1)) * 100))
}

function nextRunnableStage(stages: ProjectStage[], after: StageId): StageId | null {
  const start = STAGE_IDS.indexOf(after) + 1
  for (let index = start; index < STAGE_IDS.length; index += 1) {
    const id = STAGE_IDS[index]
    const stage = stages.find((item) => item.id === id)
    if (stage && !stage.skipped) return id
  }
  return null
}

function advancePast(
  stages: ProjectStage[],
  finishedId: StageId,
  finished: Partial<ProjectStage>,
  opening: Partial<ProjectStage>,
): { stages: ProjectStage[]; nextId: StageId | null } {
  const closed = stages.map((stage) =>
    stage.id === finishedId
      ? {
          ...stage,
          ...finished,
          status: '已完成' as const,
          pendingWith: undefined,
          blocker: undefined,
        }
      : stage,
  )
  const nextId = nextRunnableStage(closed, finishedId)
  if (!nextId) return { stages: closed, nextId: null }
  return {
    nextId,
    stages: closed.map((stage) =>
      stage.id === nextId
        ? {
            ...stage,
            ...opening,
            status: '进行中' as const,
            skipped: false,
            dwellDays: 0,
            blocker: undefined,
            progressLabel: undefined,
          }
        : stage,
    ),
  }
}

export type FlowApprovalType = '政策审批' | '指标审批'

/** Set which lifecycle nodes a project needs, plus the approval path type. */
export function configureProjectFlow(
  projectId: string,
  input: { selectedStageIds: StageId[]; approvalType: FlowApprovalType },
): Project | null {
  const bucket = ensureBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project) return null
  const selected = STAGE_IDS.filter((id) => input.selectedStageIds.includes(id))
  if (selected.length === 0) return null
  const startStageId = selected[0]
  const startIndex = STAGE_IDS.indexOf(startStageId)
  const skip = new Set(STAGE_IDS.filter((id) => !selected.includes(id)))
  const role = getConcept05Role()
  const stages = STAGE_IDS.map((id) => {
    const previous = project.stages.find((stage) => stage.id === id) ?? { id, status: '未开始' as const }
    const index = STAGE_IDS.indexOf(id)
    if (index < startIndex || skip.has(id)) {
      return {
        ...previous,
        status: '已完成' as const,
        progressLabel: '已跳过',
        skipped: true,
        pendingWith: undefined,
        blocker: undefined,
      }
    }
    const wasRealComplete = previous.status === '已完成' && !previous.skipped
    return {
      ...previous,
      skipped: false,
      status: wasRealComplete ? ('已完成' as const) : ('未开始' as const),
      progressLabel: previous.skipped ? undefined : previous.progressLabel,
      pendingWith: wasRealComplete ? undefined : previous.pendingWith,
    }
  })
  const active = stages.filter((stage) => !stage.skipped)
  const open = active.find((stage) => stage.status !== '已完成')
  const current = open ?? active[active.length - 1]
  if (!current) return null
  const nextStages = stages.map((stage) => {
    if (stage.id === current.id && current.status !== '已完成') {
      return {
        ...stage,
        status: '进行中' as const,
        owner: stage.owner || role.actorName,
        pendingWith: stage.pendingWith ?? '中央商务',
        dwellDays: stage.dwellDays ?? 0,
        progressLabel: undefined,
      }
    }
    if (!open && stage.id === current.id) {
      return { ...stage, progressLabel: '项目结束' }
    }
    return stage
  })
  const updated: Project = {
    ...project,
    status: open ? '进行中' : '已完成',
    currentStageId: current.id,
    pendingWith: open ? (open.pendingWith ?? '中央商务') : '系统处理',
    progress: progressFromStages(nextStages),
    nextStep: open ? `从${getStage(current.id).name}继续` : '项目已结束',
    updatedAt: nowLabel(),
    stages: nextStages,
  }
  bucket.project = updated
  bucket.meta = { ...bucket.meta, ended: !open, approvalType: input.approvalType }
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  // Flow config is setup only — do not write into 阶段动态.
  emit()
  return updated
}

export type HandoffValidation = {
  ok: boolean
  errors: string[]
}

/** Validate fields before demand submission (not full handoff). */
export function validateDemandSubmission(projectId: string): HandoffValidation {
  const project = getConcept05Project(projectId)
  const bucket = buckets.get(projectId)
  const errors: string[] = []
  if (!project) return { ok: false, errors: ['项目不存在'] }
  const demand = project.stages.find((s) => s.id === 'demand')
  if (!demand || demand.status === '已完成' || demand.status === '待审批') {
    errors.push('需求发起阶段不可提交')
  }
  const meta = bucket?.meta
  if (!project.name.trim()) errors.push('项目名称')
  if (!project.region.trim()) errors.push('区域')
  if (!meta?.projectType?.trim()) errors.push('项目类型')
  if (!meta?.demandBackground?.trim()) errors.push('需求说明')
  if (!meta?.cooperationScope?.trim()) errors.push('合作范围')
  if (!bucket?.documents.length) errors.push('相关附件')
  return { ok: errors.length === 0, errors }
}

/**
 * Submit demand confirmation → complete demand → enter feasibility.
 * Assignee (`confirmWith`) becomes feasibility owner and gets the next My Work task + notification.
 * (Steven→Steven demo: same person closes demand work and immediately receives 评估需求.)
 */
export function submitDemandForConfirmation(
  projectId: string,
  opts?: { confirmWith?: string },
): Project | null {
  const check = validateDemandSubmission(projectId)
  if (!check.ok) return null
  const bucket = buckets.get(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended) return null
  const role = getConcept05Role()
  const at = nowLabel()
  const confirmWith = (opts?.confirmWith || role.actorName).trim() || role.actorName
  const nextOwner = FEASIBILITY_HANDOFF_OWNER

  const moved = advancePast(
    project.stages,
    'demand',
    { owner: role.actorName, progressLabel: undefined },
    { pendingWith: confirmWith, owner: confirmWith },
  )
  const stages = moved.stages
  const nextStageId = moved.nextId ?? 'demand'
  const nextStageName = getStage(nextStageId).name

  const updated: Project = {
    ...project,
    status: moved.nextId ? (project.status === '草稿' ? '进行中' : project.status) : '已完成',
    currentStageId: nextStageId,
    pendingWith: moved.nextId ? confirmWith : undefined,
    progress: progressFromStages(stages),
    nextStep: moved.nextId ? `进入${nextStageName}` : '后续节点已跳过',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: moved.nextId ? `已进入${nextStageName}` : '后续节点已跳过', meta: `${at} · ${confirmWith}` },
      {
        title: '需求已提交确认并交接',
        meta: `${at} · ${role.actorName} → ${confirmWith}`,
      },
      ...project.recentActivity,
    ],
  }
  bucket.meta = {
    ...bucket.meta,
    submittedAt: at,
    submittedBy: role.actorName,
    confirmWith,
    completedAt: at,
    completedBy: role.actorName,
    authorized: true,
    feasibility: bucket.meta.feasibility ?? { conclusion: '', notes: '', legalDocIds: [] },
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)

  pushActivity(
    projectId,
    nextActivity(projectId, 'demand_submitted', '提交了需求确认', {
      result: `已交 ${confirmWith}`,
      related: confirmWith,
    }),
  )
  pushActivity(
    projectId,
    nextActivity(projectId, 'demand_approved', '确认通过了需求', {
      result: '已通过',
      related: confirmWith,
    }),
  )
  pushActivity(
    projectId,
    nextActivity(projectId, 'demand_completed', '完成了需求发起', {
      result: '已完成',
    }),
  )
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_handed_off', moved.nextId ? `进入${nextStageName}` : '后续节点已跳过', {
      related: moved.nextId ? `需求发起 → ${nextStageName}` : '后续节点已跳过',
      result: '已交接',
      stageId: nextStageId,
    }),
  )
  if (moved.nextId) pushActivity(
    projectId,
    nextActivity(projectId, 'feasibility_review_requested', `${nextStageName}待处理`, {
      result: '进行中',
      related: confirmWith,
      stageId: nextStageId,
    }),
  )

  removeDynamicWorkItemsForProjectStage(projectId, 'demand')
  addDynamicWorkItem({
    id: `wi-feasibility-${projectId}`,
    kind: 'action',
    action: '评估需求',
    projectId,
    projectName: updated.name,
    stageId: 'feasibility',
    why: `${role.actorName} 已提交需求确认，请 ${confirmWith} 完成可行性评估`,
    deadline: '',
    dependency: '待我处理',
    roleId: 'demand_owner',
  })

  pushConcept05Notification({
    id: `n-feasibility-task-${projectId}-${Date.now()}`,
    type: 'TASK',
    projectId,
    stageId: 'feasibility',
    title: '新任务：评估需求',
    description: `${updated.name} 已进入可行性评估，请 ${confirmWith} 处理。`,
    createdAt: isoNow(),
    readAt: null,
    priority: 'high',
    target: { surface: 'workspace' },
    recipientId: nextOwner.actorId,
  })

  emit()
  return updated
}

/** Persist feasibility assessment fields (conclusion / notes / legal docs). */
export function updateFeasibilityAssessment(
  projectId: string,
  patch: NonNullable<DemandProjectMeta['feasibility']>,
) {
  const bucket = buckets.get(projectId)
  if (!bucket) return
  bucket.meta = {
    ...bucket.meta,
    feasibility: {
      ...bucket.meta.feasibility,
      ...patch,
    },
  }
  bucket.project = {
    ...bucket.project,
    updatedAt: nowLabel(),
  }
  if (!bucket.createdInSession) projectOverrides.set(projectId, bucket.project)
  emit()
}

/** Return demand for supplement — requires reason. */
export function returnDemandForSupplement(
  projectId: string,
  reason: string,
): Project | null {
  const trimmed = reason.trim()
  if (!trimmed) return null
  const bucket = buckets.get(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended) return null
  const demand = project.stages.find((s) => s.id === 'demand')
  if (!demand || demand.status !== '待审批') return null
  const role = getConcept05Role()
  const at = nowLabel()

  const stages = project.stages.map((s) =>
    s.id === 'demand'
      ? {
          ...s,
          status: '已退回' as const,
          progressLabel: '待补充',
          blocker: trimmed,
          pendingWith: role.actorName,
        }
      : s,
  )

  const updated: Project = {
    ...project,
    pendingWith: role.actorName,
    stages,
    nextStep: '补充需求材料后重新提交',
    updatedAt: at,
    recentActivity: [
      { title: '需求确认已退回', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)

  pushActivity(
    projectId,
    nextActivity(projectId, 'demand_returned', '退回了需求确认', {
      related: trimmed,
      result: '待补充',
    }),
  )

  removeDynamicWorkItemsForProjectStage(projectId, 'demand')
  addDynamicWorkItem({
    id: `wi-demand-fix-${projectId}`,
    kind: 'action',
    action: '补充需求材料',
    projectId,
    projectName: updated.name,
    stageId: 'demand',
    why: `退回原因：${trimmed}`,
    deadline: '',
    dependency: '待我处理',
    roleId: 'demand_owner',
  })

  pushConcept05Notification({
    id: `n-demand-returned-${projectId}-${Date.now()}`,
    type: 'UPDATE',
    projectId,
    stageId: 'demand',
    title: '需求已退回补充',
    description: `${updated.name}：${trimmed}`,
    createdAt: isoNow(),
    readAt: null,
    priority: 'high',
    target: { surface: 'workspace' },
    recipientId: role.actorId,
  })

  emit()
  return updated
}

export function updateDemandMeta(
  projectId: string,
  patch: Partial<DemandProjectMeta>,
  opts?: { recordActivity?: boolean },
) {
  updateDemandWorkspaceInfo(projectId, patch, opts)
}

/** Update demand meta and/or project name/region from the stage workspace form. */
export function updateDemandWorkspaceInfo(
  projectId: string,
  patch: Partial<DemandProjectMeta> & { name?: string; region?: string },
  opts?: { recordActivity?: boolean },
) {
  const bucket = writableBucket(projectId)
  if (!bucket) return
  const { name, region, ...metaPatch } = patch
  const prev = bucket.meta
  const nextMeta = { ...prev, ...metaPatch }
  const metaChanged = (Object.keys(metaPatch) as Array<keyof DemandProjectMeta>).some((k) => {
    return String(prev[k] ?? '') !== String(nextMeta[k] ?? '')
  })
  const nameNext = name !== undefined ? name.trim() : bucket.project.name
  const regionNext = region !== undefined ? region.trim() : bucket.project.region
  const projectChanged =
    nameNext !== bucket.project.name || regionNext !== bucket.project.region
  if (!metaChanged && !projectChanged) return

  if (metaChanged) bucket.meta = nextMeta

  const at = nowLabel()
  bucket.project = {
    ...bucket.project,
    name: nameNext,
    region: regionNext,
    updatedAt: at,
    recentActivity: [
      { title: '需求信息已更新', meta: `${at} · ${getConcept05Role().actorName}` },
      ...bucket.project.recentActivity,
    ],
  }
  if (opts?.recordActivity !== false) {
    pushActivity(
      projectId,
      nextActivity(projectId, 'demand_information_updated', '更新了需求信息'),
    )
  }
  if (!bucket.createdInSession) {
    projectOverrides.set(projectId, bucket.project)
  }
  emit()
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** 需求发起：上传终端验证表（单独分区展示）. */
export function addTerminalVerificationDocument(projectId: string, file: File) {
  const doc = addDemandDocument(projectId, file, {
    activityKind: 'document_uploaded',
    action: '上传了终端验证表',
    stageId: 'demand',
  })
  if (!doc) return null
  const bucket = writableBucket(projectId)
  if (!bucket) return doc
  const ids = bucket.meta.terminalVerificationDocIds ?? []
  if (!ids.includes(doc.id)) {
    bucket.meta = {
      ...bucket.meta,
      terminalVerificationDocIds: [doc.id, ...ids],
    }
    emit()
  }
  return doc
}

export function addDemandDocument(
  projectId: string,
  file: File,
  opts?: {
    activityKind?: DemandPilotActivity['kind']
    action?: string
    stageId?: DemandPilotActivity['stageId']
    /** When true, only store the file — caller attaches it to another Activity. */
    skipActivity?: boolean
  },
) {
  const bucket = writableBucket(projectId)
  if (!bucket) return null

  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toUpperCase() : 'FILE'
  const objectUrl = URL.createObjectURL(file)
  bucket.seq += 1
  const doc: LiveDemandDocument = {
    id: `${projectId}-upload-${bucket.seq}`,
    name: file.name,
    fileType: ext,
    version: 'v1',
    uploadedBy: getConcept05Role().actorName,
    uploadedAt: nowLabel(),
    hasDemoContent: true,
    sizeLabel: formatSize(file.size),
    objectUrl,
  }
  bucket.documents = [doc, ...bucket.documents]
  if (!opts?.skipActivity) {
    pushActivity(
      projectId,
      nextActivity(projectId, opts?.activityKind ?? 'document_uploaded', opts?.action ?? '上传了文档', {
        related: file.name,
        stageId: opts?.stageId,
        attachments: [
          {
            id: doc.id,
            name: doc.name,
            sizeLabel: doc.sizeLabel,
            objectUrl: doc.objectUrl,
            hasDemoContent: true,
          },
        ],
      }),
    )
  }
  emit()
  return doc
}

/** Remove one stage attachment; also drops it from 法务意见归档 ids when present. */
export function removeDemandDocument(projectId: string, documentId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const target = bucket.documents.find((doc) => doc.id === documentId)
  if (!target) return false
  if (target.objectUrl) URL.revokeObjectURL(target.objectUrl)
  bucket.documents = bucket.documents.filter((doc) => doc.id !== documentId)
  const legalDocIds = bucket.meta.feasibility?.legalDocIds
  const terminalIds = bucket.meta.terminalVerificationDocIds
  if (legalDocIds?.includes(documentId) || terminalIds?.includes(documentId)) {
    bucket.meta = {
      ...bucket.meta,
      feasibility: legalDocIds?.includes(documentId)
        ? {
            ...bucket.meta.feasibility,
            legalDocIds: legalDocIds.filter((id) => id !== documentId),
          }
        : bucket.meta.feasibility,
      terminalVerificationDocIds: terminalIds?.includes(documentId)
        ? terminalIds.filter((id) => id !== documentId)
        : terminalIds,
    }
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `删除了附件：${target.name}`, {
      related: target.name,
    }),
  )
  emit()
  return true
}

export function validateDemandHandoff(projectId: string): HandoffValidation {
  const project = getConcept05Project(projectId)
  const bucket = buckets.get(projectId)
  const errors: string[] = []
  if (!project) return { ok: false, errors: ['项目不存在'] }
  const demand = project.stages.find((s) => s.id === 'demand')
  if (!demand || demand.status === '已完成') {
    errors.push('需求发起阶段已完成')
  } else if (demand.status !== '待审批') {
    errors.push('请先提交需求确认')
  }
  const meta = bucket?.meta
  if (!project.name.trim()) errors.push('项目名称')
  if (!project.region.trim()) errors.push('区域')
  if (!meta?.projectType?.trim()) errors.push('项目类型')
  if (!meta?.demandBackground?.trim()) errors.push('需求说明')
  if (!meta?.cooperationScope?.trim()) errors.push('合作范围')
  if (!bucket?.documents.length) errors.push('相关附件')
  return { ok: errors.length === 0, errors }
}

export function completeDemandHandoff(projectId: string): Project | null {
  const check = validateDemandHandoff(projectId)
  if (!check.ok) return null

  const bucket = buckets.get(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended) return null

  const role = getConcept05Role()
  const completedAt = nowLabel()
  const next = FEASIBILITY_HANDOFF_OWNER

  const moved = advancePast(
    project.stages,
    'demand',
    { owner: role.actorName, progressLabel: undefined },
    { pendingWith: next.actorName, owner: next.actorName },
  )
  const stages = moved.stages
  const nextStageId = moved.nextId ?? 'demand'

  bucket.meta = {
    ...bucket.meta,
    completedAt,
    completedBy: role.actorName,
    authorized: true,
  }

  const updated: Project = {
    ...project,
    status: moved.nextId ? (project.status === '草稿' ? '进行中' : project.status) : '已完成',
    currentStageId: nextStageId,
    pendingWith: moved.nextId ? next.actorName : undefined,
    progress: progressFromStages(stages),
    nextStep: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
    updatedAt: completedAt,
    stages,
    recentActivity: [
      { title: '需求发起已完成并交接', meta: `${completedAt} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)

  pushActivity(
    projectId,
    nextActivity(projectId, 'demand_approved', '确认通过了需求', {
      result: '已通过',
    }),
  )
  pushActivity(
    projectId,
    nextActivity(projectId, 'demand_completed', '完成了需求发起', {
      result: '已完成',
    }),
  )
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_handed_off', moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过', {
      related: moved.nextId ? `需求发起 → ${getStage(nextStageId).name}` : '后续节点已跳过',
      result: '已交接',
      stageId: nextStageId,
    }),
  )
  if (moved.nextId) pushActivity(
    projectId,
    nextActivity(projectId, 'feasibility_review_requested', `${getStage(nextStageId).name}待处理`, {
      result: '进行中',
      stageId: nextStageId,
    }),
  )

  removeDynamicWorkItemsForProjectStage(projectId, 'demand')
  addDynamicWorkItem({
    id: `wi-feasibility-${projectId}`,
    kind: 'action',
    action: '评估需求',
    projectId,
    projectName: updated.name,
    stageId: 'feasibility',
    why: '需求发起已确认交接，可行性评估待处理',
    deadline: '',
    dependency: '待我处理',
    roleId: 'demand_owner',
  })

  pushConcept05Notification({
    id: `n-handoff-demand-${projectId}-${Date.now()}`,
    type: 'HANDOFF',
    projectId,
    stageId: 'feasibility',
    title: '新任务：评估需求',
    description: `${updated.name} 已从需求发起交接至可行性评估。`,
    createdAt: isoNow(),
    readAt: null,
    priority: 'high',
    target: { surface: 'workspace' },
    recipientId: next.actorId,
  })

  emit()
  return updated
}

/** Approve feasibility → advance to terminal. */
export function approveFeasibility(projectId: string): Project | null {
  const bucket = buckets.get(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended) return null
  if (project.currentStageId !== 'feasibility') return null
  const role = getConcept05Role()
  const at = nowLabel()

  const moved = advancePast(
    project.stages,
    'feasibility',
    { owner: role.actorName },
    { pendingWith: '中央商务', owner: role.actorName },
  )
  const stages = moved.stages
  const nextStageId = moved.nextId ?? 'feasibility'

  const updated: Project = {
    ...project,
    status: moved.nextId ? project.status : '已完成',
    currentStageId: nextStageId,
    pendingWith: moved.nextId ? '中央商务' : undefined,
    progress: progressFromStages(stages),
    nextStep: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: '可行性评估已通过', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)

  pushActivity(
    projectId,
    nextActivity(projectId, 'feasibility_approved', '评估通过', {
      result: '已通过',
      stageId: 'feasibility',
    }),
  )
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_handed_off', moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过', {
      related: moved.nextId ? `可行性评估 → ${getStage(nextStageId).name}` : '后续节点已跳过',
      result: '已交接',
      stageId: nextStageId,
    }),
  )

  removeDynamicWorkItemsForProjectStage(projectId, 'feasibility')
  addDynamicWorkItem({
    id: `wi-terminal-${projectId}`,
    kind: 'approaching',
    action: '终端准入待进入',
    projectId,
    projectName: updated.name,
    stageId: 'terminal',
    why: '可行性评估已通过，下游阶段待处理',
    deadline: '',
    dependency: '即将进入',
    roleId: 'demand_owner',
  })

  pushConcept05Notification({
    id: `n-feasibility-ok-${projectId}-${Date.now()}`,
    type: 'HANDOFF',
    projectId,
    stageId: 'terminal',
    title: '可行性评估已通过',
    description: `${updated.name} 已进入终端准入。`,
    createdAt: isoNow(),
    readAt: null,
    priority: 'normal',
    target: { surface: 'workspace' },
    recipientId: role.actorId,
  })

  emit()
  return updated
}

const DEFAULT_CONFIRMED_TERMINALS = ['华东民营医院联盟总院']

/** Confirm one terminal or distribution row. The stage stays here until 提交. */
export function confirmTerminalRecord(
  projectId: string,
  input: {
    group: 'terminal' | 'distribution'
    key: string
    action: string
    related: string
  },
): boolean {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project) return false
  const current = bucket.meta.terminalCheck ?? {
    terminals: [...DEFAULT_CONFIRMED_TERMINALS],
    distributions: [],
  }
  const terminals = new Set(current.terminals)
  const distributions = new Set(current.distributions)
  const rejectedTerminals = new Set(current.rejectedTerminals ?? [])
  const rejectedDistributions = new Set(current.rejectedDistributions ?? [])
  const target = input.group === 'terminal' ? terminals : distributions
  const rejected = input.group === 'terminal' ? rejectedTerminals : rejectedDistributions
  if (target.has(input.key)) return false
  target.add(input.key)
  rejected.delete(input.key)
  bucket.meta = {
    ...bucket.meta,
    terminalCheck: {
      ...current,
      terminals: [...terminals],
      distributions: [...distributions],
      rejectedTerminals: [...rejectedTerminals],
      rejectedDistributions: [...rejectedDistributions],
    },
  }
  pushActivity(
    projectId,
    nextActivity(
      projectId,
      input.group === 'terminal' ? 'terminal_confirmed' : 'distribution_confirmed',
      input.action,
      { related: input.related, result: '已确认', stageId: 'terminal' },
    ),
  )
  emit()
  return true
}

function terminalSnapshot(bucket: ProjectBucket) {
  const saved = bucket.meta.terminalCheck
  return {
    terminals: saved?.terminals ?? [...DEFAULT_CONFIRMED_TERMINALS],
    distributions: saved?.distributions ?? [],
    rejectedTerminals: saved?.rejectedTerminals ?? [],
    rejectedDistributions: saved?.rejectedDistributions ?? [],
    tasks: saved?.tasks ?? [],
    mails: saved?.mails ?? [],
    buConfirmed: saved?.buConfirmed ?? true,
    buName: saved?.buName ?? '赵晨',
  }
}

function writeTerminalNote(projectId: string, action: string) {
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', action, {
      related: '终端验证',
      stageId: 'terminal',
    }),
  )
}

/** Record one terminal-verification action on this node's timeline. */
export function recordTerminalActivity(projectId: string, action: string) {
  const bucket = writableBucket(projectId)
  if (!bucket || !action.trim()) return
  writeTerminalNote(projectId, action.trim())
  emit()
}

export type TerminalArchiveKind = 'yilian' | 'bu'

export type TerminalArchiveFile = {
  id: string
  name: string
  url: string
  type: string
  fileType?: string
  sizeLabel?: string
  uploadedBy: string
  uploadedAt: string
}

const TERMINAL_ARCHIVE_LABEL: Record<TerminalArchiveKind, string> = {
  yilian: '易联结果',
  bu: 'BU结果',
}

/** Append one 易联/BU 结果存档 file (keeps full history). */
export function addTerminalArchiveFile(
  projectId: string,
  kind: TerminalArchiveKind,
  file: File,
): TerminalArchiveFile | null {
  const fileName = file.name.trim()
  if (!fileName) return null
  const bucket = writableBucket(projectId)
  if (!bucket) return null
  const role = getConcept05Role()
  const docs = bucket.meta.terminalArchiveDocs ?? {}
  const current = docs[kind] ?? []
  const next: TerminalArchiveFile = {
    id: `${projectId}-${kind}-archive-${bucket.seq + 1}-${current.length}`,
    name: fileName,
    url: URL.createObjectURL(file),
    type: file.type || 'application/octet-stream',
    fileType: policyFileTypeFromName(fileName),
    sizeLabel: policyFileSizeLabel(file.size),
    uploadedBy: role.actorName,
    uploadedAt: new Date().toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
  }
  bucket.meta = {
    ...bucket.meta,
    terminalArchiveDocs: {
      ...docs,
      [kind]: [...current, next],
    },
  }
  bucket.seq += 1
  writeTerminalNote(
    projectId,
    `上传${TERMINAL_ARCHIVE_LABEL[kind]}并存档：${fileName}`,
  )
  emit()
  return next
}

/** Append multiple 易联/BU 结果存档 files. */
export function addTerminalArchiveFiles(
  projectId: string,
  kind: TerminalArchiveKind,
  files: FileList | File[],
): number {
  let count = 0
  for (const file of Array.from(files)) {
    if (addTerminalArchiveFile(projectId, kind, file)) count += 1
  }
  return count
}

/** Remove one 易联/BU 结果存档 file from history. */
export function removeTerminalArchiveFile(
  projectId: string,
  kind: TerminalArchiveKind,
  fileId: string,
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const docs = bucket.meta.terminalArchiveDocs ?? {}
  const current = docs[kind] ?? []
  const target = current.find((file) => file.id === fileId)
  if (!target) return false
  if (target.url) URL.revokeObjectURL(target.url)
  bucket.meta = {
    ...bucket.meta,
    terminalArchiveDocs: {
      ...docs,
      [kind]: current.filter((file) => file.id !== fileId),
    },
  }
  emit()
  return true
}

export type TerminalDecisionStatus = '通过' | '不通过'

/** Persist one 最终确认 choice for 终端验证. */
export function setTerminalDecision(
  projectId: string,
  terminalName: string,
  decision: { status: TerminalDecisionStatus; reason?: string },
): boolean {
  const bucket = writableBucket(projectId)
  const name = terminalName.trim()
  if (!bucket || !name) return false
  const next = { ...(bucket.meta.terminalDecisions ?? {}), [name]: decision }
  const rejectedTerminals = Object.entries(next)
    .filter(([, value]) => value.status === '不通过')
    .map(([key]) => key)
  const terminals = Object.entries(next)
    .filter(([, value]) => value.status === '通过')
    .map(([key]) => key)
  const current = terminalSnapshot(bucket)
  bucket.meta = {
    ...bucket.meta,
    terminalDecisions: next,
    terminalCheck: { ...current, terminals, rejectedTerminals },
  }
  persistStageResults(projectId, bucket.meta)
  emit()
  return true
}

/** Persist 通过 / 退回 for selected terminals in 最终确认. */
export function setTerminalDecisionsBatch(
  projectId: string,
  names: string[],
  decision: { status: TerminalDecisionStatus; reason?: string },
): boolean {
  const bucket = writableBucket(projectId)
  const list = [...new Set(names.map((name) => name.trim()).filter(Boolean))]
  if (!bucket || list.length === 0) return false
  const next: Record<string, { status: TerminalDecisionStatus; reason?: string }> = {
    ...(bucket.meta.terminalDecisions ?? {}),
  }
  list.forEach((name) => {
    next[name] = {
      status: decision.status,
      reason: decision.status === '不通过' ? decision.reason : undefined,
    }
  })
  const current = terminalSnapshot(bucket)
  bucket.meta = {
    ...bucket.meta,
    terminalDecisions: next,
    terminalCheck: {
      ...current,
      terminals: Object.keys(next).filter((key) => next[key]?.status === '通过'),
      rejectedTerminals: Object.keys(next).filter((key) => next[key]?.status === '不通过'),
    },
  }
  persistStageResults(projectId, bucket.meta)
  emit()
  return true
}

/** Persist 一键通过 for every terminal in 最终确认. */
export function setAllTerminalDecisionsPass(projectId: string, names: string[]): boolean {
  return setTerminalDecisionsBatch(projectId, names, { status: '通过' })
}

/** Publish 反馈截止 for one terminal (Steven → 商务). */
export function setTerminalFeedbackDeadline(
  projectId: string,
  terminalName: string,
  deadline: string,
): boolean {
  const bucket = writableBucket(projectId)
  const name = terminalName.trim()
  if (!bucket || !name) return false
  const next = { ...(bucket.meta.terminalFeedbackDeadlines ?? {}) }
  if (deadline.trim()) next[name] = deadline.trim()
  else delete next[name]
  bucket.meta = { ...bucket.meta, terminalFeedbackDeadlines: next }
  emit()
  return true
}

/** Append one 反馈信息 comment from current actor. */
export function addTerminalFeedbackComment(
  projectId: string,
  terminalName: string,
  text: string,
): boolean {
  const bucket = writableBucket(projectId)
  const name = terminalName.trim()
  const body = text.trim()
  if (!bucket || !name || !body) return false
  const role = getConcept05Role()
  const entry = {
    id: `tfc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    author: role.actorName,
    text: body,
    at: nowLabel(),
  }
  const prev = bucket.meta.terminalFeedbackComments?.[name] ?? []
  bucket.meta = {
    ...bucket.meta,
    terminalFeedbackComments: {
      ...(bucket.meta.terminalFeedbackComments ?? {}),
      [name]: [...prev, entry],
    },
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `反馈信息：${name} · ${body}`, {
      result: role.actorName,
      stageId: 'terminal',
    }),
  )
  pushConcept05Notification({
    id: `n-terminal-feedback-${projectId}-${entry.id}`,
    type: 'COMMENT',
    projectId,
    stageId: 'terminal',
    commentId: entry.id,
    title: '终端验证 · 新反馈信息',
    description: `${role.actorName}：${name} — ${body}`,
    createdAt: isoNow(),
    readAt: null,
    priority: 'normal',
    target: { surface: 'workspace' },
    recipientId:
      role.id === 'demand_owner'
        ? CONCEPT05_ROLES.regional_commerce.actorId
        : CONCEPT05_ROLES.demand_owner.actorId,
  })
  emit()
  return true
}

export type AgreementStageValue =
  | '已存档'
  | '已寄出'
  | '已登记'
  | '已盖章'
  | '已签署'
  | '未签署'
  | '已返回'

/** Append one 协议签署 反馈信息 comment from current actor. */
export function addAgreementFeedbackComment(
  projectId: string,
  rowId: string,
  text: string,
): boolean {
  const bucket = writableBucket(projectId)
  const id = rowId.trim()
  const body = text.trim()
  if (!bucket || !id || !body) return false
  const role = getConcept05Role()
  const entry = {
    id: `afc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    author: role.actorName,
    text: body,
    at: nowLabel(),
  }
  const prev = bucket.meta.agreementFeedbackComments?.[id] ?? []
  bucket.meta = {
    ...bucket.meta,
    agreementFeedbackComments: {
      ...(bucket.meta.agreementFeedbackComments ?? {}),
      [id]: [...prev, entry],
    },
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `协议反馈信息：${id} · ${body}`, {
      result: role.actorName,
      stageId: 'contract',
    }),
  )
  pushConcept05Notification({
    id: `n-agreement-feedback-${projectId}-${entry.id}`,
    type: 'COMMENT',
    projectId,
    stageId: 'contract',
    commentId: entry.id,
    title: '协议签署 · 新反馈信息',
    description: `${role.actorName}：${body}`,
    createdAt: isoNow(),
    readAt: null,
    priority: 'normal',
    target: { surface: 'workspace' },
    recipientId:
      role.id === 'demand_owner'
        ? CONCEPT05_ROLES.regional_commerce.actorId
        : CONCEPT05_ROLES.demand_owner.actorId,
  })
  emit()
  return true
}

/** 王悦提交协议签署反馈：仅锁定自己，不推进节点、不影响蘑菇/超级管理员. */
export function submitWangYueAgreementFeedback(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended || bucket.meta.wangYueAgreementLocked) {
    return false
  }
  if (project.currentStageId !== 'contract') return false
  const role = getConcept05Role()
  if (role.id !== 'regional_commerce') return false
  const at = nowLabel()
  bucket.meta = {
    ...bucket.meta,
    wangYueAgreementLocked: true,
  }
  const updated: Project = {
    ...project,
    updatedAt: at,
    recentActivity: [
      { title: '协议反馈信息已提交', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_completed', '提交了协议签署反馈', {
      result: '已提交',
      stageId: 'contract',
      related: role.actorName,
    }),
  )
  emit()
  return true
}

/** 蘑菇提交协议签署：仅锁定自己，不推进节点、不影响王悦/超级管理员. */
export function submitMoguAgreementFeedback(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended || bucket.meta.moguAgreementLocked) {
    return false
  }
  if (project.currentStageId !== 'contract') return false
  const role = getConcept05Role()
  if (role.id !== 'readonly_admin') return false
  const at = nowLabel()
  bucket.meta = {
    ...bucket.meta,
    moguAgreementLocked: true,
  }
  const updated: Project = {
    ...project,
    updatedAt: at,
    recentActivity: [
      { title: '协议签署已提交', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_completed', '提交了协议签署', {
      result: '已提交',
      stageId: 'contract',
      related: role.actorName,
    }),
  )
  emit()
  return true
}

/** 超级管理员提交协议签署：锁定自己；未跳过返利时再推进节点. 蘑菇提交不影响此状态. */
export function submitAdminAgreementFeedback(projectId: string): { advanced: boolean; locked: boolean } {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended || bucket.meta.adminAgreementLocked) {
    return { advanced: false, locked: false }
  }
  if (project.currentStageId !== 'contract') return { advanced: false, locked: false }
  const role = getConcept05Role()
  if (role.id !== 'demand_owner') return { advanced: false, locked: false }

  const paymentSkipped = Boolean(project.stages.find((s) => s.id === 'payment')?.skipped)
  bucket.meta = {
    ...bucket.meta,
    adminAgreementLocked: true,
  }
  // 跳过返利：只锁定，等「项目结束」；未跳过则推进到支付.
  if (paymentSkipped) {
    const at = nowLabel()
    const updated: Project = {
      ...project,
      updatedAt: at,
      recentActivity: [
        { title: '协议签署已提交', meta: `${at} · ${role.actorName}` },
        ...project.recentActivity,
      ],
    }
    bucket.project = updated
    if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
    pushActivity(
      projectId,
      nextActivity(projectId, 'stage_completed', '提交了协议签署', {
        result: '已提交',
        stageId: 'contract',
        related: role.actorName,
      }),
    )
    emit()
    return { advanced: false, locked: true }
  }

  emit()
  const advanced = submitContractStage(projectId)
  return { advanced: advanced.advanced, locked: true }
}

export function distributionMatrixKey(dealer: string, terminal: string) {
  return `${dealer.trim()}|||${terminal.trim()}`
}

/** 超级管理员发布 / 重新发布终端筛选及验证任务. */
export function publishTerminalTask(
  projectId: string,
  config: {
    emailAt: string
    terminalDeadline: string
    distributionDeadline: string
    note?: string
  },
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket || bucket.meta.ended) return false
  const role = getConcept05Role()
  const at = nowLabel()
  const republish = Boolean(bucket.meta.terminalTaskPublished)
  if (republish && !bucket.meta.terminalTaskRepublishAllowed) return false
  const emailDate = config.emailAt.trim().slice(0, 10)
  bucket.meta = {
    ...bucket.meta,
    terminalTaskPublished: true,
    // 首次发布 / 重新发布完成后，都不再显示「重新发布」，直至再次从协议签署撤回.
    terminalTaskRepublishAllowed: undefined,
    terminalTaskConfig: {
      emailAt: emailDate,
      terminalDeadline: config.terminalDeadline.trim(),
      distributionDeadline: config.distributionDeadline.trim(),
      note: config.note?.trim() || undefined,
    },
  }
  pushActivity(
    projectId,
    nextActivity(
      projectId,
      'comment_added',
      republish ? '重新发布了终端筛选及验证任务' : '发布了终端筛选及验证任务',
      {
        result: role.actorName,
        stageId: 'terminal',
        related: `邮件日期 ${emailDate || '—'} · 终端截止 ${config.terminalDeadline || '—'}${
          config.note?.trim() ? ` · ${config.note.trim()}` : ''
        }`,
      },
    ),
  )
  const project = getConcept05Project(projectId)
  if (project) {
    bucket.project = {
      ...project,
      updatedAt: at,
      recentActivity: [
        {
          title: republish ? '终端任务已重新发布' : '终端任务已发布',
          meta: `${at} · ${role.actorName}`,
        },
        ...project.recentActivity,
      ],
    }
    if (!bucket.createdInSession) projectOverrides.set(projectId, bucket.project)
  }
  emit()
  return true
}

/** 超级管理员对终端验证终审结果「最终定版」，锁定通过/拒绝. */
export function finalizeTerminalVerification(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket || bucket.meta.ended) return false
  if (bucket.meta.terminalFinalized) return false
  const role = getConcept05Role()
  if (role.id !== 'demand_owner') return false
  const at = nowLabel()
  bucket.meta = {
    ...bucket.meta,
    terminalFinalized: true,
  }
  const project = getConcept05Project(projectId)
  if (project) {
    bucket.project = {
      ...project,
      updatedAt: at,
      recentActivity: [
        { title: '终端验证已最终定版', meta: `${at} · ${role.actorName}` },
        ...project.recentActivity,
      ],
    }
    if (!bucket.createdInSession) projectOverrides.set(projectId, bucket.project)
  }
  writeTerminalNote(projectId, '最终定版：终端确认结果已锁定')
  emit()
  return true
}

/** 项目是否可执行「终端更新」（已越过终端验证节点）. */
export function canRollbackToTerminalUpdate(project: Project | null | undefined): boolean {
  if (!project || project.status === '已完成' || project.status === '已取消') return false
  const terminal = project.stages.find((s) => s.id === 'terminal')
  if (!terminal || terminal.skipped) return false
  const currentIndex = STAGE_IDS.indexOf(project.currentStageId)
  const terminalIndex = STAGE_IDS.indexOf('terminal')
  return currentIndex > terminalIndex
}

/**
 * 终端更新：流程回到终端验证.
 * 与旧「撤回」不同：政策测算 / 审批历史数据保留并可再次编辑；协议签署相关锁定清除.
 */
export function rollbackToTerminalUpdate(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended) return false
  const role = getConcept05Role()
  if (role.id !== 'demand_owner') return false
  if (!canRollbackToTerminalUpdate(project)) return false

  const at = nowLabel()
  const stages = project.stages.map((stage) => {
    if (stage.skipped) return stage
    if (stage.id === 'terminal') {
      return {
        ...stage,
        status: '进行中' as const,
        progressLabel: undefined,
        pendingWith: role.actorName,
        owner: role.actorName,
        blocker: undefined,
        dwellDays: 0,
      }
    }
    if (
      stage.id === 'policy' ||
      stage.id === 'approval' ||
      stage.id === 'contract' ||
      stage.id === 'payment'
    ) {
      return {
        ...stage,
        status: '未开始' as const,
        progressLabel: undefined,
        pendingWith: undefined,
        owner: undefined,
        blocker: undefined,
        dwellDays: undefined,
      }
    }
    return stage
  })

  const updated: Project = {
    ...project,
    status: '进行中',
    currentStageId: 'terminal',
    pendingWith: role.actorName,
    progress: progressFromStages(stages),
    nextStep: '继续终端筛选及验证',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: '终端更新：已回到终端验证', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)

  // 保留政策测算 / 审批文件与结论；仅解除协议签署锁定，并允许终端重新发布 / 再定版.
  bucket.meta = {
    ...bucket.meta,
    wangYueAgreementLocked: undefined,
    moguAgreementLocked: undefined,
    adminAgreementLocked: undefined,
    agreementTaskPublished: undefined,
    terminalTaskRepublishAllowed: true,
    terminalFinalized: undefined,
  }
  persistStageResults(projectId, bucket.meta)

  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_handed_off', '终端更新：回到终端验证', {
      related: '政策测算与审批数据已保留',
      result: '已更新',
      stageId: 'terminal',
    }),
  )
  removeDynamicWorkItemsForProjectStage(projectId, 'policy')
  removeDynamicWorkItemsForProjectStage(projectId, 'approval')
  removeDynamicWorkItemsForProjectStage(projectId, 'contract')
  removeDynamicWorkItemsForProjectStage(projectId, 'payment')
  addDynamicWorkItem({
    id: `wi-terminal-${projectId}`,
    kind: 'action',
    action: '继续终端筛选及验证',
    projectId,
    projectName: updated.name,
    stageId: 'terminal',
    why: '终端更新',
    deadline: '',
    dependency: '待我处理',
    roleId: 'demand_owner',
  })
  emit()
  return true
}

/** 批量终端更新. */
export function rollbackProjectsToTerminalUpdate(projectIds: string[]): {
  ok: string[]
  failed: string[]
} {
  const ok: string[] = []
  const failed: string[] = []
  for (const id of projectIds) {
    if (rollbackToTerminalUpdate(id)) ok.push(id)
    else failed.push(id)
  }
  return { ok, failed }
}

/** @deprecated 已由 rollbackToTerminalUpdate（终端更新）替代. */
export function withdrawContractToTerminal(projectId: string): boolean {
  return rollbackToTerminalUpdate(projectId)
}

/** 超级管理员发布协议签署任务（反馈截止日期 + 相关说明）. */
export function publishAgreementSignTask(
  projectId: string,
  config: { feedbackDeadline: string; note?: string },
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket || bucket.meta.ended) return false
  const role = getConcept05Role()
  const at = nowLabel()
  bucket.meta = {
    ...bucket.meta,
    agreementTaskPublished: true,
    agreementTaskConfig: {
      feedbackDeadline: config.feedbackDeadline.trim(),
      note: config.note?.trim() || undefined,
    },
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', '发布了协议签署任务', {
      result: role.actorName,
      stageId: 'contract',
      related: `反馈截止 ${config.feedbackDeadline || '—'}${
        config.note?.trim() ? ` · ${config.note.trim()}` : ''
      }`,
    }),
  )
  const project = getConcept05Project(projectId)
  if (project) {
    bucket.project = {
      ...project,
      updatedAt: at,
      recentActivity: [
        { title: '协议签署任务已发布', meta: `${at} · ${role.actorName}` },
        ...project.recentActivity,
      ],
    }
    if (!bucket.createdInSession) projectOverrides.set(projectId, bucket.project)
  }
  emit()
  return true
}

/** 区域商务反馈配送关系确认（经销商汇总）. */
export function setDistributionFeedback(
  projectId: string,
  dealer: string,
  status: '通过' | '不通过',
): boolean {
  const bucket = writableBucket(projectId)
  const name = dealer.trim()
  if (!bucket || !name || bucket.meta.distributionFeedbackLocked) return false
  bucket.meta = {
    ...bucket.meta,
    distributionFeedback: {
      ...(bucket.meta.distributionFeedback ?? {}),
      [name]: status,
    },
  }
  emit()
  return true
}

/** 写入一条配送关系矩阵单元格. */
export function setDistributionMatrixCell(
  projectId: string,
  dealer: string,
  terminal: string,
  status: '通过' | '不通过',
  reason?: string,
): boolean {
  const bucket = writableBucket(projectId)
  const d = dealer.trim()
  const t = terminal.trim()
  if (!bucket || !d || !t || bucket.meta.distributionFeedbackLocked) return false
  const key = distributionMatrixKey(d, t)
  const matrix = { ...(bucket.meta.distributionMatrix ?? {}) }
  matrix[key] = {
    status,
    reason: status === '不通过' ? reason?.trim() || undefined : undefined,
  }
  const dealerStatuses = Object.entries(matrix)
    .filter(([k]) => k.startsWith(`${d}|||`))
    .map(([, v]) => v.status)
  const dealerSummary: '通过' | '不通过' =
    dealerStatuses.some((s) => s === '不通过') ? '不通过' : '通过'
  bucket.meta = {
    ...bucket.meta,
    distributionMatrix: matrix,
    distributionFeedback: {
      ...(bucket.meta.distributionFeedback ?? {}),
      [d]: dealerStatuses.length > 0 ? dealerSummary : (bucket.meta.distributionFeedback?.[d] as
        | '通过'
        | '不通过'
        | undefined),
    },
  }
  emit()
  return true
}

/** 将某终端一行的矩阵结果套用到其他终端（全部或已选）；矩阵仍按 dealer|||terminal 存. */
export function applyDistributionMatrixRow(
  projectId: string,
  sourceTerminal: string,
  targetTerminals: string[],
  dealers: string[],
): boolean {
  const bucket = writableBucket(projectId)
  const source = sourceTerminal.trim()
  const targets = [
    ...new Set(targetTerminals.map((t) => t.trim()).filter((t) => t && t !== source)),
  ]
  const cols = [...new Set(dealers.map((d) => d.trim()).filter(Boolean))]
  if (!bucket || !source || targets.length === 0 || cols.length === 0) return false
  if (bucket.meta.distributionFeedbackLocked) return false
  const matrix = { ...(bucket.meta.distributionMatrix ?? {}) }
  const feedback = { ...(bucket.meta.distributionFeedback ?? {}) }
  for (const dealer of cols) {
    const cell = matrix[distributionMatrixKey(dealer, source)]
    if (!cell) continue
    for (const terminal of targets) {
      matrix[distributionMatrixKey(dealer, terminal)] = { ...cell }
    }
  }
  for (const dealer of cols) {
    const relatedTerminals = [
      ...new Set(
        Object.keys(matrix)
          .filter((key) => key.startsWith(`${dealer}|||`))
          .map((key) => key.slice(dealer.length + 3)),
      ),
    ]
    const statuses = relatedTerminals
      .map((terminal) => matrix[distributionMatrixKey(dealer, terminal)]?.status)
      .filter(Boolean) as Array<'通过' | '不通过'>
    if (statuses.length > 0) {
      feedback[dealer] = statuses.some((s) => s === '不通过') ? '不通过' : '通过'
    }
  }
  bucket.meta = { ...bucket.meta, distributionMatrix: matrix, distributionFeedback: feedback }
  emit()
  return true
}

/** 批量写入配送关系确认. */
export function setDistributionFeedbackBatch(
  projectId: string,
  dealers: string[],
  status: '通过' | '不通过',
): boolean {
  const bucket = writableBucket(projectId)
  const list = [...new Set(dealers.map((d) => d.trim()).filter(Boolean))]
  if (!bucket || list.length === 0 || bucket.meta.distributionFeedbackLocked) return false
  const next = { ...(bucket.meta.distributionFeedback ?? {}) }
  for (const name of list) next[name] = status
  bucket.meta = { ...bucket.meta, distributionFeedback: next }
  emit()
  return true
}

/** 区域商务提交配送关系结果：保存并锁定，不可再改. */
export function submitDistributionFeedback(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended || bucket.meta.distributionFeedbackLocked) {
    return false
  }
  const role = getConcept05Role()
  const at = nowLabel()
  bucket.meta = {
    ...bucket.meta,
    distributionFeedbackLocked: true,
  }
  const updated: Project = {
    ...project,
    updatedAt: at,
    recentActivity: [
      { title: '配送关系确认已提交', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_completed', '提交了配送关系确认', {
      result: '已提交',
      stageId: 'terminal',
      related: role.actorName,
    }),
  )
  emit()
  return true
}

/** 区域商务提交终端验证商务结果：保存并锁定，不可再改. */
export function submitTerminalBizFeedback(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended || bucket.meta.terminalBizFeedbackLocked) {
    return false
  }
  const role = getConcept05Role()
  const at = nowLabel()
  bucket.meta = {
    ...bucket.meta,
    terminalBizFeedbackLocked: true,
  }
  // Keep stage status/progressLabel unchanged —「已提交」only shows on 项目动态 rail.
  const updated: Project = {
    ...project,
    updatedAt: at,
    recentActivity: [
      { title: '终端验证商务结果已提交', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_completed', '提交了终端验证商务结果', {
      result: '已提交',
      stageId: 'terminal',
      related: role.actorName,
    }),
  )
  emit()
  return true
}

/** Mark every listed terminal as the same 商务结果 in one step. */
export function setAllTerminalBizFeedback(
  projectId: string,
  terminalNames: string[],
  status: '通过' | '不通过',
  reason?: string,
): boolean {
  const bucket = writableBucket(projectId)
  const names = [...new Set(terminalNames.map((name) => name.trim()).filter(Boolean))]
  if (!bucket || names.length === 0 || bucket.meta.terminalBizFeedbackLocked) return false
  const next = { ...(bucket.meta.terminalBizFeedback ?? {}) }
  const reasons = { ...(bucket.meta.terminalBizRejectReasons ?? {}) }
  for (const name of names) {
    next[name] = status
    if (status === '不通过') {
      if (reason?.trim()) reasons[name] = reason.trim()
      // 无新原因时保留已填拒绝原因，避免点叉清空
    } else {
      delete reasons[name]
    }
  }
  bucket.meta = {
    ...bucket.meta,
    terminalBizFeedback: next,
    terminalBizRejectReasons: reasons,
  }
  pushActivity(
    projectId,
    nextActivity(
      projectId,
      'comment_added',
      `${status === '通过' ? '确认' : '拒绝'}：${names.length} 家终端 · ${status}${
        reason?.trim() ? `：${reason.trim()}` : ''
      }`,
      {
        result: status,
        stageId: 'terminal',
      },
    ),
  )
  emit()
  return true
}

/** Terminal-page flow config: include indicator calc + downstream nodes. */
export function saveTerminalFlowConfig(
  projectId: string,
  input: { includeIndicatorCalc: boolean; selectedStageIds: StageId[] },
): Project | null {
  const selected = STAGE_IDS.filter((id) => {
    if (id === 'demand' || id === 'feasibility') return true
    return input.selectedStageIds.includes(id)
  })
  const updated = configureProjectFlow(projectId, {
    selectedStageIds: selected,
    approvalType: input.includeIndicatorCalc ? '指标审批' : '政策审批',
  })
  if (!updated) return null
  const bucket = writableBucket(projectId)
  if (!bucket) return updated
  bucket.meta = {
    ...bucket.meta,
    includeIndicatorCalc: input.includeIndicatorCalc,
    approvalType: input.includeIndicatorCalc ? '指标审批' : '政策审批',
  }
  if (!input.includeIndicatorCalc) {
    bucket.meta = {
      ...bucket.meta,
      indicatorApprovalConclusion: undefined,
    }
  }
  emit()
  return getConcept05Project(projectId) ?? updated
}

/** Persist one 商务结果 feedback from 区域商务 on 终端验证. */
export function setTerminalBizFeedback(
  projectId: string,
  terminalName: string,
  status: '通过' | '不通过',
  reason?: string,
): boolean {
  return setAllTerminalBizFeedback(projectId, [terminalName], status, reason)
}

/** Update 商务拒绝原因 without writing a new activity row. */
export function setTerminalBizRejectReason(
  projectId: string,
  terminalName: string,
  reason: string,
): boolean {
  const bucket = writableBucket(projectId)
  const name = terminalName.trim()
  if (!bucket || !name || bucket.meta.terminalBizFeedbackLocked) return false
  if (bucket.meta.terminalBizFeedback?.[name] !== '不通过') return false
  const reasons = { ...(bucket.meta.terminalBizRejectReasons ?? {}) }
  const text = reason.trim()
  if (text) reasons[name] = text
  else delete reasons[name]
  bucket.meta = {
    ...bucket.meta,
    terminalBizRejectReasons: reasons,
  }
  emit()
  return true
}

/** Persist one row's 协议阶段 on 协议签署. */
export function setAgreementStage(
  projectId: string,
  rowId: string,
  stage: AgreementStageValue,
  detail?: { terminal?: string; agreementName?: string },
): boolean {
  const bucket = writableBucket(projectId)
  const id = rowId.trim()
  if (!bucket || !id) return false
  const role = getConcept05Role()
  if (role.id === 'regional_commerce' && bucket.meta.wangYueAgreementLocked) return false
  if (role.id === 'readonly_admin' && bucket.meta.moguAgreementLocked) return false
  if (role.id === 'demand_owner' && bucket.meta.adminAgreementLocked) return false
  const previous = bucket.meta.agreementStages?.[id]
  bucket.meta = {
    ...bucket.meta,
    agreementStages: { ...(bucket.meta.agreementStages ?? {}), [id]: stage },
  }
  if (previous !== stage) {
    const label = detail?.terminal || detail?.agreementName || id
    pushActivity(
      projectId,
      nextActivity(projectId, 'comment_added', `更新协议阶段：${label} → ${stage}`, {
        related: detail?.agreementName,
        result: stage,
        stageId: 'contract',
      }),
    )
  }
  emit()
  return true
}

/** Persist 意见与备注 on 返利计算与支付. */
export function setPaymentNotes(projectId: string, notes: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  bucket.meta = { ...bucket.meta, paymentNotes: notes }
  emit()
  return true
}

/** Persist 意见与备注 on 政策及指标测算. */
export function setPolicyNotes(projectId: string, notes: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  bucket.meta = { ...bucket.meta, policyNotes: notes }
  emit()
  return true
}

/** Persist 意见与备注 on 政策及指标审批 · 负责人 N. */
export function setApprovalOwnerNotes(
  projectId: string,
  owner: ApprovalOwnerKey,
  notes: string,
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  bucket.meta = {
    ...bucket.meta,
    approvalOwnerNotes: {
      ...(bucket.meta.approvalOwnerNotes ?? {}),
      [owner]: notes,
    },
  }
  emit()
  return true
}

/** 保存审批配置：负责人顺序 + 每人邮箱（匹配人名）. */
export function saveApprovalApproverConfig(
  projectId: string,
  rows: Array<{ key: string; email: string; label?: string }>,
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const keys = rows.map((row) => row.key)
  const assignees: Record<string, { email: string; name: string }> = {}
  const labels: Record<string, string> = {}
  for (const row of rows) {
    const label = row.label?.trim()
    if (label && label !== approvalOwnerTitle(row.key)) labels[row.key] = label
    const trimmed = row.email.trim()
    if (!trimmed) continue
    const contact = resolveDemoContactByEmail(trimmed)
    assignees[row.key] = {
      email: contact?.email ?? trimmed,
      name: contact?.name ?? '',
    }
  }
  bucket.meta = {
    ...bucket.meta,
    approvalApproverKeys: keys,
    approvalOwnerAssignees: assignees,
    approvalOwnerLabels: labels,
  }
  emit()
  return true
}

/** Set / clear 政策及指标审批 · 负责人 N 审批人（邮箱匹配人名）. */
export function setApprovalOwnerAssignee(
  projectId: string,
  owner: ApprovalOwnerKey,
  email: string,
): { ok: boolean; name: string | null } {
  const bucket = writableBucket(projectId)
  if (!bucket) return { ok: false, name: null }
  const trimmed = email.trim()
  const nextAssignees = { ...(bucket.meta.approvalOwnerAssignees ?? {}) }
  if (!trimmed) {
    delete nextAssignees[owner]
    bucket.meta = { ...bucket.meta, approvalOwnerAssignees: nextAssignees }
    emit()
    return { ok: true, name: null }
  }
  const contact = resolveDemoContactByEmail(trimmed)
  nextAssignees[owner] = {
    email: contact?.email ?? trimmed,
    name: contact?.name ?? '',
  }
  bucket.meta = { ...bucket.meta, approvalOwnerAssignees: nextAssignees }
  emit()
  return { ok: true, name: contact?.name ?? null }
}

export type PaymentFrequency = '年度' | '季度'
export type PaymentQuarterKey = 'Q1' | 'Q2' | 'Q3' | 'Q4'
export type PaymentQuarterStatus = '未开始' | '待计算' | '计算中' | '待支付' | '已支付'
export type PaymentQuarterInfo = NonNullable<
  NonNullable<DemandProjectMeta['paymentQuarters']>[PaymentQuarterKey]
>

export const PAYMENT_QUARTER_KEYS: PaymentQuarterKey[] = ['Q1', 'Q2', 'Q3', 'Q4']
export const PAYMENT_QUARTER_STATUSES: PaymentQuarterStatus[] = [
  '未开始',
  '待计算',
  '计算中',
  '待支付',
  '已支付',
]

/** 选择返利支付频率；首次选择季度时初始化 Q1–Q4. */
export function setPaymentFrequency(projectId: string, frequency: PaymentFrequency | undefined): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const quarters =
    frequency === '季度'
      ? {
          ...Object.fromEntries(
            PAYMENT_QUARTER_KEYS.map((key) => [key, { status: '待计算' as PaymentQuarterStatus }]),
          ),
          ...(bucket.meta.paymentQuarters ?? {}),
        }
      : bucket.meta.paymentQuarters
  bucket.meta = { ...bucket.meta, paymentFrequency: frequency, paymentQuarters: quarters }
  emit()
  return true
}

/** Update one quarter card under 返利计算与支付. */
export function setPaymentQuarter(
  projectId: string,
  quarter: PaymentQuarterKey,
  patch: Partial<PaymentQuarterInfo>,
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const current = bucket.meta.paymentQuarters?.[quarter] ?? { status: '待计算' as const }
  bucket.meta = {
    ...bucket.meta,
    paymentQuarters: {
      ...(bucket.meta.paymentQuarters ?? {}),
      [quarter]: { ...current, ...patch },
    },
  }
  emit()
  return true
}

/** Persist 阶段摘要 · 状态 on 返利计算与支付. */
export function setPaymentSummaryStatus(
  projectId: string,
  status: '未进行' | '进行中' | '已完成',
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  bucket.meta = { ...bucket.meta, paymentSummaryStatus: status }
  emit()
  return true
}

/** Confirm 意见与备注 on 可行性评估 and write it to 阶段动态. */
export function confirmFeasibilityNotes(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const text = bucket.meta.feasibility?.notes?.trim() ?? ''
  if (!text) return false
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `确认意见与备注：${text}`, {
      result: '已确认',
      stageId: 'feasibility',
    }),
  )
  emit()
  return true
}

function feasibilityNoteDateLabel() {
  return new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/** Append one 意见与备注 entry on 可行性评估. */
export function addFeasibilityNote(projectId: string, text: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const body = text.trim()
  if (!body) return false
  const role = getConcept05Role()
  const entry = {
    id: `fn-${Date.now()}`,
    author: role.actorName,
    text: body,
    at: feasibilityNoteDateLabel(),
  }
  const prev = bucket.meta.feasibility?.noteEntries ?? []
  const legacy = bucket.meta.feasibility?.notes?.trim()
  const seeded =
    prev.length === 0 && legacy
      ? [
          {
            id: `fn-legacy-${projectId}`,
            author: role.actorName,
            text: legacy,
            at: feasibilityNoteDateLabel(),
          },
        ]
      : prev
  const noteEntries = [...seeded, entry]
  bucket.meta = {
    ...bucket.meta,
    feasibility: {
      ...bucket.meta.feasibility,
      noteEntries,
      notes: noteEntries.map((item) => item.text).join('\n'),
    },
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `添加意见与备注：${body}`, {
      result: '已添加',
      stageId: 'feasibility',
    }),
  )
  emit()
  return true
}

/** Remove one 意见与备注 entry on 可行性评估. */
export function removeFeasibilityNote(projectId: string, noteId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const prev = bucket.meta.feasibility?.noteEntries ?? []
  const noteEntries =
    prev.length > 0
      ? prev.filter((item) => item.id !== noteId)
      : noteId.startsWith('fn-legacy-')
        ? []
        : prev
  bucket.meta = {
    ...bucket.meta,
    feasibility: {
      ...bucket.meta.feasibility,
      noteEntries,
      notes: noteEntries.map((item) => item.text).join('\n'),
    },
  }
  emit()
  return true
}

/** Append one 意见与备注 entry on 政策及指标测算. */
export function addPolicyNote(projectId: string, text: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const body = text.trim()
  if (!body) return false
  const role = getConcept05Role()
  const entry = {
    id: `pon-${Date.now()}`,
    author: role.actorName,
    text: body,
    at: feasibilityNoteDateLabel(),
  }
  bucket.meta = {
    ...bucket.meta,
    policyNoteEntries: [...(bucket.meta.policyNoteEntries ?? []), entry],
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `添加意见与备注：${body}`, {
      result: '已添加',
      stageId: 'policy',
    }),
  )
  emit()
  return true
}

/** Remove one 意见与备注 entry on 政策及指标测算. */
export function removePolicyNote(projectId: string, noteId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  bucket.meta = {
    ...bucket.meta,
    policyNoteEntries: (bucket.meta.policyNoteEntries ?? []).filter((item) => item.id !== noteId),
  }
  emit()
  return true
}

function syncApprovalOwnerNoteText(
  meta: DemandProjectMeta,
  owner: string,
  entries: Array<{ id: string; author: string; text: string; at: string }>,
): DemandProjectMeta {
  return {
    ...meta,
    approvalOwnerNoteEntries: { ...(meta.approvalOwnerNoteEntries ?? {}), [owner]: entries },
    // 审批「未填写意见」校验仍读取该字段.
    approvalOwnerNotes: {
      ...(meta.approvalOwnerNotes ?? {}),
      [owner]: entries.map((item) => item.text).join('\n'),
    },
  }
}

/** Append one 意见与备注 entry on 政策及指标审批 · 负责人 N. */
export function addApprovalOwnerNote(
  projectId: string,
  owner: ApprovalOwnerKey,
  ownerLabel: string,
  text: string,
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const body = text.trim()
  if (!body) return false
  const role = getConcept05Role()
  const entry = {
    id: `aon-${Date.now()}`,
    author: role.actorName,
    text: body,
    at: feasibilityNoteDateLabel(),
  }
  const prev = bucket.meta.approvalOwnerNoteEntries?.[owner] ?? []
  bucket.meta = syncApprovalOwnerNoteText(bucket.meta, owner, [...prev, entry])
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `添加意见与备注（${ownerLabel}）：${body}`, {
      result: '已添加',
      stageId: 'approval',
    }),
  )
  emit()
  return true
}

/** Remove one 意见与备注 entry on 政策及指标审批 · 负责人 N. */
export function removeApprovalOwnerNote(
  projectId: string,
  owner: ApprovalOwnerKey,
  noteId: string,
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const prev = bucket.meta.approvalOwnerNoteEntries?.[owner] ?? []
  bucket.meta = syncApprovalOwnerNoteText(
    bucket.meta,
    owner,
    prev.filter((item) => item.id !== noteId),
  )
  emit()
  return true
}

/** Append one 意见与备注 entry on 返利计算与支付. */
export function addPaymentNote(projectId: string, text: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const body = text.trim()
  if (!body) return false
  const role = getConcept05Role()
  const entry = {
    id: `pn-${Date.now()}`,
    author: role.actorName,
    text: body,
    at: feasibilityNoteDateLabel(),
  }
  bucket.meta = {
    ...bucket.meta,
    paymentNoteEntries: [...(bucket.meta.paymentNoteEntries ?? []), entry],
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `添加意见与备注：${body}`, {
      result: '已添加',
      stageId: 'payment',
    }),
  )
  emit()
  return true
}

/** Remove one 意见与备注 entry on 返利计算与支付. */
export function removePaymentNote(projectId: string, noteId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  bucket.meta = {
    ...bucket.meta,
    paymentNoteEntries: (bucket.meta.paymentNoteEntries ?? []).filter((item) => item.id !== noteId),
  }
  emit()
  return true
}

/** Confirm 意见与备注 on 返利计算与支付 and write it to 阶段动态. */
export function confirmPaymentNotes(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const text = bucket.meta.paymentNotes?.trim() ?? ''
  if (!text) return false
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `确认意见与备注：${text}`, {
      result: '已确认',
      stageId: 'payment',
    }),
  )
  emit()
  return true
}

/** Confirm 意见与备注 on 政策及指标测算 and write it to 阶段动态. */
export function confirmPolicyNotes(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const text = bucket.meta.policyNotes?.trim() ?? ''
  if (!text) return false
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `确认意见与备注：${text}`, {
      result: '已确认',
      stageId: 'policy',
    }),
  )
  emit()
  return true
}

/** Confirm 意见与备注 on 政策及指标审批 · 负责人 N. */
export function confirmApprovalOwnerNotes(
  projectId: string,
  owner: ApprovalOwnerKey,
  ownerLabel: string,
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const text = bucket.meta.approvalOwnerNotes?.[owner]?.trim() ?? ''
  if (!text) return false
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `${ownerLabel}确认意见与备注：${text}`, {
      result: '已确认',
      stageId: 'approval',
    }),
  )
  emit()
  return true
}

/** Attach an uploaded file to 返利计算与支付 阶段文件. */
export function addPaymentDocument(projectId: string, file: File) {
  const doc = addDemandDocument(projectId, file, {
    activityKind: 'document_uploaded',
    action: '上传了文件',
    stageId: 'payment',
  })
  if (!doc) return null
  const bucket = writableBucket(projectId)
  if (!bucket) return doc
  bucket.meta = {
    ...bucket.meta,
    paymentDocIds: [doc.id, ...(bucket.meta.paymentDocIds ?? [])],
  }
  emit()
  return doc
}

/** Remove one 返利阶段文件 and drop its id from paymentDocIds. */
export function removePaymentDocument(projectId: string, documentId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const ids = bucket.meta.paymentDocIds ?? []
  if (!ids.includes(documentId)) return removeDemandDocument(projectId, documentId)
  bucket.meta = {
    ...bucket.meta,
    paymentDocIds: ids.filter((id) => id !== documentId),
  }
  return removeDemandDocument(projectId, documentId)
}

/** Remind the row's 商务 to反馈协议进度. */
export function remindAgreementCommerce(
  projectId: string,
  input: { rowId: string; terminal: string; commerce: string; agreementName: string },
): boolean {
  const bucket = writableBucket(projectId)
  const id = input.rowId.trim()
  const commerce = input.commerce.trim()
  if (!bucket || !id || !commerce) return false
  const count = (bucket.meta.agreementReminds?.[id] ?? 0) + 1
  bucket.meta = {
    ...bucket.meta,
    agreementReminds: { ...(bucket.meta.agreementReminds ?? {}), [id]: count },
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `邮件提醒：已通知${commerce}反馈${input.terminal}协议进度`, {
      related: input.agreementName,
      result: `第${count}次`,
      stageId: 'contract',
    }),
  )
  emit()
  return true
}

/** Ask one 商务 to conclude on a dealer and the terminals rolled up to that dealer. */
export function assignTerminalDealerTask(projectId: string, dealer: string, assignee: string) {
  const bucket = writableBucket(projectId)
  const name = assignee.trim()
  if (!bucket || !dealer.trim() || !name) return
  const current = terminalSnapshot(bucket)
  const tasks = current.tasks.filter((task) => task.dealer !== dealer)
  tasks.push({ dealer, assignee: name, status: '待反馈' })
  bucket.meta = { ...bucket.meta, terminalCheck: { ...current, tasks } }
  writeTerminalNote(projectId, `发布任务给${name}：请反馈${dealer}覆盖终端的检验与配送结论`)
  emit()
}

/** Record the 商务 conclusion against the assigned dealer. */
export function feedbackTerminalTask(projectId: string, dealer: string, note: string) {
  const bucket = writableBucket(projectId)
  const text = note.trim()
  if (!bucket || !text) return
  const current = terminalSnapshot(bucket)
  const task = current.tasks.find((item) => item.dealer === dealer)
  if (!task) return
  const tasks = current.tasks.map((item) =>
    item.dealer === dealer ? { ...item, status: '已反馈' as const, feedback: text } : item,
  )
  bucket.meta = { ...bucket.meta, terminalCheck: { ...current, tasks } }
  writeTerminalNote(projectId, `商务反馈：${task.assignee}确认${dealer}：${text}`)
  emit()
}

/** Attach a 沟通邮件 file under 配送关系 and note it on this node's timeline. */
export function addTerminalMail(projectId: string, file: File): boolean {
  const fileName = file.name.trim()
  const bucket = writableBucket(projectId)
  if (!bucket || !fileName) return false
  const current = terminalSnapshot(bucket)
  const next = {
    id: `${projectId}-mail-${bucket.seq + 1}`,
    name: fileName,
    url: URL.createObjectURL(file),
  }
  bucket.meta = {
    ...bucket.meta,
    terminalCheck: { ...current, mails: [...current.mails, next] },
  }
  bucket.seq += 1
  writeTerminalNote(projectId, `沟通邮件：${fileName}`)
  emit()
  return true
}

/** Remove one 沟通邮件 attachment. */
export function removeTerminalMail(projectId: string, fileId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const current = terminalSnapshot(bucket)
  const target = current.mails.find((item) => item.id === fileId)
  if (!target) return false
  if (target.url) URL.revokeObjectURL(target.url)
  bucket.meta = {
    ...bucket.meta,
    terminalCheck: { ...current, mails: current.mails.filter((item) => item.id !== fileId) },
  }
  emit()
  return true
}

/** Move to policy only after both terminal sections are fully confirmed. */
export function submitTerminalStage(
  projectId: string,
  keys: { terminals: string[]; distributions: string[] },
): { advanced: boolean } {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended) return { advanced: false }
  const terminalStage = project.stages.find((s) => s.id === 'terminal')
  if (!terminalStage || terminalStage.skipped || terminalStage.status === '已完成') {
    return { advanced: false }
  }
  void keys

  const role = getConcept05Role()
  const at = nowLabel()
  const moved = advancePast(
    project.stages,
    'terminal',
    { progressLabel: '已确认', owner: role.actorName },
    { pendingWith: '中央商务', owner: role.actorName },
  )
  const stages = moved.stages
  const nextStageId = moved.nextId ?? 'terminal'
  const updated: Project = {
    ...project,
    status: moved.nextId ? project.status : '已完成',
    currentStageId: nextStageId,
    pendingWith: moved.nextId ? '中央商务' : undefined,
    progress: progressFromStages(stages),
    nextStep: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: '终端验证已完成', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_completed', '终端验证与配送关系已确认', {
      related: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
      result: '已完成',
      stageId: 'terminal',
    }),
  )
  if (moved.nextId) pushActivity(
    projectId,
    nextActivity(projectId, 'stage_handed_off', `进入${getStage(nextStageId).name}`, {
      related: '终端验证已完成',
      result: '进行中',
      stageId: nextStageId,
    }),
  )
  removeDynamicWorkItemsForProjectStage(projectId, 'terminal')
  addDynamicWorkItem({
    id: `wi-policy-${projectId}`,
    kind: 'approaching',
    action: '准备政策及指标测算',
    projectId,
    projectName: updated.name,
    stageId: 'policy',
    why: '终端验证与配送关系已确认',
    deadline: '',
    dependency: '即将进入',
    roleId: 'demand_owner',
  })
  emit()
  return { advanced: true }
}

export type PolicyDocGroup = 'policy' | 'indicator' | 'table' | 'email'
export type ApprovalOwnerKey = string

export const DEFAULT_APPROVAL_OWNER_KEYS = ['owner1', 'owner2', 'owner3']

export function approvalOwnerTitle(key: string) {
  const index = Number(key.replace(/^owner/, ''))
  return Number.isFinite(index) && index > 0 ? `负责人 ${index}` : key
}

export function readApprovalOwnerKeys(keys: string[] | undefined) {
  return keys && keys.length > 0 ? keys : [...DEFAULT_APPROVAL_OWNER_KEYS]
}

export function nextApprovalOwnerKey(keys: string[]) {
  let index = 1
  while (keys.includes(`owner${index}`)) index += 1
  return `owner${index}`
}

export type PolicyDocFile = {
  id: string
  name: string
  url: string
  type: string
  fileType?: string
  sizeLabel?: string
}

function policyFileTypeFromName(name: string) {
  const ext = name.includes('.') ? name.split('.').pop()!.toUpperCase() : ''
  return ext || 'FILE'
}

function policyFileSizeLabel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const POLICY_DOC_LABEL: Record<PolicyDocGroup, string> = {
  policy: '政策文件',
  indicator: '指标文件',
  table: '表格上传',
  email: '邮件上传',
}


/** Add one file to 政策文件 or 指标文件. Timeline is written only on 确认. */
export function addPolicyFile(projectId: string, group: PolicyDocGroup, file: File): boolean {
  const fileName = file.name.trim()
  if (!fileName) return false
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const docs = bucket.meta.policyDocs ?? {}
  const current = docs[group] ?? []
  const next: PolicyDocFile = {
    id: `${projectId}-${group}-file-${bucket.seq + 1}-${current.length}`,
    name: fileName,
    url: URL.createObjectURL(file),
    type: file.type || 'application/octet-stream',
    fileType: policyFileTypeFromName(fileName),
    sizeLabel: policyFileSizeLabel(file.size),
  }
  bucket.meta = {
    ...bucket.meta,
    policyDocs: {
      ...docs,
      [group]: [...current, next],
    },
  }
  bucket.seq += 1
  emit()
  return true
}

/** Remove one uploaded file so that group can be uploaded again. */
export function removePolicyFile(projectId: string, group: PolicyDocGroup, fileId: string): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const docs = bucket.meta.policyDocs ?? {}
  const current = docs[group] ?? []
  const target = current.find((file) => file.id === fileId)
  if (!target) return false
  if (target.url) URL.revokeObjectURL(target.url)
  bucket.meta = {
    ...bucket.meta,
    policyDocs: {
      ...docs,
      [group]: current.filter((file) => file.id !== fileId),
    },
  }
  emit()
  return true
}

/** Add one attachment under 政策及指标审批 · 负责人 N. */
export function addApprovalOwnerFile(
  projectId: string,
  owner: ApprovalOwnerKey,
  file: File,
): boolean {
  const fileName = file.name.trim()
  if (!fileName) return false
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const docs = bucket.meta.approvalOwnerDocs ?? {}
  const current = docs[owner] ?? []
  const next: PolicyDocFile = {
    id: `${projectId}-${owner}-file-${bucket.seq + 1}-${current.length}`,
    name: fileName,
    url: URL.createObjectURL(file),
    type: file.type || 'application/octet-stream',
    fileType: policyFileTypeFromName(fileName),
    sizeLabel: policyFileSizeLabel(file.size),
  }
  bucket.meta = {
    ...bucket.meta,
    approvalOwnerDocs: {
      ...docs,
      [owner]: [...current, next],
    },
  }
  bucket.seq += 1
  emit()
  return true
}

/** Remove one 负责人 attachment. */
export function removeApprovalOwnerFile(
  projectId: string,
  owner: ApprovalOwnerKey,
  fileId: string,
): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const docs = bucket.meta.approvalOwnerDocs ?? {}
  const current = docs[owner] ?? []
  const target = current.find((file) => file.id === fileId)
  if (!target) return false
  if (target.url) URL.revokeObjectURL(target.url)
  bucket.meta = {
    ...bucket.meta,
    approvalOwnerDocs: {
      ...docs,
      [owner]: current.filter((file) => file.id !== fileId),
    },
  }
  emit()
  return true
}

/** Record one group's current attachments in this stage's timeline. */
export function confirmPolicyFiles(projectId: string, group: PolicyDocGroup): boolean {
  const bucket = writableBucket(projectId)
  if (!bucket) return false
  const names = (bucket.meta.policyDocs?.[group] ?? []).map((file) => file.name)
  if (names.length === 0) return false
  const confirmed = bucket.meta.policyDocsConfirmed?.[group] ?? []
  if (names.join('\n') === confirmed.join('\n')) return false
  bucket.meta = {
    ...bucket.meta,
    policyDocsConfirmed: {
      ...bucket.meta.policyDocsConfirmed,
      [group]: names,
    },
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'document_uploaded', `确认${POLICY_DOC_LABEL[group]}：${names.join('、')}`, {
      result: '已确认',
      stageId: 'policy',
    }),
  )
  emit()
  return true
}

/** Move to approval after the policy stage is submitted. */
export function submitPolicyStage(projectId: string): { advanced: boolean } {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || project.currentStageId !== 'policy') return { advanced: false }

  const role = getConcept05Role()
  const at = nowLabel()
  const moved = advancePast(
    project.stages,
    'policy',
    { progressLabel: '已提交', owner: role.actorName },
    { pendingWith: '中央商务', owner: role.actorName },
  )
  const stages = moved.stages
  const nextStageId = moved.nextId ?? 'policy'
  const updated: Project = {
    ...project,
    status: moved.nextId ? project.status : '已完成',
    currentStageId: nextStageId,
    pendingWith: moved.nextId ? '中央商务' : undefined,
    progress: progressFromStages(stages),
    nextStep: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: '政策及指标测算已提交', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  // Fresh approval round after 测算提交.
  bucket.meta = {
    ...bucket.meta,
    approvalPassed: false,
    approvalConclusion: undefined,
    policyApprovalConclusion: undefined,
    indicatorApprovalConclusion: undefined,
  }
  persistStageResults(projectId, bucket.meta)
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_completed', '政策及指标测算已提交', {
      related: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
      result: '已完成',
      stageId: 'policy',
    }),
  )
  if (moved.nextId) pushActivity(
    projectId,
    nextActivity(projectId, 'stage_handed_off', `进入${getStage(nextStageId).name}`, {
      related: '政策及指标测算已提交',
      result: '进行中',
      stageId: nextStageId,
    }),
  )
  removeDynamicWorkItemsForProjectStage(projectId, 'policy')
  addDynamicWorkItem({
    id: `wi-approval-${projectId}`,
    kind: 'approaching',
    action: '推进政策及指标审批',
    projectId,
    projectName: updated.name,
    stageId: 'approval',
    why: '政策及指标测算已提交',
    deadline: '',
    dependency: '即将进入',
    roleId: 'demand_owner',
  })
  emit()
  return { advanced: true }
}

function syncDualApprovalGate(meta: DemandProjectMeta): DemandProjectMeta {
  if (!meta.includeIndicatorCalc) return meta
  const bothPass =
    meta.policyApprovalConclusion === '通过' && meta.indicatorApprovalConclusion === '通过'
  const anyReturn =
    meta.policyApprovalConclusion === '退回' || meta.indicatorApprovalConclusion === '退回'
  return {
    ...meta,
    approvalPassed: bothPass,
    approvalConclusion: bothPass ? '通过' : anyReturn ? '退回' : undefined,
  }
}

/** Mark 通过 on the current approval stage. 提交审批 uses this choice. */
export function chooseApprovalPass(projectId: string): boolean {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || project.currentStageId !== 'approval') return false
  bucket.meta = { ...bucket.meta, approvalPassed: true, approvalConclusion: '通过' }
  persistStageResults(projectId, bucket.meta)
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `选择${approvalKind(bucket)}结论：通过`, {
      result: '通过',
      stageId: 'approval',
    }),
  )
  emit()
  return true
}

/** Dual-lane approval on 政策及指标审批 when includeIndicatorCalc is true. */
export function chooseApprovalLane(
  projectId: string,
  lane: 'policy' | 'indicator',
  conclusion: '通过' | '退回',
): boolean {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || project.currentStageId !== 'approval') return false
  const patch =
    lane === 'policy'
      ? { policyApprovalConclusion: conclusion }
      : { indicatorApprovalConclusion: conclusion }
  bucket.meta = syncDualApprovalGate({ ...bucket.meta, ...patch })
  persistStageResults(projectId, bucket.meta)
  pushActivity(
    projectId,
    nextActivity(
      projectId,
      'comment_added',
      `选择${lane === 'policy' ? '政策审批' : '指标审批'}结论：${conclusion}`,
      {
        result: conclusion,
        stageId: 'approval',
      },
    ),
  )
  emit()
  return true
}

function approvalKind(bucket: ProjectBucket): FlowApprovalType {
  if (bucket.meta.approvalType === '政策审批' || bucket.meta.approvalType === '指标审批') {
    return bucket.meta.approvalType
  }
  return (bucket.meta.policyDocs?.indicator?.length ?? 0) > 0 ? '指标审批' : '政策审批'
}

/** Reject the approval and send the project back to 政策及指标测算. */
export function returnApprovalToPolicy(projectId: string, note: string): boolean {
  const text = note.trim()
  if (!text) return false
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || project.currentStageId !== 'approval') return false

  const role = getConcept05Role()
  const at = nowLabel()
  const kind = approvalKind(bucket)
  const stages = project.stages.map((s) => {
    if (s.id === 'policy') {
      return {
        ...s,
        status: '进行中' as const,
        progressLabel: undefined,
        pendingWith: '中央商务' as const,
        dwellDays: 0,
      }
    }
    if (s.id === 'approval') {
      return {
        ...s,
        status: '已退回' as const,
        progressLabel: '已驳回',
        pendingWith: '中央商务' as const,
        dwellDays: 0,
      }
    }
    return s
  })
  const updated: Project = {
    ...project,
    currentStageId: 'policy',
    pendingWith: '中央商务',
    progress: progressFromStages(stages),
    nextStep: '修改政策及指标文件',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: `${kind}已驳回`, meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  bucket.meta = { ...bucket.meta, approvalPassed: false, approvalConclusion: '退回' }
  persistStageResults(projectId, bucket.meta)
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `驳回${kind}：${text}`, {
      result: '已驳回',
      stageId: 'approval',
    }),
  )
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', `审批驳回：${text}`, {
      result: '已退回',
      stageId: 'policy',
    }),
  )
  removeDynamicWorkItemsForProjectStage(projectId, 'approval')
  addDynamicWorkItem({
    id: `wi-policy-${projectId}`,
    kind: 'approaching',
    action: '修改政策及指标文件',
    projectId,
    projectName: updated.name,
    stageId: 'policy',
    why: `${kind}已驳回`,
    deadline: '',
    dependency: '审批驳回',
    roleId: 'demand_owner',
  })
  emit()
  return true
}

/** Move to 协议签署 after approval is passed and submitted. */
export function submitApprovalStage(
  projectId: string,
  options?: { missingOwners?: string[]; missingReason?: string },
): { advanced: boolean } {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || project.currentStageId !== 'approval') {
    return { advanced: false }
  }

  const role = getConcept05Role()
  const at = nowLabel()
  const kind = approvalKind(bucket)
  const missingOwners = (options?.missingOwners ?? []).filter(Boolean)
  const missingReason = options?.missingReason?.trim() ?? ''
  const moved = advancePast(
    project.stages,
    'approval',
    { progressLabel: '已通过', owner: role.actorName },
    { pendingWith: '中央商务', owner: role.actorName },
  )
  const stages = moved.stages
  const nextStageId = moved.nextId ?? 'approval'
  const updated: Project = {
    ...project,
    status: moved.nextId ? project.status : '已完成',
    currentStageId: nextStageId,
    pendingWith: moved.nextId ? '中央商务' : undefined,
    progress: progressFromStages(stages),
    nextStep: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: `${kind}已通过`, meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  // Keep conclusion so revisiting 政策及指标审批 still shows 通过.
  bucket.meta = {
    ...bucket.meta,
    approvalPassed: true,
    approvalConclusion: '通过',
    approvalMissingOwners: missingOwners.length ? missingOwners : undefined,
    approvalMissingOwnerReason: missingOwners.length ? missingReason || undefined : undefined,
  }
  persistStageResults(projectId, bucket.meta)
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  if (missingOwners.length) {
    pushActivity(
      projectId,
      nextActivity(projectId, 'stage_completed', '记录负责人未填写意见原因', {
        related: missingOwners.join('、'),
        result: missingReason || '未填写原因',
        stageId: 'approval',
      }),
    )
  }
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_completed', `通过${kind}`, {
      related: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
      result: '已通过',
      stageId: 'approval',
    }),
  )
  if (moved.nextId) pushActivity(
    projectId,
    nextActivity(projectId, 'stage_handed_off', `进入${getStage(nextStageId).name}`, {
      related: `${kind}已通过`,
      result: '进行中',
      stageId: nextStageId,
    }),
  )
  removeDynamicWorkItemsForProjectStage(projectId, 'approval')
  addDynamicWorkItem({
    id: `wi-contract-${projectId}`,
    kind: 'approaching',
    action: '推进协议签署',
    projectId,
    projectName: updated.name,
    stageId: 'contract',
    why: `${kind}已通过`,
    deadline: '',
    dependency: '即将进入',
    roleId: 'demand_owner',
  })
  emit()
  return { advanced: true }
}

/** Record one manual override reason on the agreement stage timeline. */
export function recordAgreementOverride(projectId: string, action: string) {
  const text = action.trim()
  if (!text || !writableBucket(projectId)) return
  pushActivity(
    projectId,
    nextActivity(projectId, 'comment_added', text, {
      related: '返回登记',
      stageId: 'contract',
    }),
  )
  emit()
}

/** Reject one row and keep the project on the current stage. */
export function rejectTerminalRecord(
  projectId: string,
  input: {
    group: 'terminal' | 'distribution'
    key: string
    action: string
    related: string
    note: string
  },
): boolean {
  const note = input.note.trim()
  if (!note) return false
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project) return false
  const current = bucket.meta.terminalCheck ?? {
    terminals: [...DEFAULT_CONFIRMED_TERMINALS],
    distributions: [],
  }
  const terminals = new Set(current.terminals)
  const distributions = new Set(current.distributions)
  const rejectedTerminals = new Set(current.rejectedTerminals ?? [])
  const rejectedDistributions = new Set(current.rejectedDistributions ?? [])
  const confirmed = input.group === 'terminal' ? terminals : distributions
  const rejected = input.group === 'terminal' ? rejectedTerminals : rejectedDistributions
  if (rejected.has(input.key)) return false
  confirmed.delete(input.key)
  rejected.add(input.key)
  bucket.meta = {
    ...bucket.meta,
    terminalCheck: {
      ...current,
      terminals: [...terminals],
      distributions: [...distributions],
      rejectedTerminals: [...rejectedTerminals],
      rejectedDistributions: [...rejectedDistributions],
    },
  }
  pushActivity(
    projectId,
    nextActivity(
      projectId,
      input.group === 'terminal' ? 'terminal_rejected' : 'distribution_rejected',
      `${input.action}：${note}`,
      { related: input.related, result: '已驳回', stageId: 'terminal' },
    ),
  )
  emit()
  return true
}

/** Move to 返利计算与支付 after 协议签署 is submitted. 仅超级管理员推进节点. */
export function submitContractStage(projectId: string): { advanced: boolean } {
  const bucket = writableBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || project.currentStageId !== 'contract') return { advanced: false }

  const role = getConcept05Role()
  // 王悦 / 蘑菇各有独立提交，不能用此函数推进整节点.
  if (role.id === 'regional_commerce' || role.id === 'readonly_admin') {
    return { advanced: false }
  }
  const contractStage = project.stages.find((s) => s.id === 'contract')
  if (!contractStage || contractStage.skipped || contractStage.status === '已完成') {
    return { advanced: false }
  }
  const at = nowLabel()
  const moved = advancePast(
    project.stages,
    'contract',
    { progressLabel: '已提交', owner: role.actorName },
    { pendingWith: '财务', owner: '财务' },
  )
  const stages = moved.stages
  const nextStageId = moved.nextId ?? 'contract'
  const updated: Project = {
    ...project,
    status: moved.nextId ? project.status : '已完成',
    currentStageId: nextStageId,
    pendingWith: moved.nextId ? '财务' : undefined,
    progress: progressFromStages(stages),
    nextStep: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: '协议签署已提交', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_completed', '协议签署已提交', {
      related: moved.nextId ? `进入${getStage(nextStageId).name}` : '后续节点已跳过',
      result: '已完成',
      stageId: 'contract',
    }),
  )
  if (moved.nextId) pushActivity(
    projectId,
    nextActivity(projectId, 'stage_handed_off', `进入${getStage(nextStageId).name}`, {
      related: '协议签署已提交',
      result: '进行中',
      stageId: nextStageId,
    }),
  )
  removeDynamicWorkItemsForProjectStage(projectId, 'contract')
  emit()
  return { advanced: true }
}

/** Close the project. Every stage becomes view-only. */
export function endProject(projectId: string): { ended: boolean } {
  const bucket = ensureBucket(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended) {
    return { ended: false }
  }
  const payment = project.stages.find((s) => s.id === 'payment')
  const paymentSkipped = Boolean(payment?.skipped)
  // Normal path: end on 返利计算与支付. Skip path: end from 协议签署 when payment is skipped.
  if (project.currentStageId !== 'payment' && !paymentSkipped) {
    return { ended: false }
  }

  const role = getConcept05Role()
  const at = nowLabel()
  const stages = project.stages.map((s) => {
    if (s.id === 'payment') {
      return {
        ...s,
        status: '已完成' as const,
        progressLabel: paymentSkipped ? '已跳过' : '项目结束',
        skipped: paymentSkipped ? true : s.skipped,
        pendingWith: undefined,
        owner: role.actorName,
      }
    }
    // 跳过返利时，在协议签署节点落下「项目结束」（覆盖王悦/蘑菇的「已提交」）.
    if (paymentSkipped && s.id === 'contract') {
      return {
        ...s,
        status: '已完成' as const,
        progressLabel: '项目结束',
        pendingWith: undefined,
        owner: role.actorName,
      }
    }
    return s
  })
  const updated: Project = {
    ...project,
    status: '已完成',
    currentStageId: paymentSkipped ? 'contract' : 'payment',
    pendingWith: undefined,
    progress: progressFromStages(stages),
    nextStep: '项目已结束',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: '项目结束', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.meta = { ...bucket.meta, ended: true }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)
  pushActivity(
    projectId,
    nextActivity(projectId, 'stage_completed', '项目结束', {
      result: '已结束',
      stageId: paymentSkipped ? 'contract' : 'payment',
    }),
  )
  emit()
  return { ended: true }
}

/** Record a 请求补充 note on the stage that sent it. */
export function requestStageSupplement(projectId: string, stageId: StageId, note: string) {
  const bucket = writableBucket(projectId)
  if (!bucket) return
  const text = note.trim()
  const role = getConcept05Role()
  const stageName = getStage(stageId).name
  pushActivity(
    projectId,
    nextActivity(projectId, 'info_requested', text ? `请求补充：${text}` : '请求补充', {
      result: '已发送',
      stageId,
    }),
  )
  pushConcept05Notification({
    id: `n-stage-comment-${projectId}-${stageId}-${Date.now()}`,
    type: 'COMMENT',
    projectId,
    stageId,
    title: `${stageName} · 阶段评论`,
    description: text
      ? `${role.actorName}：${text}`
      : `${role.actorName} 在${stageName}发送了请求补充`,
    createdAt: isoNow(),
    readAt: null,
    priority: 'high',
    target: { surface: 'workspace' },
    recipientId:
      role.id === 'demand_owner'
        ? CONCEPT05_ROLES.regional_commerce.actorId
        : CONCEPT05_ROLES.demand_owner.actorId,
  })
  emit()
}

/** Reject feasibility → return to demand for correction. */
export function rejectFeasibility(projectId: string, reason: string): Project | null {
  const trimmed = reason.trim()
  if (!trimmed) return null
  const bucket = buckets.get(projectId)
  const project = getConcept05Project(projectId)
  if (!bucket || !project || bucket.meta.ended) return null
  if (project.currentStageId !== 'feasibility') return null
  const role = getConcept05Role()
  const at = nowLabel()

  const stages = project.stages.map((s) => {
    if (s.id === 'feasibility') {
      return {
        ...s,
        status: '已退回' as const,
        progressLabel: '评估不通过',
        blocker: trimmed,
        pendingWith: undefined,
      }
    }
    if (s.id === 'demand') {
      return {
        ...s,
        status: '已退回' as const,
        progressLabel: '待补充',
        blocker: trimmed,
        pendingWith: role.actorName,
        owner: role.actorName,
      }
    }
    return s
  })

  const updated: Project = {
    ...project,
    currentStageId: 'demand',
    pendingWith: role.actorName,
    progress: progressFromStages(stages),
    nextStep: '按评估意见补充需求后重新提交',
    updatedAt: at,
    stages,
    recentActivity: [
      { title: '可行性评估不通过', meta: `${at} · ${role.actorName}` },
      ...project.recentActivity,
    ],
  }
  bucket.project = updated
  if (!bucket.createdInSession) projectOverrides.set(projectId, updated)

  pushActivity(
    projectId,
    nextActivity(projectId, 'feasibility_returned', '评估不通过', {
      related: trimmed,
      result: '已退回',
      stageId: 'feasibility',
    }),
  )

  removeDynamicWorkItemsForProjectStage(projectId, 'feasibility')
  addDynamicWorkItem({
    id: `wi-demand-fix-${projectId}`,
    kind: 'action',
    action: '按评估意见补充需求',
    projectId,
    projectName: updated.name,
    stageId: 'demand',
    why: `评估意见：${trimmed}`,
    deadline: '',
    dependency: '待我处理',
    roleId: 'demand_owner',
  })

  pushConcept05Notification({
    id: `n-feasibility-reject-${projectId}-${Date.now()}`,
    type: 'UPDATE',
    projectId,
    stageId: 'demand',
    title: '可行性评估不通过',
    description: `${updated.name}：${trimmed}`,
    createdAt: isoNow(),
    readAt: null,
    priority: 'high',
    target: { surface: 'workspace' },
    recipientId: role.actorId,
  })

  emit()
  return updated
}

export function useConcept05Projects(): Project[] {
  return useSyncExternalStore(subscribe, listConcept05Projects, listConcept05Projects)
}

export function useConcept05Project(id: string): Project | undefined {
  return useSyncExternalStore(
    subscribe,
    () => getConcept05Project(id),
    () => getConcept05Project(id),
  )
}

function demandBucketSnapshot(projectId: string) {
  const hit = bucketViewCache.get(projectId)
  if (hit) return hit
  // Ensure bucket exists so persisted 终端验证 / 审批 conclusions are readable.
  ensureBucket(projectId)
  const value = {
    meta: getDemandMeta(projectId),
    documents: getLiveDemandDocuments(projectId),
    activities: getLiveDemandActivities(projectId),
    createdInSession: isSessionCreatedProject(projectId),
  }
  bucketViewCache.set(projectId, value)
  return value
}

export function useDemandBucket(projectId: string) {
  return useSyncExternalStore(
    subscribe,
    () => demandBucketSnapshot(projectId),
    () => demandBucketSnapshot(projectId),
  )
}

// 我的工作 derives from session projects so refresh keeps pending nodes.
bindConcept05WorkItemSource({
  listProjects: listDemandOwnerPortfolioProjects,
  isEnded: isProjectEnded,
})
