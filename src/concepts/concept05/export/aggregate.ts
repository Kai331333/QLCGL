import { getStage } from '@/data/stages'
import { getStageActivities, getStageOutcomeSummary } from '@/data/stageActivity'
import { getAgreementWorkspace } from '@/data/projectWorkspace'
import { STAGE_IDS, type Project, type StageId } from '@/data/types'
import {
  getDemandPilotDocuments,
  getDemandPilotSeedActivities,
  mergeDemandActivities,
} from '@/concepts/concept05/workspace/demandPilot/demandPilotData'
import { getDemandPilotSnapshot } from '@/concepts/concept05/workspace/demandPilot/demandPilotStore'
import {
  canExportConfidentialAttachments,
  exportActorLabel,
  resolveExportPermissions,
} from './permissions'
import type {
  ExportActivityRow,
  ExportBundle,
  ExportDocumentRow,
  ExportScopeKind,
  ExportSectionId,
} from './types'

function newExportId() {
  const t = Date.now().toString(36)
  const r = Math.random().toString(36).slice(2, 8)
  return `c05-export-${t}-${r}`
}

function stagesForScope(project: Project, scope: ExportScopeKind, stageId?: StageId) {
  if (scope === 'single_stage' && stageId) {
    return project.stages.filter((s) => s.id === stageId)
  }
  return project.stages
}

function collectActivities(
  project: Project,
  stageIds: StageId[],
): ExportActivityRow[] {
  const rows: ExportActivityRow[] = []
  for (const stageId of stageIds) {
    const stage = project.stages.find((s) => s.id === stageId)
    if (!stage) continue

    if (stageId === 'demand') {
      const pilot = getDemandPilotSnapshot(project.id)
      const base = getStageActivities(project.id, stageId, stage.status)
      const merged = mergeDemandActivities(project.id, base, pilot.activities)
      // Prefer pilot seed when base is empty-ish — merge already combines.
      const withSeed =
        merged.length > 0 ? merged : getDemandPilotSeedActivities(project.id)
      for (const a of withSeed) {
        rows.push({
          eventId: a.id,
          projectId: project.id,
          stageId,
          eventType: a.kind,
          actor: a.actor,
          timestamp: a.timestamp,
          description: a.action,
          relatedRecordId: a.related ?? '',
          outcome: a.result ?? '',
        })
      }
      continue
    }

    const acts = getStageActivities(project.id, stageId, stage.status)
    for (const a of acts) {
      rows.push({
        eventId: a.id,
        projectId: a.projectId,
        stageId: a.stageId,
        eventType: a.category ?? a.action,
        actor: a.actor,
        timestamp: a.timestamp,
        description: a.action,
        relatedRecordId: a.relatedRecord ?? '',
        outcome: a.outcome ?? '',
      })
    }
  }
  return rows
}

function isHandoffOrApproval(row: ExportActivityRow) {
  const t = `${row.eventType} ${row.description} ${row.outcome}`.toLowerCase()
  return (
    row.eventType.includes('hand') ||
    row.eventType.includes('approv') ||
    row.eventType === 'stage_handed_off' ||
    row.eventType === 'stage_completed' ||
    /交接|审批|确认完成|签署完成/.test(t)
  )
}

function collectComments(project: Project, stageIds: StageId[]) {
  const rows: Array<Record<string, string | number | boolean>> = []
  if (!stageIds.includes('demand')) return rows
  const pilot = getDemandPilotSnapshot(project.id)
  for (const c of pilot.comments) {
    rows.push({
      commentId: c.id,
      projectId: c.projectId,
      stageId: c.stageId,
      parentId: c.parentId ?? '',
      authorId: c.authorId,
      authorName: c.authorName,
      body: c.body,
      mentionIds: c.mentionIds.join(';'),
      createdAt: c.createdAt,
      isReply: !!c.parentId,
    })
  }
  return rows
}

function collectDocuments(
  project: Project,
  stageIds: StageId[],
  canExportAttachments: boolean,
): ExportDocumentRow[] {
  const rows: ExportDocumentRow[] = []
  const confidentialOk = canExportConfidentialAttachments()

  if (stageIds.includes('demand')) {
    for (const doc of getDemandPilotDocuments(project.id)) {
      const hasBlob = !!(doc.hasDemoContent && doc.demoBody)
      let downloadAvailability: ExportDocumentRow['downloadAvailability'] = 'metadata_only'
      let attachmentBody: string | undefined
      let attachmentFileName: string | undefined

      if (hasBlob && canExportAttachments) {
        downloadAvailability = 'available'
        attachmentBody = doc.demoBody
        attachmentFileName = doc.name.replace(/\.\w+$/, '') + '.txt'
      } else if (hasBlob && !canExportAttachments) {
        downloadAvailability = 'restricted'
      }

      rows.push({
        documentId: doc.id,
        projectId: project.id,
        stageId: 'demand',
        fileName: doc.name,
        fileType: doc.fileType,
        version: doc.version,
        uploadedBy: doc.uploadedBy,
        uploadedAt: doc.uploadedAt,
        downloadAvailability,
        confidentiality: 'none',
        attachmentBody,
        attachmentFileName,
      })
    }
  }

  if (stageIds.includes('contract')) {
    const agreement = getAgreementWorkspace(project.id)
    for (const v of agreement.versions) {
      // Confidential — never invent binaries; metadata only when authorized, else restricted.
      rows.push({
        documentId: `${project.id}-contract-${v.id}`,
        projectId: project.id,
        stageId: 'contract',
        fileName: `${v.name}.docx`,
        fileType: 'DOCX',
        version: v.version,
        uploadedBy: v.uploader,
        uploadedAt: v.updatedAt,
        downloadAvailability: confidentialOk ? 'metadata_only' : 'restricted',
        confidentiality: 'confidential',
      })
    }
  }

  return rows
}

export function defaultScopeForEntry(
  entry: 'portfolio' | 'project' | 'stage',
  projectCount: number,
): ExportScopeKind {
  if (entry === 'stage') return 'single_stage'
  if (entry === 'project') return 'single_project'
  return projectCount > 0 ? 'filtered_projects' : 'all_projects'
}

export function aggregateExportBundle(input: {
  scope: ExportScopeKind
  projects: Project[]
  stageId?: StageId
  selectedSections: ExportSectionId[]
}): ExportBundle {
  const permissions = resolveExportPermissions()
  if (!permissions.canExportMetadata) {
    throw new Error('当前角色无权导出元数据')
  }

  const projects = input.projects
  const selected = new Set(input.selectedSections)
  const projectRows: ExportBundle['projects'] = []
  const stageRows: ExportBundle['stages'] = []
  const historyRows: ExportBundle['stageHistory'] = []
  let activities: ExportActivityRow[] = []
  let comments: ExportBundle['comments'] = []
  let documents: ExportDocumentRow[] = []

  for (const project of projects) {
    const stageSlice = stagesForScope(project, input.scope, input.stageId)
    const stageIds = stageSlice.map((s) => s.id)

    if (selected.has('project_info')) {
      projectRows.push({
        projectId: project.id,
        name: project.name,
        region: project.region,
        owner: project.owner,
        status: project.status,
        progress: project.progress,
        currentStageId: project.currentStageId,
        pendingWith: project.pendingWith,
        deadline: project.deadline,
        updatedAt: project.updatedAt,
        year: project.year,
      })
    }

    for (const stage of stageSlice) {
      const meta = getStage(stage.id)
      if (selected.has('lifecycle_stages')) {
        stageRows.push({
          projectId: project.id,
          stageId: stage.id,
          stageName: meta.name,
          status: stage.status,
          owner: stage.owner ?? '',
          pendingWith: stage.pendingWith ?? '',
          progressLabel: stage.progressLabel ?? '',
          deadline: stage.deadline ?? '',
          dwellDays: stage.dwellDays ?? '',
          blocker: stage.blocker ?? '',
        })
      }
      if (selected.has('stage_status_history')) {
        const outcome = getStageOutcomeSummary(project.id, stage.id, stage)
        historyRows.push({
          projectId: project.id,
          stageId: stage.id,
          stageName: meta.name,
          status: stage.status,
          outcome: outcome?.outcome ?? '',
          completedAt: outcome?.completedAt ?? '',
          completedBy: outcome?.completedBy ?? '',
          notes: stage.notes ?? '',
        })
      }
    }

    if (selected.has('activity_log') || selected.has('approvals_handoffs')) {
      activities = activities.concat(collectActivities(project, stageIds))
    }
    if (selected.has('comments')) {
      comments = comments.concat(collectComments(project, stageIds))
    }
    if (selected.has('document_index') || selected.has('attachments')) {
      documents = documents.concat(
        collectDocuments(project, stageIds, permissions.canExportAttachments),
      )
    }
  }

  // Stage scope must not include unrelated stages (already filtered) — also drop stray activities.
  if (input.scope === 'single_stage' && input.stageId) {
    activities = activities.filter((a) => a.stageId === input.stageId)
    comments = comments.filter((c) => c.stageId === input.stageId)
    documents = documents.filter((d) => d.stageId === input.stageId)
  }

  const approvals = selected.has('approvals_handoffs')
    ? activities.filter(isHandoffOrApproval)
    : []
  const activityOut = selected.has('activity_log') ? activities : []

  const included = documents.filter((d) => d.downloadAvailability === 'available' && d.attachmentBody)
  const missing = documents.filter((d) => d.downloadAvailability === 'metadata_only')
  const restricted = documents.filter((d) => d.downloadAvailability === 'restricted')

  return {
    exportId: newExportId(),
    exportedAt: new Date().toISOString(),
    exportedBy: exportActorLabel(),
    scope: input.scope,
    stageId: input.stageId,
    projectIds: projects.map((p) => p.id),
    selectedSections: [...input.selectedSections],
    formatVersion: 'c05-export-1.0',
    isPrototypeDemoData: true,
    projects: projectRows,
    stages: stageRows,
    stageHistory: historyRows,
    activities: activityOut,
    approvalsHandoffs: approvals,
    comments,
    documents: selected.has('document_index') || selected.has('attachments') ? documents : [],
    recordCounts: {
      projects: projectRows.length || projects.length,
      stages: stageRows.length || projects.reduce((n, p) => n + stagesForScope(p, input.scope, input.stageId).length, 0),
      activities: activityOut.length,
      approvalsHandoffs: approvals.length,
      comments: comments.length,
      documents: documents.length,
    },
    attachmentCounts: {
      included: included.length,
      missing: missing.length,
      restricted: restricted.length,
    },
    missingAttachments: [
      ...missing.map((d) => ({
        documentId: d.documentId,
        fileName: d.fileName,
        reason: '仅有元数据，无可用附件二进制',
      })),
      ...restricted.map((d) => ({
        documentId: d.documentId,
        fileName: d.fileName,
        reason:
          d.confidentiality === 'confidential'
            ? '机密协议文档：当前角色无权导出附件'
            : '当前角色无权导出附件',
      })),
    ],
  }
}

/** Summary counts for dialog preview (lightweight). */
export function previewExportCounts(input: {
  scope: ExportScopeKind
  projects: Project[]
  stageId?: StageId
}) {
  let stages = 0
  let records = 0
  let files = 0
  for (const project of input.projects) {
    const slice = stagesForScope(project, input.scope, input.stageId)
    stages += slice.length
    const stageIds = slice.map((s) => s.id) as StageId[]
    records += collectActivities(project, stageIds).length
    records += collectComments(project, stageIds).length
    files += collectDocuments(project, stageIds, false).length
  }
  return {
    projectCount: input.projects.length,
    stageCount: stages,
    recordCount: records,
    fileCount: files,
  }
}

export function allConcept05StageIds() {
  return [...STAGE_IDS]
}
