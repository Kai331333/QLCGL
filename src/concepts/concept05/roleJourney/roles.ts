import type { StageId } from '@/data/types'

/** Concept 05 demo personas — session-local, isolated from C01–04. */
export type Concept05RoleId =
  | 'agreement_owner'
  | 'demand_owner'
  | 'regional_commerce'
  | 'readonly_admin'

export type Concept05Role = {
  id: Concept05RoleId
  title: string
  org: string
  actorId: string
  actorName: string
  /** Stage this persona is primarily responsible for. */
  primaryStageId: StageId
  /** All stages this persona owns / reviews (multi-stage support). */
  ownedStageIds: StageId[]
  canCreateProject: boolean
}

/** Demo 商务姓名 used to filter terminal / agreement / indicator rows. */
export const REGIONAL_COMMERCE_NAME = '王悦'

export const CONCEPT05_ROLES: Record<Concept05RoleId, Concept05Role> = {
  agreement_owner: {
    id: 'agreement_owner',
    title: '协议签署负责人',
    org: '商务中央',
    actorId: 'actor-agreement-owner',
    actorName: '陈可',
    primaryStageId: 'contract',
    ownedStageIds: ['contract'],
    canCreateProject: false,
  },
  demand_owner: {
    id: 'demand_owner',
    /** 管理员 · 商务中央 — demand initiation + feasibility. */
    title: '管理员',
    org: '商务中央',
    actorId: 'actor-demand-owner',
    actorName: '管理员',
    primaryStageId: 'demand',
    ownedStageIds: ['demand', 'feasibility'],
    canCreateProject: true,
  },
  regional_commerce: {
    id: 'regional_commerce',
    title: '区域商务',
    org: '华东商务',
    actorId: 'actor-wangyue',
    actorName: REGIONAL_COMMERCE_NAME,
    primaryStageId: 'terminal',
    ownedStageIds: ['terminal', 'policy', 'approval', 'contract'],
    canCreateProject: false,
  },
  readonly_admin: {
    id: 'readonly_admin',
    /** 蘑菇 — same pages as 超级管理员, view-only except 协议签署 stage + submit. */
    title: '只读管理员',
    org: '商务中央',
    actorId: 'actor-mogu',
    actorName: '蘑菇',
    primaryStageId: 'demand',
    ownedStageIds: ['demand', 'feasibility', 'terminal', 'policy', 'approval', 'contract', 'payment'],
    canCreateProject: false,
  },
}

/** Switchable personas in the Concept 05 header / sidebar. */
export const CONCEPT05_ROLE_LIST: Concept05Role[] = [
  CONCEPT05_ROLES.demand_owner,
  CONCEPT05_ROLES.regional_commerce,
  CONCEPT05_ROLES.readonly_admin,
]

/**
 * Downstream owner after demand → feasibility handoff.
 * Steven Li retains feasibility as a second responsibility (same user).
 */
export const FEASIBILITY_HANDOFF_OWNER = CONCEPT05_ROLES.demand_owner
