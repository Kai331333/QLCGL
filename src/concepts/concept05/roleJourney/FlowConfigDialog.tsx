import { useEffect, useMemo, useState } from 'react'
import { STAGES } from '@/data/stages'
import { STAGE_IDS, type Project, type StageId } from '@/data/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ChevronDown, ChevronRight } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import {
  canRollbackToTerminalUpdate,
  getDemandMeta,
  rollbackProjectsToTerminalUpdate,
  saveTerminalFlowConfig,
  useConcept05Projects,
  type FlowApprovalType,
} from './projectStore'

export function readProjectFlow(project: Project | undefined): {
  selected: StageId[]
  approvalType: FlowApprovalType
} {
  const selected = STAGE_IDS.filter((id) => {
    const stage = project?.stages.find((item) => item.id === id)
    return stage ? !stage.skipped : true
  })
  const withDemand = selected.includes('demand') ? selected : (['demand', ...selected] as StageId[])
  const meta = getDemandMeta(project?.id ?? '')
  const approvalType: FlowApprovalType =
    meta?.includeIndicatorCalc || meta?.approvalType === '指标审批' ? '指标审批' : '政策审批'
  return {
    selected: withDemand.length > 0 ? withDemand : [...STAGE_IDS],
    approvalType,
  }
}

/** Demand always required; finished / current nodes cannot be retoggled. 终端可选. */
export function isFlowStageLocked(project: Project | undefined, stageId: StageId): boolean {
  if (stageId === 'demand') return true
  if (!project) return false
  const stage = project.stages.find((item) => item.id === stageId)
  // Unchecked (skipped) nodes must remain re-checkable.
  if (stage?.skipped) return false
  if (stage?.status === '已完成' || stage?.status === '进行中') return true
  const currentIndex = STAGE_IDS.indexOf(project.currentStageId)
  const index = STAGE_IDS.indexOf(stageId)
  return currentIndex >= 0 && index >= 0 && index <= currentIndex
}

/** 政策测算 / 审批至少勾选一项时，才展示「是否包含指标测算」. */
export function showsIncludeIndicatorCalc(selected: StageId[]) {
  return selected.includes('policy') || selected.includes('approval')
}

/** 是否包含指标测算：是 / 否. */
export function IncludeIndicatorCalcFields({
  value,
  onChange,
  disabled,
  name = 'include-indicator-calc',
}: {
  value: boolean
  onChange?: (next: boolean) => void
  disabled?: boolean
  name?: string
}) {
  return (
    <div>
      <div className="mb-2 text-[13px] font-medium text-[#18181B]">是否包含指标测算</div>
      <div className="flex flex-wrap gap-4">
        {(
          [
            { label: '是', value: true },
            { label: '否', value: false },
          ] as const
        ).map((option) => (
          <label
            key={option.label}
            className={cn(
              'flex items-center gap-1.5 text-[13px] text-[#18181B]',
              disabled && 'cursor-default opacity-60',
              !disabled && onChange && 'cursor-pointer',
            )}
          >
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              disabled={disabled || !onChange}
              onChange={() => onChange?.(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  )
}

/** Shared 节点勾选（只读时可禁用全部交互）. */
export function FlowConfigFields({
  selected,
  onSelectedChange,
  disabled,
  layout = 'list',
  project,
  includeIndicator,
}: {
  selected: StageId[]
  onSelectedChange?: (next: StageId[]) => void
  disabled?: boolean
  /** list = 流程配置弹窗；chips = 终端页只读 */
  layout?: 'list' | 'chips'
  project?: Project
  /** 只读展示：是否包含指标测算 */
  includeIndicator?: boolean
}) {
  const stagesForPick = layout === 'chips' ? STAGES.filter((stage) => stage.id !== 'demand') : STAGES

  const toggle = (id: StageId) => {
    if (disabled || !onSelectedChange || isFlowStageLocked(project, id)) return
    const has = selected.includes(id)
    const next = has
      ? selected.filter((stageId) => stageId !== id)
      : STAGE_IDS.filter((stageId) => selected.includes(stageId) || stageId === id)
    if (!next.includes('demand')) next.unshift('demand')
    if (next.length === 0) return
    onSelectedChange(next)
  }

  const path = useMemo(
    () =>
      STAGES.filter((stage) => selected.includes(stage.id))
        .map((stage) => stage.short)
        .join(' → ') || '—',
    [selected],
  )

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 text-[12px] text-[#71717A]">节点</div>
        {layout === 'chips' ? (
          <div className="flex flex-wrap gap-1.5">
            {stagesForPick.map((stage) => {
              const needed = selected.includes(stage.id)
              const locked = disabled || isFlowStageLocked(project, stage.id)
              return (
                <label
                  key={stage.id}
                  className={cn(
                    'flex items-center gap-1.5 rounded border bg-white px-2 py-1 text-[12px]',
                    needed ? 'border-[#18181B] text-[#18181B]' : 'border-[#E4E4E7] text-[#52525B]',
                    locked ? 'cursor-default opacity-60' : 'cursor-pointer',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={needed}
                    disabled={locked}
                    onChange={() => toggle(stage.id)}
                    aria-label={stage.name}
                  />
                  {stage.name}
                </label>
              )
            })}
          </div>
        ) : (
          <ul className="space-y-1">
            {stagesForPick.map((stage, index) => {
              const needed = selected.includes(stage.id)
              const locked = disabled || isFlowStageLocked(project, stage.id)
              return (
                <li
                  key={stage.id}
                  className={cn(
                    'flex items-center gap-3 rounded-md border px-3 py-2',
                    needed ? 'border-[#18181B] bg-[#FAFAFA]' : 'border-[#E4E4E7] bg-white',
                    locked && 'opacity-60',
                  )}
                >
                  <span className="w-5 text-[11px] tabular-nums text-[#A1A1AA]">{index + 1}</span>
                  <span className="min-w-0 flex-1 text-[13px] text-[#18181B]">{stage.name}</span>
                  <input
                    type="checkbox"
                    checked={needed}
                    disabled={locked}
                    onChange={() => toggle(stage.id)}
                    aria-label={stage.name}
                  />
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <p className="text-[12px] leading-5 text-[#52525B]">路径：{path}</p>
      {includeIndicator != null && showsIncludeIndicatorCalc(selected) ? (
        <IncludeIndicatorCalcFields value={includeIndicator} disabled />
      ) : null}
    </div>
  )
}

/** Stages at or before current have already happened; only later nodes stay editable. */
export function hasFlowStageOccurred(project: Project | undefined, stageId: StageId): boolean {
  if (!project) return false
  const currentIndex = STAGE_IDS.indexOf(project.currentStageId)
  const index = STAGE_IDS.indexOf(stageId)
  if (currentIndex < 0 || index < 0) return false
  if (index <= currentIndex) return true
  const stage = project.stages.find((item) => item.id === stageId)
  return Boolean(stage && !stage.skipped && stage.status === '已完成')
}

/** 是否包含指标测算：政策及指标测算已过则不可再改. */
export function canEditIncludeIndicatorCalc(project: Project | undefined): boolean {
  if (!project) return false
  const currentIndex = STAGE_IDS.indexOf(project.currentStageId)
  const policyIndex = STAGE_IDS.indexOf('policy')
  if (currentIndex < 0 || policyIndex < 0) return false
  if (currentIndex > policyIndex) return false
  const policy = project.stages.find((item) => item.id === 'policy')
  if (policy && !policy.skipped && policy.status === '已完成') return false
  return true
}

/** 后台配置：流程配置 + 终端更新. */
export function FlowConfigDialog({
  open,
  onOpenChange,
  projects: projectsProp,
  fixedProjectId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects?: Project[]
  /** When set (project workspace), lock to this project and hide the selector. */
  fixedProjectId?: string
}) {
  const storeProjects = useConcept05Projects()
  const projects = projectsProp && projectsProp.length > 0 ? projectsProp : storeProjects
  const [tab, setTab] = useState('flow')
  const [projectId, setProjectId] = useState('')
  const [projectQuery, setProjectQuery] = useState('')
  const [projectPickerOpen, setProjectPickerOpen] = useState(false)
  const [selected, setSelected] = useState<StageId[]>([...STAGE_IDS])
  const [includeIndicator, setIncludeIndicator] = useState(false)
  const [updateQuery, setUpdateQuery] = useState('')
  const [updateListOpen, setUpdateListOpen] = useState(true)
  const [updateSelected, setUpdateSelected] = useState<string[]>([])
  const [updateMessage, setUpdateMessage] = useState<string | null>(null)
  const project = projects.find((item) => item.id === projectId)
  const indicatorEditable = canEditIncludeIndicatorCalc(project)

  const filteredProjects = useMemo(() => {
    const text = projectQuery.trim().toLowerCase()
    if (!text) return projects
    return projects.filter((item) => item.name.toLowerCase().includes(text))
  }, [projects, projectQuery])

  const updateCandidates = useMemo(
    () => projects.filter((item) => canRollbackToTerminalUpdate(item)),
    [projects],
  )

  const filteredUpdateCandidates = useMemo(() => {
    const text = updateQuery.trim().toLowerCase()
    if (!text) return updateCandidates
    return updateCandidates.filter(
      (item) =>
        item.name.toLowerCase().includes(text) ||
        item.id.toLowerCase().includes(text) ||
        (item.region ?? '').toLowerCase().includes(text),
    )
  }, [updateCandidates, updateQuery])

  const loadProject = (id: string) => {
    const nextProject = projects.find((item) => item.id === id)
    const flow = readProjectFlow(nextProject)
    const meta = getDemandMeta(id)
    setProjectId(id)
    setProjectQuery(nextProject?.name ?? '')
    setProjectPickerOpen(false)
    setSelected(flow.selected)
    setIncludeIndicator(meta?.includeIndicatorCalc ?? flow.approvalType === '指标审批')
  }

  useEffect(() => {
    if (!open) return
    setTab('flow')
    setUpdateQuery('')
    setUpdateListOpen(true)
    setUpdateSelected([])
    setUpdateMessage(null)
    setProjectPickerOpen(false)
    const preferred =
      fixedProjectId && projects.some((item) => item.id === fixedProjectId)
        ? fixedProjectId
        : projects.some((item) => item.id === projectId)
          ? projectId
          : (projects[0]?.id ?? '')
    if (!preferred) {
      setProjectId('')
      setProjectQuery('')
      return
    }
    loadProject(preferred)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, projects, fixedProjectId])

  const isNodeLocked = (id: StageId) =>
    id === 'demand' || id === 'feasibility' || hasFlowStageOccurred(project, id)

  const toggleNode = (id: StageId) => {
    if (isNodeLocked(id)) return
    const has = selected.includes(id)
    const next = has ? selected.filter((item) => item !== id) : [...selected, id]
    for (const stageId of STAGE_IDS) {
      if (hasFlowStageOccurred(project, stageId) && !next.includes(stageId)) next.push(stageId)
    }
    if (!next.includes('demand')) next.unshift('demand')
    if (!next.includes('feasibility') && hasFlowStageOccurred(project, 'feasibility')) {
      next.push('feasibility')
    }
    const ordered = STAGE_IDS.filter((stageId) => next.includes(stageId))
    setSelected(ordered)
    if (!showsIncludeIndicatorCalc(ordered)) setIncludeIndicator(false)
  }

  const path = useMemo(
    () =>
      STAGES.filter((stage) => selected.includes(stage.id))
        .map((stage) => stage.short)
        .join(' → ') || '—',
    [selected],
  )

  const saveFlow = () => {
    if (!projectId || selected.length === 0) return
    const withOccurred = STAGE_IDS.filter((id) => {
      if (id === 'demand' || id === 'feasibility') return true
      if (hasFlowStageOccurred(project, id)) return true
      return selected.includes(id)
    })
    const nextInclude = !showsIncludeIndicatorCalc(withOccurred)
      ? false
      : indicatorEditable
        ? includeIndicator
        : Boolean(getDemandMeta(projectId)?.includeIndicatorCalc ?? includeIndicator)
    const updated = saveTerminalFlowConfig(projectId, {
      includeIndicatorCalc: nextInclude,
      selectedStageIds: withOccurred,
    })
    if (updated) onOpenChange(false)
  }

  const toggleUpdateProject = (id: string) => {
    setUpdateSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
    setUpdateMessage(null)
  }

  const confirmTerminalUpdate = () => {
    if (updateSelected.length === 0) return
    const result = rollbackProjectsToTerminalUpdate(updateSelected)
    setUpdateSelected([])
    if (result.ok.length > 0 && result.failed.length === 0) {
      setUpdateMessage(`已更新 ${result.ok.length} 个项目，流程已回到终端验证。`)
    } else if (result.ok.length > 0) {
      setUpdateMessage(
        `成功 ${result.ok.length} 个，失败 ${result.failed.length} 个。失败项目可能已结束或未越过终端节点。`,
      )
    } else {
      setUpdateMessage('未能更新所选项目，请确认项目已越过终端验证节点。')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(680px,calc(100vw-2rem))]">
        <DialogHeader>
          <DialogTitle>后台配置</DialogTitle>
          <DialogDescription>
            流程配置与终端更新。
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="pt-3">
          <Tabs value={tab} onValueChange={setTab} className="gap-3">
            <TabsList className="grid h-9 w-full grid-cols-2 p-[3px]">
              <TabsTrigger value="flow" className="h-8 text-[13px]">
                流程配置
              </TabsTrigger>
              <TabsTrigger value="terminal" className="h-8 text-[13px]">
                终端更新
              </TabsTrigger>
            </TabsList>

            <TabsContent value="flow" className="mt-0 space-y-4 outline-none">
              {projects.length === 0 ? (
                <p className="text-[13px] text-[#71717A]">还没有可配置的项目。请先发起项目。</p>
              ) : (
                <>
                  {fixedProjectId ? (
                    <p className="text-[13px] text-[#18181B]">
                      项目<span className="ml-2 font-medium">{project?.name ?? fixedProjectId}</span>
                    </p>
                  ) : (
                    <div className="relative">
                      <label className="block text-[12px] text-[#71717A]" htmlFor="flow-project-search">
                        项目
                      </label>
                      <input
                        id="flow-project-search"
                        value={projectQuery}
                        onChange={(event) => {
                          setProjectQuery(event.target.value)
                          setProjectPickerOpen(true)
                        }}
                        onFocus={() => setProjectPickerOpen(true)}
                        placeholder="搜索项目名称…"
                        className="mt-1 h-9 w-full rounded-md border border-[#E4E4E7] bg-white px-2.5 text-[13px] text-[#18181B] outline-none focus:border-[#002D54]/35"
                        autoComplete="off"
                      />
                      {projectPickerOpen ? (
                        <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-[#E4E4E7] bg-white shadow-lg">
                          {filteredProjects.length === 0 ? (
                            <p className="px-3 py-2 text-[12px] text-[#8C8C8C]">无匹配项目</p>
                          ) : (
                            filteredProjects.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                className={cn(
                                  'flex w-full items-center justify-between px-3 py-2 text-left text-[13px] hover:bg-[#F4F7F9]',
                                  item.id === projectId && 'bg-[#F0F7FF] text-[#002D54]',
                                )}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => loadProject(item.id)}
                              >
                                <span className="truncate font-medium">{item.name}</span>
                                <span className="ml-2 shrink-0 text-[11px] text-[#8C8C8C]">
                                  {STAGES.find((stage) => stage.id === item.currentStageId)?.short}
                                </span>
                              </button>
                            ))
                          )}
                        </div>
                      ) : null}
                    </div>
                  )}

                  {showsIncludeIndicatorCalc(selected) ? (
                    <div>
                      <IncludeIndicatorCalcFields
                        value={includeIndicator}
                        onChange={setIncludeIndicator}
                        disabled={!indicatorEditable}
                      />
                      {!indicatorEditable ? (
                        <p className="mt-1.5 text-[12px] text-[#A1A1AA]">
                          项目已过政策及指标测算，该项不可再修改。
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  <div>
                    <div className="mb-2 text-[12px] text-[#71717A]">节点</div>
                    <div className="flex flex-wrap gap-1.5">
                      {STAGES.map((stage) => {
                        const needed = selected.includes(stage.id)
                        const locked = isNodeLocked(stage.id)
                        return (
                          <label
                            key={stage.id}
                            className={cn(
                              'flex items-center gap-1.5 rounded border bg-white px-2 py-1 text-[12px]',
                              needed
                                ? 'border-[#18181B] text-[#18181B]'
                                : 'border-[#E4E4E7] text-[#52525B]',
                              locked ? 'cursor-default opacity-60' : 'cursor-pointer',
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={needed}
                              disabled={locked}
                              onChange={() => toggleNode(stage.id)}
                              aria-label={stage.name}
                            />
                            {stage.name}
                          </label>
                        )
                      })}
                    </div>
                  </div>
                  <p className="text-[12px] leading-5 text-[#52525B]">路径：{path}</p>
                  {project ? (
                    <p className="text-[12px] text-[#71717A]">
                      当前节点：{STAGES.find((stage) => stage.id === project.currentStageId)?.name}
                    </p>
                  ) : null}
                </>
              )}
            </TabsContent>

            <TabsContent value="terminal" className="mt-0 space-y-3 outline-none">
              <p className="text-[12px] leading-5 text-[#71717A]">
                选择已越过终端验证的项目（支持多选）。确认后流程回到终端验证；政策测算与审批历史数据保留并可再次编辑。此功能替代协议签署页的「撤回」。
              </p>
              <div>
                <label className="block text-[12px] text-[#71717A]" htmlFor="terminal-update-search">
                  搜索项目
                </label>
                <input
                  id="terminal-update-search"
                  value={updateQuery}
                  onChange={(event) => setUpdateQuery(event.target.value)}
                  placeholder="按项目名称 / 区域搜索…"
                  className="mt-1 h-9 w-full rounded-md border border-[#E4E4E7] bg-white px-2.5 text-[13px] outline-none focus:border-[#002D54]/35"
                />
              </div>

              {updateSelected.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {updateSelected.map((id) => {
                    const item = projects.find((projectItem) => projectItem.id === id)
                    return (
                      <button
                        key={id}
                        type="button"
                        className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#002D54]/20 bg-[#F0F7FF] px-2.5 py-1 text-[12px] text-[#002D54]"
                        onClick={() => toggleUpdateProject(id)}
                        title="点击取消选择"
                      >
                        <span className="truncate">{item?.name ?? id}</span>
                        <span aria-hidden>×</span>
                      </button>
                    )
                  })}
                </div>
              ) : null}

              <div className="overflow-hidden rounded-md border border-[#E4E4E7]">
                <div
                  className={cn(
                    'flex items-center justify-between bg-[#FAFAFA] px-3 py-2',
                    updateListOpen && 'border-b border-[#E4E4E7]',
                  )}
                >
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 text-[12px] text-[#71717A] hover:text-[#18181B]"
                    aria-expanded={updateListOpen}
                    aria-label={updateListOpen ? '收起项目列表' : '展开项目列表'}
                    onClick={() => setUpdateListOpen((open) => !open)}
                  >
                    {updateListOpen ? (
                      <ChevronDown size={14} aria-hidden />
                    ) : (
                      <ChevronRight size={14} aria-hidden />
                    )}
                    可选 {filteredUpdateCandidates.length} · 已选 {updateSelected.length}
                  </button>
                  {filteredUpdateCandidates.length > 0 ? (
                    <button
                      type="button"
                      className="text-[12px] text-[#002D54] hover:underline"
                      onClick={() => {
                        const ids = filteredUpdateCandidates.map((item) => item.id)
                        const allSelected = ids.every((id) => updateSelected.includes(id))
                        setUpdateSelected((current) =>
                          allSelected
                            ? current.filter((id) => !ids.includes(id))
                            : [...new Set([...current, ...ids])],
                        )
                        setUpdateMessage(null)
                      }}
                    >
                      {filteredUpdateCandidates.every((item) => updateSelected.includes(item.id))
                        ? '取消本页全选'
                        : '全选搜索结果'}
                    </button>
                  ) : null}
                </div>
                {updateListOpen ? (
                <ul className="max-h-[260px] overflow-y-auto">
                  {updateCandidates.length === 0 ? (
                    <li className="px-3 py-6 text-center text-[13px] text-[#8C8C8C]">
                      暂无已越过终端验证、可回退的项目
                    </li>
                  ) : filteredUpdateCandidates.length === 0 ? (
                    <li className="px-3 py-6 text-center text-[13px] text-[#8C8C8C]">无匹配项目</li>
                  ) : (
                    filteredUpdateCandidates.map((item) => {
                      const checked = updateSelected.includes(item.id)
                      const stageName =
                        STAGES.find((stage) => stage.id === item.currentStageId)?.name ?? '—'
                      return (
                        <li key={item.id} className="border-t border-[#F0F0F0] first:border-t-0">
                          <label className="flex cursor-pointer items-start gap-2.5 px-3 py-2.5 hover:bg-[#F8FAFB]">
                            <input
                              type="checkbox"
                              className="mt-0.5"
                              checked={checked}
                              onChange={() => toggleUpdateProject(item.id)}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-medium text-[#18181B]">
                                {item.name}
                              </span>
                              <span className="mt-0.5 block text-[11px] text-[#8C8C8C]">
                                {item.region || '—'} · 当前 {stageName}
                              </span>
                            </span>
                          </label>
                        </li>
                      )
                    })
                  )}
                </ul>
                ) : null}
              </div>

              {updateMessage ? (
                <p className="rounded-md bg-[#F6FFED] px-3 py-2 text-[12px] text-[#389E0D]" role="status">
                  {updateMessage}
                </p>
              ) : null}
            </TabsContent>

          </Tabs>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          {tab === 'flow' ? (
            <Button
              type="button"
              size="sm"
              disabled={!projectId || selected.length === 0}
              onClick={saveFlow}
            >
              保存配置
            </Button>
          ) : tab === 'terminal' ? (
            <Button
              type="button"
              size="sm"
              className="bg-[#E20044] text-white hover:bg-[#C4003B]"
              disabled={updateSelected.length === 0}
              onClick={confirmTerminalUpdate}
            >
              确定更新{updateSelected.length > 0 ? ` (${updateSelected.length})` : ''}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
