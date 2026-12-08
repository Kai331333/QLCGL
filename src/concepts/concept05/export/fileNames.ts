import type { ExportFormat, ExportScopeKind } from './types'

export function yyyymmdd(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}${m}${day}`
}

/** Safe Windows / cross-platform download basename. */
export function sanitizeFileName(name: string) {
  return name
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 120) || 'export'
}

export function buildExportFileName(input: {
  scope: ExportScopeKind
  format: ExportFormat
  projectName?: string
  stageName?: string
}) {
  const date = yyyymmdd()
  const ext = input.format === 'xlsx' ? 'xlsx' : 'zip'
  if (input.scope === 'single_stage' && input.projectName && input.stageName) {
    return `${sanitizeFileName(input.projectName)}_${sanitizeFileName(input.stageName)}_记录_${date}.${ext}`
  }
  if (
    (input.scope === 'single_project' || input.scope === 'single_stage') &&
    input.projectName
  ) {
    const kind = input.format === 'zip' ? '审计包' : '审计导出'
    return `${sanitizeFileName(input.projectName)}_${kind}_${date}.${ext}`
  }
  const kind = input.format === 'zip' ? '审计包' : '审计导出'
  return `项目组合_${kind}_${date}.${ext}`
}
