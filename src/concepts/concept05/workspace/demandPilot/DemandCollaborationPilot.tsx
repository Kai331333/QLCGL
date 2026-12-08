import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Project, StageId } from '@/data/types'
import { getStage } from '@/data/stages'
import {
  FlowConfigFields,
  IncludeIndicatorCalcFields,
  showsIncludeIndicatorCalc,
  readProjectFlow,
} from '@/concepts/concept05/roleJourney/FlowConfigDialog'
import { getStageActivities } from '@/data/stageActivity'
import { Button } from '@/components/ui/button'
import { Check } from '@/icons/lucide'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxList,
} from '@/components/ui/combobox'
import {
  canConfirmDemand,
  isDemandWorkMode,
  isRegionalCommerceRole,
} from '@/concepts/concept05/roleJourney/permissions'
import { DemandHandoffDialog } from '@/concepts/concept05/roleJourney/DemandHandoffDialog'
import { C05_PROJECT_TYPES, C05_REGIONS } from '@/concepts/concept05/roleJourney/projectFieldOptions'
import {
  addDemandDocument,
  addTerminalVerificationDocument,
  getConcept05Project,
  removeDemandDocument,
  returnDemandForSupplement,
  isSessionCreatedProject,
  saveTerminalFlowConfig,
  updateDemandWorkspaceInfo,
  useConcept05Project,
  useDemandBucket,
  validateDemandHandoff,
  validateDemandSubmission,
} from '@/concepts/concept05/roleJourney/projectStore'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { cn } from '@/lib/utils'
import { StageActivityScroll } from '../layoutA/StageActivityScroll'
import {
  filterActivitiesForStage,
  getDemandPilotDocuments,
  getDemandPilotParticipants,
  mergeDemandActivities,
} from './demandPilotData'
import { useDemandPilotState } from './demandPilotStore'
import { DemandDocumentList } from './DemandDocumentList'
import { DemandActivityPanel } from './DemandActivityPanel'
import { SubmitDemandConfirmPopover } from './SubmitDemandConfirmPopover'

const LEFT_W = 300

/**
 * Concept 05 Layout A — 需求发起：
 * 阶段节点由页面顶部 LifecycleRail 展示（同其他阶段）；本区为左动态 / 右表单.
 */
export function DemandCollaborationPilot({ project: projectProp }: { project: Project }) {
  const role = useConcept05Role()
  const navigate = useNavigate()
  const liveProject = useConcept05Project(projectProp.id)
  const project = liveProject ?? projectProp
  const stageId = 'demand' as const
  const stage = project.stages.find((s) => s.id === stageId)!
  const meta = getStage(stageId)
  const bucket = useDemandBucket(project.id)
  const workMode = isDemandWorkMode(project)
  const awaitingConfirm = canConfirmDemand(project)
  const commerceView = isRegionalCommerceRole()
  const canEditFields =
    workMode && (stage.status === '进行中' || stage.status === '已退回')
  const statusLabel = stage.progressLabel || stage.status
  const allDocuments = useMemo(
    () => getDemandPilotDocuments(project.id),
    [project.id, bucket.documents],
  )
  const terminalIds = new Set(bucket.meta?.terminalVerificationDocIds ?? [])
  const stageDocuments = useMemo(
    () => allDocuments.filter((doc) => !terminalIds.has(doc.id)),
    [allDocuments, bucket.meta?.terminalVerificationDocIds],
  )
  const terminalDocuments = useMemo(
    () => allDocuments.filter((doc) => terminalIds.has(doc.id)),
    [allDocuments, bucket.meta?.terminalVerificationDocIds],
  )
  const participants = useMemo(() => getDemandPilotParticipants(project), [project])
  const pilot = useDemandPilotState(project.id)
  const baseActivities = useMemo(
    () =>
      isSessionCreatedProject(project.id)
        ? []
        : getStageActivities(project.id, stageId, stage.status),
    [project.id, stage.status],
  )
  const activities = useMemo(
    () =>
      filterActivitiesForStage(
        mergeDemandActivities(project.id, baseActivities, [
          ...bucket.activities,
          ...pilot.activities,
        ]),
        'demand',
        // 商务（王悦）不展示「归档了来源邮件」这一条.
      ).filter((item) => !(commerceView && item.kind === 'source_email_archived')),
    [project.id, baseActivities, bucket.activities, pilot.activities, commerceView],
  )

  const [handoffOpen, setHandoffOpen] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [returnReason, setReturnReason] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [doneBanner, setDoneBanner] = useState<string | null>(null)
  const [leavingToFeasibility, setLeavingToFeasibility] = useState<{
    confirmWith: string
    nextName: string
  } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const terminalFileRef = useRef<HTMLInputElement>(null)
  const leaveTimerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (leaveTimerRef.current != null) window.clearTimeout(leaveTimerRef.current)
    },
    [],
  )

  const goToFeasibilityAfterSuccess = (confirmWith: string) => {
    setSubmitError(null)
    setDoneBanner(null)
    const nextId = getConcept05Project(project.id)?.currentStageId ?? 'feasibility'
    setLeavingToFeasibility({ confirmWith, nextName: getStage(nextId).name })
    if (leaveTimerRef.current != null) window.clearTimeout(leaveTimerRef.current)
    leaveTimerRef.current = window.setTimeout(() => {
      const nextId = getConcept05Project(project.id)?.currentStageId ?? 'feasibility'
      navigate(`/concept-05/projects/${project.id}?stage=${nextId}`, {
        state: { fromDemandSubmit: true, confirmWith },
      })
    }, 5000)
  }

  const demandMeta = bucket.meta
  const resolvedSource =
    demandMeta?.demandSourcePerson?.trim() ||
    (demandMeta?.sourceEmail ? '王悦' : '')
  const [projectName, setProjectName] = useState(project.name)
  const [region, setRegion] = useState(project.region || '华东')
  const [projectType, setProjectType] = useState(demandMeta?.projectType ?? '')
  const [background, setBackground] = useState(demandMeta?.demandBackground ?? '')
  const [scope, setScope] = useState(demandMeta?.cooperationScope ?? '')
  const [sourcePerson, setSourcePerson] = useState(resolvedSource)

  useEffect(() => {
    setProjectName(project.name)
    setRegion(project.region || '华东')
    setProjectType(demandMeta?.projectType ?? '')
    setBackground(demandMeta?.demandBackground ?? '')
    setScope(demandMeta?.cooperationScope ?? '')
    setSourcePerson(
      demandMeta?.demandSourcePerson?.trim() ||
        (demandMeta?.sourceEmail ? '王悦' : ''),
    )
  }, [
    project.name,
    project.region,
    demandMeta?.projectType,
    demandMeta?.demandBackground,
    demandMeta?.cooperationScope,
    demandMeta?.demandSourcePerson,
    demandMeta?.sourceEmail,
  ])

  const handoffValidation = validateDemandHandoff(project.id)
  const submitValidation = validateDemandSubmission(project.id)
  const badgeText =
    statusLabel === '已完成' ? '已完成' : project.status === '进行中' || stage.status === '进行中' ? '进行中' : statusLabel

  const saveInfo = (opts?: { recordActivity?: boolean }) => {
    const nextScope = scope.trim() || background.trim()
    updateDemandWorkspaceInfo(
      project.id,
      {
        name: projectName.trim(),
        region: region.trim() || '华东',
        projectType: projectType.trim(),
        demandBackground: background.trim(),
        cooperationScope: nextScope,
        demandSourcePerson: sourcePerson.trim() || undefined,
      },
      opts,
    )
  }

  return (
    <div className="relative flex h-full min-h-0 flex-1 overflow-hidden bg-white">
      {/* 左阶段动态 + 右工作区；阶段节点在页面顶部 LifecycleRail（图2） */}
      <aside
        className="flex h-full min-h-0 shrink-0 flex-col overflow-hidden border-r border-[#E8ECF0] pl-5 pr-0"
        style={{ width: LEFT_W, minWidth: LEFT_W }}
      >
          <div className="flex min-h-0 flex-1 flex-col pt-3">
            <div className="mb-3 flex shrink-0 items-center gap-2 pr-3">
              <h3 className="text-[11px] font-semibold tracking-wide text-[#A1A1AA]">阶段动态</h3>
            </div>
            <StageActivityScroll>
              <DemandActivityPanel
                activities={activities}
                documents={allDocuments}
                stageInProgress={stage.status !== '已完成'}
                replyContext={{
                  projectId: project.id,
                  projectName: project.name,
                  participants,
                  stageId: 'demand',
                }}
              />
            </StageActivityScroll>
          </div>
      </aside>

      <main
        className={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden',
          '[scrollbar-gutter:stable]',
        )}
      >
          {/* 表头：完全对齐设计稿 */}
          <div className="flex shrink-0 flex-wrap items-center gap-2.5 px-6 pt-5 pb-1">
            <h3 className="text-[16px] font-semibold leading-6 text-[#262626]">{meta.name}</h3>
            <StatusBadge label={badgeText} />
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {canEditFields ? (
                <SubmitDemandConfirmPopover
                  projectId={project.id}
                  beforeSubmit={() => saveInfo({ recordActivity: false })}
                  onError={(msg) => setSubmitError(msg)}
                  onSubmitted={(confirmWith) => {
                    goToFeasibilityAfterSuccess(confirmWith)
                  }}
                />
              ) : null}
              {awaitingConfirm ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReturnReason('')
                      setReturnOpen(true)
                    }}
                  >
                    退回补充
                  </Button>
                  <Button type="button" size="sm" onClick={() => setHandoffOpen(true)}>
                    确认通过并交接
                  </Button>
                </>
              ) : null}
            </div>
          </div>

          {stage.blocker ? (
            <p
              className="mx-6 mt-3 rounded-md bg-[#FEF2F2] px-2.5 py-1.5 text-[12px] text-[#B91C1C]"
              role="status"
            >
              退回原因：{stage.blocker}
            </p>
          ) : null}
          {submitError ? (
            <p className="mx-6 mt-3 text-[12px] text-[#B42318]" role="alert">
              {submitError}
            </p>
          ) : null}
          {doneBanner ? (
            <p
              className="mx-6 mt-3 rounded-md bg-[#F0FDF4] px-2.5 py-1.5 text-[12px] text-[#166534]"
              role="status"
            >
              {doneBanner}
            </p>
          ) : null}

          <div
            className={cn(
              'min-h-0 flex-1 overflow-y-auto px-6 pt-5 pb-6',
              '[scrollbar-width:thin]',
              '[scrollbar-color:#E4E4E7_transparent]',
            )}
          >
            <div className="mb-4 text-[12px] leading-5 text-[#8C8C8C]">需求信息</div>

            {canEditFields ? (
              <div className="space-y-5">
                <label className="block">
                  <span className="mb-1.5 block text-[12px] leading-5 text-[#8C8C8C]">项目名称</span>
                  <Input
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    onBlur={() => saveInfo()}
                    aria-label="项目名称"
                    className="h-10 rounded-md border-[#E5E5E5] bg-white text-[13px] text-[#262626] shadow-none focus-visible:border-[#1890FF] focus-visible:ring-[#1890FF]/20"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <label className="block min-w-0">
                    <span className="mb-1.5 block text-[12px] text-[#8C8C8C]">需求来源人</span>
                    <Input
                      value={sourcePerson}
                      onChange={(e) => setSourcePerson(e.target.value)}
                      onBlur={() => saveInfo()}
                      placeholder="提出需求的人或业务部门"
                      aria-label="需求来源人"
                      className="h-10 rounded-md border-[#E5E5E5] bg-white text-[13px] text-[#262626]"
                    />
                  </label>
                  <label className="block min-w-0">
                    <span className="mb-1.5 block text-[12px] text-[#8C8C8C]">需求发起人</span>
                    <Input
                      value={`${role.actorName} · ${role.org}`}
                      disabled
                      readOnly
                      aria-label="需求发起人"
                      className="h-10 rounded-md border-[#E5E5E5] bg-[#FAFAFA] text-[13px] text-[#262626]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="min-w-0">
                    <span className="mb-1.5 block text-[12px] text-[#8C8C8C]">项目类型</span>
                    <Combobox
                      items={[...C05_PROJECT_TYPES]}
                      value={projectType}
                      onValueChange={(v) => {
                        setProjectType(v)
                        updateDemandWorkspaceInfo(project.id, {
                          name: projectName.trim(),
                          region: region.trim() || '华东',
                          projectType: v,
                          demandBackground: background.trim(),
                          cooperationScope: scope.trim() || background.trim(),
                          demandSourcePerson: sourcePerson.trim() || undefined,
                        })
                      }}
                    >
                      <ComboboxInput
                        placeholder="选择项目类型"
                        aria-label="项目类型"
                        className="h-10 rounded-lg"
                      />
                      <ComboboxContent>
                        <ComboboxEmpty>无匹配类型</ComboboxEmpty>
                        <ComboboxList>{(item) => item}</ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                  </div>
                  <div className="min-w-0">
                    <span className="mb-1.5 block text-[12px] text-[#8C8C8C]">区域</span>
                    <Combobox
                      items={[...C05_REGIONS]}
                      value={region}
                      onValueChange={(v) => {
                        setRegion(v)
                        updateDemandWorkspaceInfo(project.id, {
                          name: projectName.trim(),
                          region: v,
                          projectType: projectType.trim(),
                          demandBackground: background.trim(),
                          cooperationScope: scope.trim() || background.trim(),
                          demandSourcePerson: sourcePerson.trim() || undefined,
                        })
                      }}
                    >
                      <ComboboxInput
                        placeholder="选择区域"
                        aria-label="区域"
                        className="h-10 rounded-lg"
                      />
                      <ComboboxContent>
                        <ComboboxEmpty>无匹配区域</ComboboxEmpty>
                        <ComboboxList>{(item) => item}</ComboboxList>
                      </ComboboxContent>
                    </Combobox>
                  </div>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-[#8C8C8C]">需求描述</span>
                  <Textarea
                    value={background}
                    onChange={(e) => setBackground(e.target.value)}
                    onBlur={() => saveInfo()}
                    rows={4}
                    aria-label="需求描述"
                    placeholder="填写需求背景与说明…"
                    className="min-h-[96px] rounded-md border-[#E5E5E5] bg-white text-[13px] text-[#262626]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-[#8C8C8C]">合作范围</span>
                  <Textarea
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                    onBlur={() => saveInfo()}
                    rows={2}
                    aria-label="合作范围"
                    placeholder="可与需求描述一致，或单独补充"
                    className="min-h-[64px] rounded-md border-[#E5E5E5] bg-white text-[13px] text-[#262626]"
                  />
                </label>

                {!commerceView ? (
                  <DemandFlowNodesEditor project={project} readOnly={false} />
                ) : null}

                {!submitValidation.ok ? (
                  <p className="text-[11px] text-[#A1A1AA]">
                    提交前需齐备：{submitValidation.errors.join('、')}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 text-[12px] text-[#66717D]">项目名称</div>
                  <div className="text-[13px] font-medium text-[#1F2A37]">{project.name}</div>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <div className="mb-1.5 text-[12px] text-[#66717D]">需求来源人</div>
                    <div className="text-[13px] font-medium text-[#1F2A37]">
                      {resolvedSource || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[12px] text-[#66717D]">需求发起人</div>
                    <div className="text-[13px] font-medium text-[#1F2A37]">
                      {role.actorName} · {role.org}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <div className="mb-1.5 text-[12px] text-[#66717D]">项目类型</div>
                    <div className="text-[13px] font-medium text-[#1F2A37]">
                      {demandMeta?.projectType || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[12px] text-[#66717D]">区域</div>
                    <div className="text-[13px] font-medium text-[#1F2A37]">
                      {project.region || '—'}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 text-[12px] text-[#66717D]">需求描述</div>
                  <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#1F2A37]">
                    {demandMeta?.demandBackground?.trim() || '暂无需求说明'}
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 text-[12px] text-[#66717D]">合作范围</div>
                  <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#1F2A37]">
                    {demandMeta?.cooperationScope?.trim() || '—'}
                  </div>
                </div>
                {!commerceView ? <DemandFlowNodesEditor project={project} readOnly /> : null}
              </div>
            )}

            {!commerceView ? (
              <div className="mt-6 grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
                <DemandDocumentList
                  documents={terminalDocuments}
                  canUpload={canEditFields}
                  onUpload={(file) => addTerminalVerificationDocument(project.id, file)}
                  onDelete={(doc) => removeDemandDocument(project.id, doc.id)}
                  fileInputRef={terminalFileRef}
                  title="终端文件"
                  emptyLabel="暂无终端文件"
                  accept=".csv,.xlsx,.xls"
                />

                <DemandDocumentList
                  documents={stageDocuments}
                  canUpload={canEditFields}
                  onUpload={(file) => addDemandDocument(project.id, file)}
                  onDelete={(doc) => removeDemandDocument(project.id, doc.id)}
                  fileInputRef={fileRef}
                  title="其他文件"
                  emptyLabel="暂无其他文件"
                />
              </div>
            ) : null}
          </div>
      </main>

      <DemandHandoffDialog
        projectId={project.id}
        projectName={project.name}
        open={handoffOpen}
        onOpenChange={setHandoffOpen}
        validation={handoffValidation}
        onCompleted={() => {
          goToFeasibilityAfterSuccess(role.actorName)
        }}
      />

      {returnOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
            <h3 className="text-[14px] font-semibold text-[#18181B]">退回补充</h3>
            <p className="mt-1 text-[12px] text-[#71717A]">请填写退回原因（必填）。</p>
            <textarea
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              rows={3}
              className="mt-2 w-full rounded-md border border-border bg-white px-3 py-2 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
              placeholder="说明需要补充的内容…"
            />
            <div className="mt-3 flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setReturnOpen(false)}>
                取消
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!returnReason.trim()}
                onClick={() => {
                  const result = returnDemandForSupplement(project.id, returnReason)
                  if (!result) return
                  setReturnOpen(false)
                  setDoneBanner('已退回补充，需求负责人可继续完善后重新提交。')
                }}
              >
                确认退回
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {leavingToFeasibility ? (
        <div
          className="ui-handoff-veil absolute inset-0 z-30 flex items-center justify-center bg-[#F0FDF4]/55 px-4 backdrop-blur-[2px]"
          role="status"
          aria-live="polite"
        >
          <div className="ui-handoff-card w-full max-w-[300px] rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-5 text-center shadow-[0_12px_40px_rgba(22,101,52,0.12)]">
            <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-white text-[#166534] ring-1 ring-[#86EFAC]">
              <Check size={18} aria-hidden />
            </span>
            <p className="mt-3 text-[14px] font-semibold text-[#166534]">提交成功</p>
            <p className="mt-1 text-[12px] leading-5 text-[#3F6B4A]">
              已交给 {leavingToFeasibility.confirmWith}
              <br />
              即将进入{leavingToFeasibility.nextName}…
            </p>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function StatusBadge({ label }: { label: string }) {
  const done = label === '已完成'
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1.5 rounded px-2 text-[12px] font-medium leading-[22px]',
        done ? 'bg-[#F6FFED] text-[#389E0D]' : 'bg-[#E6F4FF] text-[#1890FF]',
      )}
    >
      <span
        className={cn('size-[6px] shrink-0 rounded-full', done ? 'bg-[#52C41A]' : 'bg-[#1890FF]')}
        aria-hidden
      />
      {label}
    </span>
  )
}

function DemandFlowNodesEditor({
  project,
  readOnly = false,
}: {
  project: Project
  readOnly?: boolean
}) {
  const flow = readProjectFlow(project)
  const [selected, setSelected] = useState<StageId[]>(flow.selected)
  const [includeIndicator, setIncludeIndicator] = useState(flow.approvalType === '指标审批')

  useEffect(() => {
    const next = readProjectFlow(project)
    setSelected(next.selected)
    setIncludeIndicator(next.approvalType === '指标审批')
  }, [project.id, project.stages])

  const persist = (nextSelected: StageId[], nextInclude: boolean) => {
    if (readOnly) return
    const include = showsIncludeIndicatorCalc(nextSelected) ? nextInclude : false
    setSelected(nextSelected)
    setIncludeIndicator(include)
    saveTerminalFlowConfig(project.id, {
      includeIndicatorCalc: include,
      selectedStageIds: nextSelected,
    })
  }

  return (
    <section className="space-y-2 rounded-lg border border-[#E8ECF0] bg-[#FAFBFC] px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[13px] font-medium text-[#1F2A37]">流程节点</div>
        {readOnly ? <span className="text-[11px] text-[#71717A]">已提交 · 只读</span> : null}
      </div>
      <p className="text-[11px] text-[#71717A]">
        {readOnly
          ? '需求已提交确认，流程节点仅供查看。'
          : '选择本项目需要的节点，均可按需勾选或取消。'}
      </p>
      <FlowConfigFields
        selected={selected}
        onSelectedChange={readOnly ? undefined : (next) => persist(next, includeIndicator)}
        disabled={readOnly}
        layout="chips"
        project={project}
      />
      {showsIncludeIndicatorCalc(selected) ? (
        <IncludeIndicatorCalcFields
          value={includeIndicator}
          onChange={readOnly ? undefined : (next) => persist(selected, next)}
          disabled={readOnly}
        />
      ) : null}
    </section>
  )
}
