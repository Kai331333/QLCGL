import { useSyncExternalStore } from 'react'
import {
  MY_FOCUS_APPROACHING,
  MY_FOCUS_MINE,
  MY_FOCUS_WAITING,
  type WorkItem,
} from '@/data/workItems'
import { getStage } from '@/data/stages'
import type { Project, StageId } from '@/data/types'
import type { Concept05RoleId } from './roles'
import { getConcept05RoleId, onConcept05RoleChange } from './roleStore'

export type Concept05WorkItem = WorkItem & {
  roleId: Concept05RoleId
}

const dynamicItems: Concept05WorkItem[] = []
const listeners = new Set<() => void>()
let cacheToken = 0
const snapshotCache = new Map<string, { token: number; roleId: string; items: WorkItem[] }>()
let summaryCache: { token: number; roleId: string; value: ReturnType<typeof computeSummary> } | null =
  null

type WorkItemProjectSource = {
  listProjects: () => Project[]
  isEnded: (projectId: string) => boolean
}

let projectSource: WorkItemProjectSource | null = null

/** Steven drives every open node; 王悦 only 终端筛选及验证 / 协议签署. */
const STEVEN_MINE_STAGES: StageId[] = [
  'demand',
  'feasibility',
  'terminal',
  'policy',
  'approval',
  'contract',
  'payment',
]
const WANGYUE_MINE_STAGES: StageId[] = ['terminal', 'contract']

function emit() {
  cacheToken += 1
  listeners.forEach((l) => l())
}

onConcept05RoleChange(() => {
  emit()
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Wired from projectStore so 我的工作 survives refresh from live projects. */
export function bindConcept05WorkItemSource(source: WorkItemProjectSource) {
  projectSource = source
  emit()
}

/** Call whenever session projects change. */
export function notifyConcept05WorkItemsChanged() {
  emit()
}

export function addDynamicWorkItem(item: Concept05WorkItem) {
  // Drop logical duplicates (same project + stage + action + role, different id).
  for (let i = dynamicItems.length - 1; i >= 0; i--) {
    const w = dynamicItems[i]
    if (
      w.id !== item.id &&
      w.projectId === item.projectId &&
      w.stageId === item.stageId &&
      w.action === item.action &&
      w.roleId === item.roleId
    ) {
      dynamicItems.splice(i, 1)
    }
  }
  const idx = dynamicItems.findIndex((w) => w.id === item.id)
  if (idx >= 0) dynamicItems[idx] = item
  else dynamicItems.unshift(item)
  emit()
}

export function removeDynamicWorkItemsForProjectStage(projectId: string, stageId: StageId) {
  let changed = false
  for (let i = dynamicItems.length - 1; i >= 0; i--) {
    if (dynamicItems[i].projectId === projectId && dynamicItems[i].stageId === stageId) {
      dynamicItems.splice(i, 1)
      changed = true
    }
  }
  if (changed) emit()
}

export function clearAllDynamicWorkItems() {
  if (dynamicItems.length === 0) return
  dynamicItems.length = 0
  emit()
}

function seedForAgreement(kind: WorkItem['kind']): WorkItem[] {
  if (kind === 'waiting') return MY_FOCUS_WAITING
  if (kind === 'approaching') return MY_FOCUS_APPROACHING
  return MY_FOCUS_MINE
}

function dedupeWorkItems(items: WorkItem[]): WorkItem[] {
  const seen = new Set<string>()
  const out: WorkItem[] = []
  for (const item of items) {
    const key = `${item.projectId}|${item.stageId}|${item.action}|${item.kind}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

function actionForStage(stageId: StageId, roleId: Concept05RoleId): string {
  if (roleId === 'regional_commerce') {
    if (stageId === 'terminal') return '反馈终端筛选及验证结果'
    if (stageId === 'contract') return '更新协议签署阶段'
  }
  switch (stageId) {
    case 'demand':
      return '完善并提交需求确认'
    case 'feasibility':
      return '评估需求'
    case 'terminal':
      return '推进终端筛选及验证'
    case 'policy':
      return '推进政策及指标测算'
    case 'approval':
      return '推进政策及指标审批'
    case 'contract':
      return '推进协议签署'
    case 'payment':
      return '推进返利计算与支付'
    default:
      return `推进${getStage(stageId).name}`
  }
}

/** Durable 待我处理 rows from current project stage (survives refresh). */
function deriveMineFromProjects(roleId: Concept05RoleId): WorkItem[] {
  if (
    roleId !== 'demand_owner' &&
    roleId !== 'regional_commerce' &&
    roleId !== 'readonly_admin'
  ) {
    return []
  }
  if (!projectSource) return []
  const allowed = roleId === 'regional_commerce' ? WANGYUE_MINE_STAGES : STEVEN_MINE_STAGES
  const out: WorkItem[] = []
  for (const project of projectSource.listProjects()) {
    if (projectSource.isEnded(project.id) || project.status === '已完成') continue
    const stageId = project.currentStageId
    if (!allowed.includes(stageId)) continue
    const stage = project.stages.find((item) => item.id === stageId)
    if (!stage || stage.skipped || stage.status === '已完成') continue
    const stageName = getStage(stageId).name
    out.push({
      id: `wi-derived-${roleId}-${stageId}-${project.id}`,
      kind: 'action',
      action: actionForStage(stageId, roleId),
      projectId: project.id,
      projectName: project.name,
      stageId,
      why: `${project.name} 当前处于${stageName}，待处理`,
      deadline: '',
      dependency: '待我处理',
    })
  }
  return out
}

function computeItems(filter: 'mine' | 'waiting' | 'approaching'): WorkItem[] {
  const currentRoleId = getConcept05RoleId()

  // 超级管理员 / 蘑菇 / 王悦: 待我处理 always derived from live session projects.
  if (
    filter === 'mine' &&
    (currentRoleId === 'demand_owner' ||
      currentRoleId === 'regional_commerce' ||
      currentRoleId === 'readonly_admin')
  ) {
    return dedupeWorkItems(deriveMineFromProjects(currentRoleId))
  }

  const roleId =
    currentRoleId === 'regional_commerce' || currentRoleId === 'readonly_admin'
      ? 'demand_owner'
      : currentRoleId
  const kind: WorkItem['kind'] =
    filter === 'waiting' ? 'waiting' : filter === 'approaching' ? 'approaching' : 'action'

  const dynamic = dynamicItems.filter((w) => w.roleId === roleId && w.kind === kind)

  if (currentRoleId === 'agreement_owner') {
    return dedupeWorkItems([...dynamic, ...seedForAgreement(kind)])
  }

  return dedupeWorkItems(dynamic)
}

function computeSummary() {
  return {
    mine: computeItems('mine').length,
    waitingOthers: computeItems('waiting').length,
    approaching: computeItems('approaching').length,
  }
}

export function getConcept05WorkItems(filter: 'mine' | 'waiting' | 'approaching'): WorkItem[] {
  const roleId = getConcept05RoleId()
  const hit = snapshotCache.get(filter)
  if (hit && hit.token === cacheToken && hit.roleId === roleId) return hit.items
  const items = computeItems(filter)
  snapshotCache.set(filter, { token: cacheToken, roleId, items })
  return items
}

export function getConcept05WorkSummary() {
  const roleId = getConcept05RoleId()
  if (summaryCache && summaryCache.token === cacheToken && summaryCache.roleId === roleId) {
    return summaryCache.value
  }
  const value = computeSummary()
  summaryCache = { token: cacheToken, roleId, value }
  return value
}

export function findConcept05WorkItem(id: string): WorkItem | undefined {
  const fromLists = [
    ...getConcept05WorkItems('mine'),
    ...getConcept05WorkItems('waiting'),
    ...getConcept05WorkItems('approaching'),
  ].find((w) => w.id === id)
  if (fromLists) return fromLists
  const currentRoleId = getConcept05RoleId()
  const roleId =
    currentRoleId === 'regional_commerce' || currentRoleId === 'readonly_admin'
      ? 'demand_owner'
      : currentRoleId
  const dyn = dynamicItems.find((w) => w.id === id && w.roleId === roleId)
  if (dyn) return dyn
  if (currentRoleId !== 'agreement_owner') return undefined
  return [...MY_FOCUS_MINE, ...MY_FOCUS_WAITING, ...MY_FOCUS_APPROACHING].find((w) => w.id === id)
}

export function useConcept05WorkItems(filter: 'mine' | 'waiting' | 'approaching'): WorkItem[] {
  return useSyncExternalStore(
    subscribe,
    () => getConcept05WorkItems(filter),
    () => getConcept05WorkItems(filter),
  )
}

export function useConcept05WorkSummary() {
  return useSyncExternalStore(
    subscribe,
    getConcept05WorkSummary,
    getConcept05WorkSummary,
  )
}

/** Also re-subscribe when role changes — callers should depend on role separately. */
export function subscribeConcept05WorkItems(listener: () => void) {
  return subscribe(listener)
}
