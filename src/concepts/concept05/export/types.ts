import type { Project, StageId } from '@/data/types'

export type ExportEntryPoint = 'portfolio' | 'project' | 'stage'

export type ExportScopeKind =
  | 'all_projects'
  | 'filtered_projects'
  | 'single_project'
  | 'single_stage'

export type ExportFormat = 'xlsx' | 'zip'

export type ExportSectionId =
  | 'project_info'
  | 'lifecycle_stages'
  | 'stage_status_history'
  | 'activity_log'
  | 'approvals_handoffs'
  | 'comments'
  | 'document_index'
  | 'attachments'

export const EXPORT_SECTION_OPTIONS: Array<{ id: ExportSectionId; label: string }> = [
  { id: 'project_info', label: '项目信息' },
  { id: 'lifecycle_stages', label: '生命周期阶段' },
  { id: 'stage_status_history', label: '阶段状态 / 历史' },
  { id: 'activity_log', label: '活动日志' },
  { id: 'approvals_handoffs', label: '审批与交接记录' },
  { id: 'comments', label: '评论与回复' },
  { id: 'document_index', label: '文档索引' },
  { id: 'attachments', label: '可用附件（ZIP）' },
]

export const DEFAULT_EXPORT_SECTIONS: ExportSectionId[] = [
  'project_info',
  'lifecycle_stages',
  'stage_status_history',
  'activity_log',
  'approvals_handoffs',
  'comments',
  'document_index',
  'attachments',
]

export type ExportPermissions = {
  canView: boolean
  canDownload: boolean
  canExportMetadata: boolean
  canExportAttachments: boolean
}

export type ExportDialogInput = {
  entry: ExportEntryPoint
  /** Pre-resolved projects for this entry (filtered portfolio / single project). */
  projects: Project[]
  stageId?: StageId
  /** Optional label for empty-filter messaging. */
  filterSummary?: string
}

export type ExportActivityRow = {
  eventId: string
  projectId: string
  stageId: string
  eventType: string
  actor: string
  timestamp: string
  description: string
  relatedRecordId: string
  outcome: string
}

export type ExportDocumentRow = {
  documentId: string
  projectId: string
  stageId: string
  fileName: string
  fileType: string
  version: string
  uploadedBy: string
  uploadedAt: string
  downloadAvailability: 'available' | 'metadata_only' | 'restricted'
  confidentiality: 'none' | 'confidential'
  /** Present only when a real demo blob exists and export of attachments is allowed. */
  attachmentBody?: string
  attachmentFileName?: string
}

export type ExportBundle = {
  exportId: string
  exportedAt: string
  exportedBy: string
  scope: ExportScopeKind
  stageId?: StageId
  projectIds: string[]
  selectedSections: ExportSectionId[]
  formatVersion: string
  isPrototypeDemoData: true
  projects: Array<Record<string, string | number>>
  stages: Array<Record<string, string | number>>
  stageHistory: Array<Record<string, string | number>>
  activities: ExportActivityRow[]
  approvalsHandoffs: ExportActivityRow[]
  comments: Array<Record<string, string | number | boolean>>
  documents: ExportDocumentRow[]
  recordCounts: {
    projects: number
    stages: number
    activities: number
    approvalsHandoffs: number
    comments: number
    documents: number
  }
  attachmentCounts: {
    included: number
    missing: number
    restricted: number
  }
  missingAttachments: Array<{ documentId: string; fileName: string; reason: string }>
}
