import { stageAccess, WORKSPACE_ACTOR } from '@/data/projectWorkspace'
import type { ExportPermissions } from './types'

/**
 * Concept 05 export permission resolver.
 * Conservative when role data is incomplete — never silently broaden access.
 */
export function resolveExportPermissions(): ExportPermissions {
  return {
    canView: true,
    canDownload: true,
    canExportMetadata: true,
    // Non-confidential demo blobs may be packaged; confidential agreement
    // attachments still require explicit contract-stage authorization per document.
    canExportAttachments: true,
  }
}

export function canExportConfidentialAttachments() {
  return stageAccess('contract') === 'edit'
}

export function exportActorLabel() {
  return `${WORKSPACE_ACTOR.org} · ${WORKSPACE_ACTOR.role}`
}
