import { useEffect, useMemo, useState } from 'react'
import type { Project, StageId } from '@/data/types'
import { PROJECTS } from '@/data/projects'
import { getStage } from '@/data/stages'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { defaultScopeForEntry, previewExportCounts } from './aggregate'
import { generateAndDownloadExport } from './generate'
import { resolveExportPermissions } from './permissions'
import {
  DEFAULT_EXPORT_SECTIONS,
  EXPORT_SECTION_OPTIONS,
  type ExportEntryPoint,
  type ExportFormat,
  type ExportScopeKind,
  type ExportSectionId,
} from './types'

export function ExportDialog({
  open,
  onOpenChange,
  entry,
  projects,
  stageId,
  filterSummary,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  entry: ExportEntryPoint
  projects: Project[]
  stageId?: StageId
  filterSummary?: string
}) {
  const permissions = resolveExportPermissions()
  const projectKey = projects.map((p) => p.id).join(',')
  const [scope, setScope] = useState<ExportScopeKind>(() =>
    defaultScopeForEntry(entry, projects.length),
  )
  const [format, setFormat] = useState<ExportFormat>('xlsx')
  const [sections, setSections] = useState<ExportSectionId[]>(() => [...DEFAULT_EXPORT_SECTIONS])
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setScope(defaultScopeForEntry(entry, projects.length))
    setFormat('xlsx')
    setSections([...DEFAULT_EXPORT_SECTIONS])
    setBusy(false)
    setFeedback(null)
    setError(null)
  }, [open, entry, stageId, projectKey, projects.length])

  const scopeLocked = entry === 'project' || entry === 'stage'
  const resolvedScope: ExportScopeKind =
    entry === 'stage' ? 'single_stage' : entry === 'project' ? 'single_project' : scope

  /** Portfolio "全部" uses Concept 05 PROJECTS; filtered keeps entry list. Never mutates shared objects. */
  const exportProjects = useMemo(() => {
    if (entry === 'portfolio' && resolvedScope === 'all_projects') return PROJECTS
    return projects
  }, [entry, resolvedScope, projects])

  const counts = useMemo(
    () =>
      previewExportCounts({
        scope: resolvedScope,
        projects: exportProjects,
        stageId: resolvedScope === 'single_stage' ? stageId : undefined,
      }),
    [resolvedScope, exportProjects, stageId],
  )

  function toggleSection(id: ExportSectionId) {
    setSections((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]))
  }

  async function onGenerate() {
    if (busy) return
    setError(null)
    setFeedback(null)

    if (!permissions.canExportMetadata) {
      setError('当前角色无权导出元数据')
      return
    }
    if (exportProjects.length === 0) {
      setError('当前筛选结果为空，无法导出')
      return
    }
    if (resolvedScope === 'single_stage' && !stageId) {
      setError('未选择阶段，无法导出阶段记录')
      return
    }
    if (sections.length === 0) {
      setError('请至少选择一项导出内容')
      return
    }

    setBusy(true)
    setFeedback('正在生成…')
    try {
      const result = await generateAndDownloadExport({
        scope: resolvedScope,
        format,
        projects: exportProjects,
        stageId: resolvedScope === 'single_stage' ? stageId : undefined,
        selectedSections: sections.filter((s) => (format === 'xlsx' ? s !== 'attachments' : true)),
      })
      setFeedback(`已生成 ${result.fileName}`)
    } catch (err) {
      setFeedback(null)
      setError(err instanceof Error ? err.message : '导出失败')
    } finally {
      setBusy(false)
    }
  }

  const scopeLabel =
    resolvedScope === 'single_stage' && stageId
      ? `当前项目 · ${getStage(stageId).name}`
      : resolvedScope === 'single_project'
        ? `当前项目 · ${projects[0]?.name ?? ''}`
        : filterSummary
          ? `当前筛选项目（${projects.length}）`
          : `当前筛选项目（${projects.length}）`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby="c05-export-desc">
        <DialogHeader>
          <DialogTitle>导出中心</DialogTitle>
          <DialogDescription id="c05-export-desc">
            Concept 05 审计导出 · 原型演示数据
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4 text-[13px]">
          <section>
            <h3 className="mb-1.5 text-[11px] font-semibold tracking-wide text-[#A1A1AA]">
              导出范围
            </h3>
            {scopeLocked ? (
              <p className="rounded border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-2 text-[12px] text-[#3F3F46]">
                {scopeLabel}
              </p>
            ) : (
              <Select
                value={scope}
                onChange={(e) => setScope(e.target.value as ExportScopeKind)}
                aria-label="导出范围"
                className="h-9 w-full rounded-md border-[#E4E4E7] bg-white px-2.5 text-[13px]"
              >
                <option value="filtered_projects">当前筛选项目</option>
                <option value="all_projects">当前列表全部项目</option>
              </Select>
            )}
          </section>

          <section>
            <h3 className="mb-1.5 text-[11px] font-semibold tracking-wide text-[#A1A1AA]">
              导出内容
            </h3>
            <ul className="space-y-1.5">
              {EXPORT_SECTION_OPTIONS.map((opt) => {
                if (opt.id === 'attachments' && format === 'xlsx') return null
                const checked = sections.includes(opt.id)
                return (
                  <li key={opt.id}>
                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#3F3F46]">
                      <input
                        type="checkbox"
                        className="size-3.5 rounded border-[#D4D4D8]"
                        checked={checked}
                        onChange={() => toggleSection(opt.id)}
                      />
                      {opt.label}
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>

          <section>
            <h3 className="mb-1.5 text-[11px] font-semibold tracking-wide text-[#A1A1AA]">
              导出格式
            </h3>
            <div className="flex gap-3">
              {(
                [
                  { id: 'xlsx' as const, label: 'XLSX 工作簿' },
                  { id: 'zip' as const, label: 'ZIP 审计包' },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-[12px]',
                    format === opt.id
                      ? 'border-[#18181B] bg-[#FAFAFA] text-[#18181B]'
                      : 'border-[#E4E4E7] text-[#52525B]',
                  )}
                >
                  <input
                    type="radio"
                    name="c05-export-format"
                    className="sr-only"
                    checked={format === opt.id}
                    onChange={() => setFormat(opt.id)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </section>

          <section className="rounded border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-2">
            <h3 className="mb-1 text-[11px] font-semibold tracking-wide text-[#A1A1AA]">摘要</h3>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] text-[#3F3F46]">
              <div className="flex justify-between gap-2">
                <dt className="text-[#71717A]">项目数量</dt>
                <dd className="tabular-nums">{counts.projectCount}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#71717A]">阶段数量</dt>
                <dd className="tabular-nums">{counts.stageCount}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#71717A]">记录数量</dt>
                <dd className="tabular-nums">{counts.recordCount}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#71717A]">文件数量</dt>
                <dd className="tabular-nums">{counts.fileCount}</dd>
              </div>
            </dl>
          </section>

          {error ? (
            <p className="text-[12px] text-[#B91C1C]" role="alert">
              {error}
            </p>
          ) : null}
          {feedback ? (
            <p className="text-[12px] text-[#3F3F46]" role="status">
              {feedback}
            </p>
          ) : null}
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button type="button" size="sm" disabled={busy} onClick={() => void onGenerate()}>
            {busy ? '正在生成…' : '生成导出文件'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
