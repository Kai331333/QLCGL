import { useEffect, useRef, useState, type RefObject } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Project, StageId } from '@/data/types'
import { getStage } from '@/data/stages'
import {
  compareActivitiesByTime,
  getStageActivities,
  getStageOutcomeSummary,
  getStageSubsteps,
} from '@/data/stageActivity'
import { MetaRow, ReadonlyMark, SectionLabel } from '../shared'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { OwnerContact } from '@/concepts/concept05/contacts/OwnerContact'
import { concept05ShowsDeadlines } from '@/concepts/concept05/roleJourney/permissions'
import {
  canEditIncludeIndicatorCalc,
  FlowConfigFields,
  IncludeIndicatorCalcFields,
  readProjectFlow,
  showsIncludeIndicatorCalc,
} from '@/concepts/concept05/roleJourney/FlowConfigDialog'
import {
  endProject,
  getConcept05Project,
  isProjectEnded,
  isSessionCreatedProject,
  requestStageSupplement,
  saveTerminalFlowConfig,
  submitApprovalStage,
  submitAdminAgreementFeedback,
  submitMoguAgreementFeedback,
  submitPolicyStage,
  submitTerminalStage,
  recordTerminalActivity,
  submitWangYueAgreementFeedback,
  useDemandBucket,
} from '@/concepts/concept05/roleJourney/projectStore'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import {
  canSubmitContractStage,
  isCentralCommerceRole,
  isReadonlyAdminRole,
  isRegionalCommerceRole,
} from '@/concepts/concept05/roleJourney/permissions'
import { cn } from '@/lib/utils'
import {
  approvalOwnersFor,
  ApprovalPathPanel,
  exportDistributionRelationCsv,
  exportTerminalVerificationCsv,
  PolicyFilePanel,
  RebateCalcPanel,
  TerminalRelationPanel,
  TerminalVerificationRail,
} from '../process/ProcessStagePanels'
import { StageAdvanceNotice } from './StageAdvanceNotice'
import { StageActivityScroll } from './StageActivityScroll'
import { StageActivityTimeline } from './StageActivityTimeline'
import { StageWorkspaceShell } from './StageWorkspaceShell'
import { SubStageProgress } from './SubStageProgress'
import { AgreementSignPanel } from './AgreementSignPanel'
import { Download, Upload } from '@/icons/lucide'

type Actions = {
  versionId: string | null
  setVersionId: (id: string) => void
  taskId: string | null
  setTaskId: (id: string) => void
  onAction: (actionId: string) => void
  requestInfo: () => void
}

/**
 * Layout A shared template for non-pilot stages:
 * LEFT Activity Timeline · RIGHT Working Canvas.
 */
export function LayoutAStageDetail({
  project,
  stageId,
  actions,
}: {
  project: Project
  stageId: StageId
  actions: Actions
  scrollParentRef?: RefObject<HTMLElement | null>
}) {
  const stage = project.stages.find((s) => s.id === stageId)!
  const bucket = useDemandBucket(project.id)
  const activities = [
    ...bucket.activities
      .filter((item) => item.stageId === stageId)
      .map((item) => ({
        id: item.id,
        projectId: item.projectId,
        stageId,
        timestamp: item.timestamp,
        sortKey: item.sortKey,
        actor: item.actor,
        action: item.action,
        outcome: item.result,
        relatedRecord: item.related,
      })),
    ...(isSessionCreatedProject(project.id)
      ? []
      : getStageActivities(project.id, stageId, stage.status)),
  ].sort(compareActivitiesByTime)
  const meta = getStage(stageId)
  const outcome = getStageOutcomeSummary(project.id, stageId, stage)
  const substeps = getStageSubsteps(project.id, stageId, stage)
  const owner = stage.owner || stage.pendingWith || project.pendingWith
  const isFuture = stage.status === '未开始'
  const isPayment = stageId === 'payment'
  const hasProcessPanel =
    stageId === 'terminal' || stageId === 'policy' || stageId === 'approval' || stageId === 'contract' || isPayment
  const statusLabel = stage.progressLabel ? `${stage.status} · ${stage.progressLabel}` : stage.status
  const [supplementOpen, setSupplementOpen] = useState(false)
  const [supplementNote, setSupplementNote] = useState('')
  const [advanceOpen, setAdvanceOpen] = useState(false)
  const [advanceNotice, setAdvanceNotice] = useState({ nextStageName: '', handedTo: '' })
  const [terminalLogOpen, setTerminalLogOpen] = useState(false)
  const [terminalFlowConfirmOpen, setTerminalFlowConfirmOpen] = useState(false)
  const [advanceFlowSelected, setAdvanceFlowSelected] = useState<StageId[]>([])
  const [advanceIncludeIndicator, setAdvanceIncludeIndicator] = useState(false)
  const [terminalDownloadOpen, setTerminalDownloadOpen] = useState(false)
  const [terminalImportOpen, setTerminalImportOpen] = useState(false)
  const terminalImportInputRef = useRef<HTMLInputElement>(null)
  const terminalImportKindRef = useRef<'terminal' | 'distribution' | null>(null)
  const [approvalMissingOpen, setApprovalMissingOpen] = useState(false)
  const [approvalMissingOwners, setApprovalMissingOwners] = useState<string[]>([])
  const [approvalMissingReason, setApprovalMissingReason] = useState('')
  const [approvalMissingError, setApprovalMissingError] = useState<string | null>(null)
  const advanceTimer = useRef<number | null>(null)
  const navigate = useNavigate()
  const role = useConcept05Role()
  const terminalStageDone =
    project.stages.find((s) => s.id === 'terminal')?.status === '已完成'
  const terminalReady =
    stageId === 'terminal' &&
    isCentralCommerceRole() &&
    project.currentStageId === 'terminal' &&
    !terminalStageDone &&
    !bucket.meta?.ended &&
    !isProjectEnded(project.id)
  const policyReady =
    stageId === 'policy' &&
    isCentralCommerceRole() &&
    project.currentStageId === 'policy' &&
    !bucket.meta?.ended
  const projectEnded = Boolean(bucket.meta?.ended) || isProjectEnded(project.id)
  const approvalReady =
    stageId === 'approval' &&
    isCentralCommerceRole() &&
    project.currentStageId === 'approval' &&
    !projectEnded
  const contractStageDone =
    project.stages.find((s) => s.id === 'contract')?.status === '已完成'
  const wangYueAgreementLocked = Boolean(bucket.meta?.wangYueAgreementLocked)
  const moguAgreementLocked = Boolean(bucket.meta?.moguAgreementLocked)
  const adminAgreementLocked = Boolean(bucket.meta?.adminAgreementLocked)
  // 王悦 / 蘑菇 / 超级管理员提交互相独立.
  const contractReady =
    stageId === 'contract' &&
    canSubmitContractStage() &&
    project.currentStageId === 'contract' &&
    !projectEnded &&
    (isRegionalCommerceRole()
      ? !wangYueAgreementLocked
      : isReadonlyAdminRole()
        ? !moguAgreementLocked
        : !adminAgreementLocked && !contractStageDone)
  const paymentSkipped = Boolean(project.stages.find((s) => s.id === 'payment')?.skipped)
  const canEndProject =
    stageId === 'payment' &&
    isCentralCommerceRole() &&
    (project.currentStageId === 'payment' || paymentSkipped) &&
    !projectEnded
  /** 返利计算已跳过时，超级管理员在协议签署页提交旁可结束项目. */
  const showContractProjectEnd =
    stageId === 'contract' && isCentralCommerceRole() && paymentSkipped
  const canEndFromContract = showContractProjectEnd && !projectEnded
  const showTerminalSubmit = isCentralCommerceRole()
  const wangYueTerminalLocked = Boolean(bucket.meta?.terminalBizFeedbackLocked)
  const showPolicySubmit = isCentralCommerceRole()
  const showApprovalSubmit = isCentralCommerceRole()
  const showContractSubmit = canSubmitContractStage()
  const showPaymentEnd = isCentralCommerceRole()

  useEffect(
    () => () => {
      if (advanceTimer.current != null) window.clearTimeout(advanceTimer.current)
    },
    [],
  )

  const openAdvance = (nextStageName: string, handedTo: string, nextStageId: StageId) => {
    const staying = nextStageId === stageId
    setAdvanceNotice({ nextStageName: staying ? '' : nextStageName, handedTo })
    setAdvanceOpen(true)
    if (advanceTimer.current != null) window.clearTimeout(advanceTimer.current)
    if (staying) return
    advanceTimer.current = window.setTimeout(() => {
      navigate(`/concept-05/projects/${project.id}?stage=${nextStageId}`)
    }, 2200)
  }

  const advanceIndicatorEditable = canEditIncludeIndicatorCalc(project)

  const submitTerminal = () => {
    if (!terminalReady) return
    const flow = readProjectFlow(project)
    setAdvanceFlowSelected(flow.selected)
    setAdvanceIncludeIndicator(
      bucket.meta?.includeIndicatorCalc ?? flow.approvalType === '指标审批',
    )
    setTerminalFlowConfirmOpen(true)
  }

  const confirmTerminalAdvance = () => {
    if (!terminalReady) return
    const include = showsIncludeIndicatorCalc(advanceFlowSelected)
      ? advanceIncludeIndicator
      : false
    saveTerminalFlowConfig(project.id, {
      includeIndicatorCalc: include,
      selectedStageIds: advanceFlowSelected,
    })
    const result = submitTerminalStage(project.id, { terminals: [], distributions: [] })
    if (!result.advanced) return
    setTerminalFlowConfirmOpen(false)
    const next = getConcept05Project(project.id)
    openAdvance(getStage(next?.currentStageId ?? 'policy').name, role.actorName, next?.currentStageId ?? 'policy')
  }

  const submitPolicy = () => {
    if (!policyReady) return
    const result = submitPolicyStage(project.id)
    if (!result.advanced) return
    const next = getConcept05Project(project.id)
    openAdvance(getStage(next?.currentStageId ?? 'approval').name, '中央商务', next?.currentStageId ?? 'approval')
  }

  const finishApprovalAdvance = (options?: {
    missingOwners?: string[]
    missingReason?: string
  }) => {
    if (!approvalReady) return
    const result = submitApprovalStage(project.id, options)
    if (!result.advanced) return
    setApprovalMissingOpen(false)
    setApprovalMissingOwners([])
    setApprovalMissingReason('')
    setApprovalMissingError(null)
    const next = getConcept05Project(project.id)
    openAdvance(
      getStage(next?.currentStageId ?? 'contract').name,
      role.actorName,
      next?.currentStageId ?? 'contract',
    )
  }

  const submitApproval = () => {
    if (!approvalReady) return
    const notes = bucket.meta?.approvalOwnerNotes ?? {}
    const missing = approvalOwnersFor(
      bucket.meta?.approvalApproverKeys,
      bucket.meta?.approvalOwnerLabels,
    ).filter((owner) => !(notes[owner.key] ?? '').trim()).map(
      (owner) => owner.title,
    )
    if (missing.length > 0) {
      setApprovalMissingOwners(missing)
      setApprovalMissingReason('')
      setApprovalMissingError(null)
      setApprovalMissingOpen(true)
      return
    }
    finishApprovalAdvance()
  }

  const submitContract = () => {
    if (!contractReady) return
    // 王悦 / 蘑菇 / 超级管理员各自提交互不影响；未跳过返利时管理员提交才推进节点.
    if (isRegionalCommerceRole()) {
      submitWangYueAgreementFeedback(project.id)
      return
    }
    if (isReadonlyAdminRole()) {
      submitMoguAgreementFeedback(project.id)
      return
    }
    const result = submitAdminAgreementFeedback(project.id)
    if (!result.locked) return
    if (!result.advanced) return
    const next = getConcept05Project(project.id)
    openAdvance(getStage(next?.currentStageId ?? 'payment').name, '财务', next?.currentStageId ?? 'payment')
  }

  const finishProject = () => {
    if (!canEndProject && !canEndFromContract) return
    const result = endProject(project.id)
    if (!result.ended) return
  }

  const badgeText =
    statusLabel === '已完成' ||
    stage.status === '已完成' ||
    (stageId === 'terminal' && isRegionalCommerceRole() && wangYueTerminalLocked)
      ? '已完成'
      : '进行中'
  const terminalActions = (
    <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
      {isRegionalCommerceRole() ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="导入"
          className="size-8 px-0 border-[#E3E7EA]"
          onClick={() => setTerminalImportOpen(true)}
        >
          <Upload size={14} aria-hidden />
        </Button>
      ) : null}
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label="下载"
        className="size-8 px-0 border-[#E3E7EA]"
        onClick={() => setTerminalDownloadOpen(true)}
      >
        <Download size={14} aria-hidden />
      </Button>
      {showTerminalSubmit ? (
        <Button
          type="button"
          size="sm"
          disabled={!terminalReady}
          onClick={submitTerminal}
          className={cn(
            'h-8 rounded-md bg-[#E20044] px-3.5 text-[13px] font-medium text-white hover:bg-[#C4003B]',
            'disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#E4E4E7]',
          )}
        >
          进入下一步
        </Button>
      ) : null}
    </div>
  )

  return (
    <>
    <StageWorkspaceShell
      header={
        stageId === 'terminal' ? undefined : (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-semibold leading-6 text-[#262626]">{meta.name}</h2>
              <span
                className={cn(
                  'inline-flex h-[22px] items-center gap-1.5 rounded px-2 text-[12px] font-medium leading-[22px]',
                  badgeText === '已完成'
                    ? 'bg-[#F6FFED] text-[#389E0D]'
                    : 'bg-[#E6F4FF] text-[#1890FF]',
                )}
              >
                <span
                  className={cn(
                    'size-[6px] shrink-0 rounded-full',
                    badgeText === '已完成' ? 'bg-[#52C41A]' : 'bg-[#1890FF]',
                  )}
                  aria-hidden
                />
                {badgeText}
              </span>
              {owner ? (
                <span className="inline-flex items-center gap-1 text-[12px] text-[#8C8C8C]">
                  <span>阶段负责人</span>
                  <OwnerContact name={String(owner)} />
                </span>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {stageId === 'policy' && showPolicySubmit ? (
              <Button
                type="button"
                size="sm"
                disabled={!policyReady}
                onClick={submitPolicy}
                className={cn(
                  'h-8 rounded-md bg-[#E20044] px-3.5 text-[13px] font-medium text-white hover:bg-[#C4003B]',
                  'disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#E4E4E7]',
                )}
              >
                进入下一步
              </Button>
            ) : stageId === 'approval' && showApprovalSubmit ? (
              <Button
                type="button"
                size="sm"
                disabled={!approvalReady}
                onClick={submitApproval}
                className={cn(
                  'h-8 rounded-md bg-[#E20044] px-3.5 text-[13px] font-medium text-white hover:bg-[#C4003B]',
                  'disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#E4E4E7]',
                )}
              >
                进入下一步
              </Button>
            ) : stageId === 'contract' && (showContractSubmit || showContractProjectEnd) ? (
              <>
                {showContractSubmit ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={!contractReady}
                    onClick={submitContract}
                    className={cn(
                      'h-8 rounded-md bg-[#E20044] px-3.5 text-[13px] font-medium text-white hover:bg-[#C4003B]',
                      'disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#E4E4E7]',
                    )}
                  >
                    {isCentralCommerceRole() ? '进入下一步' : '提交'}
                  </Button>
                ) : null}
                {showContractProjectEnd ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={!canEndFromContract}
                    onClick={finishProject}
                    className={cn(
                      'h-8 rounded-md bg-[#E20044] px-3.5 text-[13px] font-medium text-white hover:bg-[#C4003B]',
                      'disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#E4E4E7]',
                    )}
                  >
                    {projectEnded ? '已结束' : '项目结束'}
                  </Button>
                ) : null}
              </>
            ) : stageId === 'payment' && showPaymentEnd ? (
              <Button
                type="button"
                size="sm"
                disabled={!canEndProject}
                onClick={finishProject}
                className={cn(
                  'h-7 px-3 text-[12px]',
                  'disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#E4E4E7]',
                )}
              >
                {projectEnded ? '已结束' : '项目结束'}
              </Button>
            ) : (
              <ReadonlyMark stageId={stageId} />
            )}
          </div>
        </div>
        )
      }
      left={
        stageId === 'contract' ? null : stageId === 'terminal' ? (
          <TerminalVerificationRail
            projectId={project.id}
            onOpenActivity={() => setTerminalLogOpen(true)}
          />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col pt-3">
            <StageActivityScroll className="pt-0.5">
              <StageActivityTimeline activities={activities} />
            </StageActivityScroll>
          </div>
        )
      }
      canvas={
        <div className={cn('space-y-5', stageId === 'terminal' ? 'pt-5' : 'pt-3')}>
          {stageId === 'terminal' ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[16px] font-semibold leading-6 text-[#262626]">{meta.name}</h2>
              <span
                className={cn(
                  'inline-flex h-[22px] items-center gap-1.5 rounded px-2 text-[12px] font-medium leading-[22px]',
                  badgeText === '已完成'
                    ? 'bg-[#F6FFED] text-[#389E0D]'
                    : 'bg-[#E6F4FF] text-[#1890FF]',
                )}
              >
                <span
                  className={cn(
                    'size-[6px] shrink-0 rounded-full',
                    badgeText === '已完成' ? 'bg-[#52C41A]' : 'bg-[#1890FF]',
                  )}
                  aria-hidden
                />
                {badgeText}
              </span>
              {terminalActions}
            </div>
          ) : null}
          {stageId !== 'terminal' &&
          stageId !== 'policy' &&
          stageId !== 'approval' &&
          stageId !== 'contract' &&
          !isPayment ? (
            <section>
              <SectionLabel>阶段摘要</SectionLabel>
                <div className="grid grid-cols-2 gap-x-8 gap-y-3 md:grid-cols-4">
                  <MetaRow label="状态" value={stage.status} />
                  {owner ? (
                    <MetaRow label="负责人" value={<OwnerContact name={String(owner)} />} />
                  ) : null}
                  {outcome ? <MetaRow label="完成结果" value={outcome.outcome} /> : null}
                  {outcome ? <MetaRow label="完成时间" value={outcome.completedAt} /> : null}
                  {!outcome && concept05ShowsDeadlines() && stage.deadline ? (
                    <MetaRow label="节点" value={stage.deadline} />
                  ) : null}
                  {!outcome && stage.dwellDays != null ? (
                    <MetaRow label="阶段停留" value={`${stage.dwellDays} 天`} />
                  ) : null}
                  {!outcome && stage.progressLabel ? (
                    <MetaRow label="当前进度" value={stage.progressLabel} />
                  ) : null}
                </div>
              {stage.blocker ? (
                <p className="mt-3 border border-border bg-[#f1f1ef] px-3 py-2 text-[12px] leading-relaxed">
                  {stage.blocker}
                </p>
              ) : null}
              {!outcome && stage.notes ? (
                <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">{stage.notes}</p>
              ) : null}
            </section>
          ) : null}

          {stageId === 'contract' ? <AgreementSignPanel projectId={project.id} /> : null}
          {stageId === 'terminal' ? <TerminalRelationPanel projectId={project.id} /> : null}
          {stageId === 'policy' ? <PolicyFilePanel projectId={project.id} /> : null}
          {stageId === 'approval' ? <ApprovalPathPanel projectId={project.id} /> : null}
          {isPayment ? <RebateCalcPanel projectId={project.id} stageStatus={stage.status} projectEnded={projectEnded} /> : null}

          {!hasProcessPanel && substeps && substeps.length > 0 ? <SubStageProgress steps={substeps} /> : null}

          {!isFuture &&
          stageId !== 'terminal' &&
          stageId !== 'policy' &&
          stageId !== 'approval' &&
          stageId !== 'contract' &&
          stageId !== 'payment' ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={projectEnded}
                onClick={() => setSupplementOpen(true)}
              >
                请求补充
              </Button>
            </div>
          ) : null}
          {supplementOpen ? (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
              <div className="w-full max-w-sm rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
                <h3 className="text-[14px] font-semibold text-[#18181B]">请求补充</h3>
                <p className="mt-1 text-[12px] text-[#71717A]">填写需要补充的内容，发送后记入阶段动态。</p>
                <textarea
                  value={supplementNote}
                  onChange={(event) => setSupplementNote(event.target.value)}
                  rows={3}
                  className="mt-2 w-full rounded-md border border-border bg-white px-3 py-2 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
                  placeholder="说明需要补充的内容…"
                />
                <div className="mt-3 flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSupplementOpen(false)
                      setSupplementNote('')
                    }}
                  >
                    取消
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      requestStageSupplement(project.id, stageId, supplementNote)
                      setSupplementOpen(false)
                      setSupplementNote('')
                    }}
                  >
                    发送
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      }
    />
      <StageAdvanceNotice
        open={advanceOpen}
        nextStageName={advanceNotice.nextStageName}
        handedTo={advanceNotice.handedTo}
      />
      {terminalLogOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="flex max-h-[min(560px,80vh)] w-full max-w-md flex-col rounded-lg border border-[#E4E4E7] bg-white shadow-lg">
            <div className="flex items-center justify-between gap-2 border-b border-[#E4E4E7] px-4 py-3">
              <h3 className="text-[14px] font-semibold text-[#18181B]">动态</h3>
              <Button type="button" variant="outline" size="sm" onClick={() => setTerminalLogOpen(false)}>
                关闭
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              <StageActivityTimeline activities={activities} />
            </div>
          </div>
        </div>
      ) : null}
      {terminalImportOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
            <h3 className="text-[14px] font-semibold text-[#18181B]">选择导入内容</h3>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-lg border border-[#E4E4E7] px-3 py-3 text-left transition-colors hover:border-[#18181B] hover:bg-[#FAFAFA]"
                onClick={() => {
                  terminalImportKindRef.current = 'terminal'
                  terminalImportInputRef.current?.click()
                }}
              >
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#FAFAFA] text-[#18181B] ring-1 ring-[#E4E4E7]">
                  <Upload size={16} aria-hidden />
                </span>
                <span className="text-[13px] font-medium text-[#18181B]">终端验证表</span>
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-lg border border-[#E4E4E7] px-3 py-3 text-left transition-colors hover:border-[#18181B] hover:bg-[#FAFAFA]"
                onClick={() => {
                  terminalImportKindRef.current = 'distribution'
                  terminalImportInputRef.current?.click()
                }}
              >
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#FAFAFA] text-[#18181B] ring-1 ring-[#E4E4E7]">
                  <Upload size={16} aria-hidden />
                </span>
                <span className="text-[13px] font-medium text-[#18181B]">配送关系表</span>
              </button>
            </div>
            <input
              ref={terminalImportInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                const kind = terminalImportKindRef.current
                if (file && kind) {
                  recordTerminalActivity(
                    project.id,
                    kind === 'terminal'
                      ? `导入终端验证表：${file.name}`
                      : `导入配送关系表：${file.name}`,
                  )
                  setTerminalImportOpen(false)
                  terminalImportKindRef.current = null
                }
                event.target.value = ''
              }}
            />
            <div className="mt-4 flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setTerminalImportOpen(false)
                  terminalImportKindRef.current = null
                }}
              >
                取消
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      {terminalDownloadOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
            <h3 className="text-[14px] font-semibold text-[#18181B]">选择下载内容</h3>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-lg border border-[#E4E4E7] px-3 py-3 text-left transition-colors hover:border-[#18181B] hover:bg-[#FAFAFA]"
                onClick={() => {
                  exportTerminalVerificationCsv()
                  setTerminalDownloadOpen(false)
                }}
              >
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#FAFAFA] text-[#18181B] ring-1 ring-[#E4E4E7]">
                  <Download size={16} aria-hidden />
                </span>
                <span className="text-[13px] font-medium text-[#18181B]">终端验证表</span>
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-lg border border-[#E4E4E7] px-3 py-3 text-left transition-colors hover:border-[#18181B] hover:bg-[#FAFAFA]"
                onClick={() => {
                  exportDistributionRelationCsv(project.id)
                  setTerminalDownloadOpen(false)
                }}
              >
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#FAFAFA] text-[#18181B] ring-1 ring-[#E4E4E7]">
                  <Download size={16} aria-hidden />
                </span>
                <span className="text-[13px] font-medium text-[#18181B]">配送关系表</span>
              </button>
            </div>
            <div className="mt-4 flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTerminalDownloadOpen(false)}
              >
                取消
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      {approvalMissingOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
            <h3 className="text-[14px] font-semibold text-[#18181B]">确认进入下一步？</h3>
            <p className="mt-2 text-[13px] leading-5 text-[#595959]">
              以下负责人尚未填写意见与备注：
              <span className="font-medium text-[#18181B]">
                {approvalMissingOwners.join('、')}
              </span>
              。确认仍要进入下一步吗？
            </p>
            <label className="mt-3 block space-y-1.5">
              <span className="text-[12px] font-medium text-[#262626]">
                未填写原因
                <span className="ml-0.5 text-[#B42318]" aria-hidden>
                  *
                </span>
              </span>
              <Textarea
                value={approvalMissingReason}
                rows={3}
                placeholder="请说明负责人未填写意见的原因…"
                onChange={(event) => {
                  setApprovalMissingReason(event.target.value)
                  if (event.target.value.trim()) setApprovalMissingError(null)
                }}
                className={cn(
                  'min-h-[84px] resize-y border-[#E3E7EA] text-[13px]',
                  approvalMissingError && 'border-[#FECACA]',
                )}
              />
              {approvalMissingError ? (
                <span className="text-[11px] text-[#B42318]" role="alert">
                  {approvalMissingError}
                </span>
              ) : null}
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setApprovalMissingOpen(false)
                  setApprovalMissingError(null)
                }}
              >
                取消
              </Button>
              <Button
                type="button"
                size="sm"
                className="bg-[#E20044] text-white hover:bg-[#C4003B]"
                onClick={() => {
                  if (!approvalMissingReason.trim()) {
                    setApprovalMissingError('请填写未填写原因')
                    return
                  }
                  finishApprovalAdvance({
                    missingOwners: approvalMissingOwners,
                    missingReason: approvalMissingReason.trim(),
                  })
                }}
              >
                确认
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      {terminalFlowConfirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-lg rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
            <h3 className="text-[14px] font-semibold text-[#18181B]">确认流程节点</h3>
            <div className="mt-4 space-y-3 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-3">
              <div className="text-[13px] font-medium text-foreground">流程节点</div>
              <FlowConfigFields
                selected={advanceFlowSelected}
                onSelectedChange={(next) => {
                  setAdvanceFlowSelected(next)
                  if (!showsIncludeIndicatorCalc(next)) setAdvanceIncludeIndicator(false)
                }}
                layout="chips"
                project={project}
              />
              {showsIncludeIndicatorCalc(advanceFlowSelected) ? (
                <IncludeIndicatorCalcFields
                  value={advanceIncludeIndicator}
                  onChange={setAdvanceIncludeIndicator}
                  disabled={!advanceIndicatorEditable}
                  name={`terminal-advance-include-${project.id}`}
                />
              ) : null}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTerminalFlowConfirmOpen(false)}
              >
                取消
              </Button>
              <Button type="button" size="sm" onClick={confirmTerminalAdvance}>
                确认
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
