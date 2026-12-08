import type { ExportFormat, ExportScopeKind, ExportSectionId } from './types'

export type ExportAuditEvent = {
  type: 'export_generated'
  exportId: string
  actor: string
  timestamp: string
  scope: ExportScopeKind
  format: ExportFormat
  selectedSections: ExportSectionId[]
}

const events: ExportAuditEvent[] = []
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

export function recordExportGenerated(event: Omit<ExportAuditEvent, 'type'>) {
  events.unshift({ type: 'export_generated', ...event })
  if (events.length > 100) events.length = 100
  emit()
}

export function listExportAuditEvents() {
  return [...events]
}

export function subscribeExportAudit(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
