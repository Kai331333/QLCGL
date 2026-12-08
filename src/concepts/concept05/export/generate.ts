import { getStage } from '@/data/stages'
import type { Project, StageId } from '@/data/types'
import { aggregateExportBundle } from './aggregate'
import { recordExportGenerated } from './auditLog'
import { buildExportFileName } from './fileNames'
import { buildXlsxBlob, type SheetTable } from './xlsxWriter'
import { buildZipBlob } from './zipStore'
import type { ExportBundle, ExportFormat, ExportScopeKind, ExportSectionId } from './types'

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function sheetFromObjects(name: string, rows: Array<Record<string, string | number | boolean>>) {
  if (rows.length === 0) {
    return { name, rows: [['(empty)']] }
  }
  const keys = Object.keys(rows[0]!)
  return {
    name,
    rows: [keys, ...rows.map((r) => keys.map((k) => String(r[k] ?? '')))],
  }
}

function activitySheets(bundle: ExportBundle): SheetTable[] {
  const toObj = (a: ExportBundle['activities'][number]) => ({
    eventId: a.eventId,
    projectId: a.projectId,
    stageId: a.stageId,
    eventType: a.eventType,
    actor: a.actor,
    timestamp: a.timestamp,
    description: a.description,
    relatedRecordId: a.relatedRecordId,
    outcome: a.outcome,
  })
  return [
    sheetFromObjects('Activities', bundle.activities.map(toObj)),
    sheetFromObjects('Approvals_Handoffs', bundle.approvalsHandoffs.map(toObj)),
  ]
}

function buildWorkbookSheets(bundle: ExportBundle): SheetTable[] {
  const docs = bundle.documents.map((d) => ({
    documentId: d.documentId,
    projectId: d.projectId,
    stageId: d.stageId,
    fileName: d.fileName,
    fileType: d.fileType,
    version: d.version,
    uploadedBy: d.uploadedBy,
    uploadedAt: d.uploadedAt,
    downloadAvailability: d.downloadAvailability,
    confidentiality: d.confidentiality,
  }))

  return [
    sheetFromObjects('Projects', bundle.projects),
    sheetFromObjects('Stages', bundle.stages),
    sheetFromObjects('Stage_History', bundle.stageHistory),
    ...activitySheets(bundle),
    sheetFromObjects('Comments', bundle.comments),
    sheetFromObjects('Documents_Index', docs),
  ]
}

function buildManifest(bundle: ExportBundle) {
  return {
    exportId: bundle.exportId,
    exportedAt: bundle.exportedAt,
    exportedBy: bundle.exportedBy,
    scope: bundle.scope,
    projectIds: bundle.projectIds,
    stageId: bundle.stageId ?? null,
    selectedSections: bundle.selectedSections,
    formatVersion: bundle.formatVersion,
    recordCounts: bundle.recordCounts,
    attachmentCounts: bundle.attachmentCounts,
    missingAttachments: bundle.missingAttachments,
    dataClassification: 'prototype_demo',
    isPrototypeDemoData: true,
    notice:
      'Concept 05 prototype export. Not production source of truth. Do not treat as live audit archive.',
  }
}

export async function generateAndDownloadExport(input: {
  scope: ExportScopeKind
  format: ExportFormat
  projects: Project[]
  stageId?: StageId
  selectedSections: ExportSectionId[]
}): Promise<{ exportId: string; fileName: string }> {
  if (input.projects.length === 0) {
    throw new Error('当前范围内没有可导出的项目')
  }
  if (input.scope === 'single_stage' && !input.stageId) {
    throw new Error('阶段导出缺少阶段标识')
  }
  if (input.selectedSections.length === 0) {
    throw new Error('请至少选择一项导出内容')
  }

  // Yield so UI can paint “正在生成…”
  await new Promise((r) => window.setTimeout(r, 0))

  const bundle = aggregateExportBundle({
    scope: input.scope,
    projects: input.projects,
    stageId: input.stageId,
    selectedSections: input.selectedSections,
  })

  const projectName = input.projects[0]?.name
  const stageName = input.stageId ? getStage(input.stageId).name : undefined
  const fileName = buildExportFileName({
    scope: input.scope,
    format: input.format,
    projectName,
    stageName,
  })

  let blob: Blob
  try {
    if (input.format === 'xlsx') {
      blob = buildXlsxBlob(buildWorkbookSheets(bundle))
    } else {
      const includeAttachments = input.selectedSections.includes('attachments')
      const entries = [
        {
          path: 'manifest.json',
          data: JSON.stringify(buildManifest(bundle), null, 2),
        },
        {
          path: 'records/projects.json',
          data: JSON.stringify(bundle.projects, null, 2),
        },
        {
          path: 'records/stages.json',
          data: JSON.stringify(bundle.stages, null, 2),
        },
        {
          path: 'records/stage_history.json',
          data: JSON.stringify(bundle.stageHistory, null, 2),
        },
        {
          path: 'records/activities.json',
          data: JSON.stringify(bundle.activities, null, 2),
        },
        {
          path: 'records/approvals_handoffs.json',
          data: JSON.stringify(bundle.approvalsHandoffs, null, 2),
        },
        {
          path: 'records/comments.json',
          data: JSON.stringify(bundle.comments, null, 2),
        },
        {
          path: 'records/documents_index.json',
          data: JSON.stringify(
            bundle.documents.map(({ attachmentBody: _b, attachmentFileName: _f, ...meta }) => meta),
            null,
            2,
          ),
        },
        {
          path: 'records/missing_attachments.json',
          data: JSON.stringify(bundle.missingAttachments, null, 2),
        },
      ]

      if (includeAttachments) {
        for (const doc of bundle.documents) {
          if (doc.downloadAvailability !== 'available' || !doc.attachmentBody) continue
          const safe =
            `${doc.projectId}_${doc.stageId}_${doc.attachmentFileName ?? doc.fileName}`.replace(
              /[<>:"/\\|?*]/g,
              '_',
            )
          entries.push({
            path: `attachments/${safe}`,
            data: doc.attachmentBody,
          })
        }
      }

      blob = buildZipBlob(entries)
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : '文件生成失败'
    throw new Error(`导出文件生成失败：${msg}`)
  }

  if (!blob || blob.size === 0) {
    throw new Error('导出文件生成失败：结果为空')
  }

  triggerDownload(blob, fileName)

  recordExportGenerated({
    exportId: bundle.exportId,
    actor: bundle.exportedBy,
    timestamp: bundle.exportedAt,
    scope: bundle.scope,
    format: input.format,
    selectedSections: bundle.selectedSections,
  })

  return { exportId: bundle.exportId, fileName }
}
