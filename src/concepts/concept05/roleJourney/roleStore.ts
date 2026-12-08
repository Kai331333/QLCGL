import { useSyncExternalStore } from 'react'
import {
  CONCEPT05_ROLE_LIST,
  CONCEPT05_ROLES,
  type Concept05Role,
  type Concept05RoleId,
} from './roles'

/** Default persona: Steven Li (demand + feasibility). */
let currentRoleId: Concept05RoleId = 'demand_owner'
const listeners = new Set<() => void>()
const roleChangeListeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Side stores (My Work / notifications) subscribe without circular imports. */
export function onConcept05RoleChange(listener: () => void) {
  roleChangeListeners.add(listener)
  return () => {
    roleChangeListeners.delete(listener)
  }
}

export function getConcept05Role(): Concept05Role {
  if (!CONCEPT05_ROLE_LIST.some((role) => role.id === currentRoleId)) {
    currentRoleId = CONCEPT05_ROLE_LIST[0]?.id ?? 'demand_owner'
  }
  return CONCEPT05_ROLES[currentRoleId]
}

export function getConcept05RoleId(): Concept05RoleId {
  return currentRoleId
}

export function setConcept05Role(id: Concept05RoleId) {
  if (currentRoleId === id) return
  currentRoleId = id
  emit()
  roleChangeListeners.forEach((l) => l())
}

export function useConcept05Role(): Concept05Role {
  return useSyncExternalStore(subscribe, getConcept05Role, getConcept05Role)
}
