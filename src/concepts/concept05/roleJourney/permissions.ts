import type { Project, StageId } from '@/data/types'
import { isProjectEnded } from './projectStore'
import { REGIONAL_COMMERCE_NAME } from './roles'
import { getConcept05Role } from './roleStore'
import { isMyOwnedStage } from './stageOwnership'

/** 超级管理员 · 商务中央. */
export function isCentralCommerceRole() {
  return getConcept05Role().id === 'demand_owner'
}

/** 王悦 · 区域商务. */
export function isRegionalCommerceRole() {
  return getConcept05Role().id === 'regional_commerce'
}

/** 蘑菇 · 只读管理员（页面同超级管理员，默认不可编辑）. */
export function isReadonlyAdminRole() {
  return getConcept05Role().id === 'readonly_admin'
}

/** Home and portfolio use Steven's project set (session projects only). */
export function sharesStevenPortfolio() {
  const id = getConcept05Role().id
  return id === 'demand_owner' || id === 'regional_commerce' || id === 'readonly_admin'
}

/** Stages where 王悦 may act like Steven (policy / approval edits). 蘑菇 excluded. */
export function canActAsWorkflowOwner() {
  const id = getConcept05Role().id
  return id === 'demand_owner' || id === 'regional_commerce'
}

/** 协议签署：超级管理员 / 蘑菇 / 王悦 可改协议阶段. */
export function canEditAgreementStage() {
  const id = getConcept05Role().id
  return id === 'demand_owner' || id === 'readonly_admin' || id === 'regional_commerce'
}

/** 协议签署页「提交」：超级管理员 / 蘑菇 / 王悦. */
export function canSubmitContractStage() {
  const id = getConcept05Role().id
  return id === 'demand_owner' || id === 'readonly_admin' || id === 'regional_commerce'
}

export function regionalCommerceActorName() {
  return REGIONAL_COMMERCE_NAME
}

/** 商务不可点开政策测算 / 审批节点（进度条仍可见）. */
export function concept05CanOpenStage(stageId: StageId): boolean {
  const role = getConcept05Role()
  if (role.id === 'regional_commerce' && (stageId === 'policy' || stageId === 'approval')) {
    return false
  }
  return true
}

/** Stage access from current role + stage assignment + status — not role name alone. */
export function concept05StageAccess(
  project: Project,
  stageId: StageId,
): 'edit' | 'view' {
  if (isProjectEnded(project.id)) return 'view'
  const role = getConcept05Role()
  const stage = project.stages.find((s) => s.id === stageId)
  if (!stage) return 'view'
  if (stage.status === '已完成') return 'view'

  if (role.id === 'demand_owner' && (stageId === 'demand' || stageId === 'feasibility')) {
    return isMyOwnedStage(stageId, project) ? 'edit' : 'view'
  }

  if (role.id === 'regional_commerce') {
    // 商务不可进入政策测算 / 审批节点（进度条可见，节点不可点开）.
    if (stageId === 'policy' || stageId === 'approval') {
      return 'view'
    }
    if (
      stageId === 'demand' ||
      stageId === 'feasibility' ||
      stageId === 'payment'
    ) {
      return 'view'
    }
    if (stageId === 'terminal' || stageId === 'contract') return 'edit'
  }

  if (role.id === 'agreement_owner' && stageId === 'contract') {
    return 'edit'
  }

  return 'view'
}

/** Demand WORK MODE: demand owner + assigned + not completed. */
export function isDemandWorkMode(project: Project): boolean {
  if (isProjectEnded(project.id)) return false
  const role = getConcept05Role()
  if (role.id !== 'demand_owner') return false
  const demand = project.stages.find((s) => s.id === 'demand')
  if (!demand || demand.status === '已完成') return false
  return concept05StageAccess(project, 'demand') === 'edit'
}

/** Feasibility WORK MODE for Steven Li (second stage responsibility). */
export function isFeasibilityWorkMode(project: Project): boolean {
  if (isProjectEnded(project.id)) return false
  const role = getConcept05Role()
  if (role.id !== 'demand_owner') return false
  if (project.currentStageId !== 'feasibility') return false
  const stage = project.stages.find((s) => s.id === 'feasibility')
  if (!stage || stage.status === '已完成') return false
  return concept05StageAccess(project, 'feasibility') === 'edit'
}

/** Demo: Steven Li may both submit and confirm when assigned to the demand stage. */
export function canConfirmDemand(project: Project): boolean {
  if (isProjectEnded(project.id)) return false
  const role = getConcept05Role()
  if (role.id !== 'demand_owner') return false
  const demand = project.stages.find((s) => s.id === 'demand')
  if (!demand) return false
  return demand.status === '待审批' && isMyOwnedStage('demand', project)
}

export function canCreateConcept05Project(): boolean {
  return getConcept05Role().canCreateProject
}

/**
 * Deadline / due-date framing is for agreement-owner flows only.
 * Steven Li (demand_owner) — no deadline concept in Concept 05 UI.
 */
export function concept05ShowsDeadlines(): boolean {
  return getConcept05Role().id === 'agreement_owner'
}
