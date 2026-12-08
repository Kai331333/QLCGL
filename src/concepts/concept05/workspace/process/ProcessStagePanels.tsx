import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  addApprovalOwnerFile,
  addPaymentDocument,
  addPaymentNote,
  addPolicyFile,
  addTerminalArchiveFiles,
  addTerminalFeedbackComment,
  addApprovalOwnerNote,
  addPolicyNote,
  removeApprovalOwnerNote,
  removePolicyNote,
  distributionMatrixKey,
  finalizeTerminalVerification,
  getConcept05Project,
  getDemandMeta,
  approvalOwnerTitle,
  readApprovalOwnerKeys,
  publishTerminalTask,
  recordTerminalActivity,
  removeApprovalOwnerFile,
  removePaymentDocument,
  removePaymentNote,
  removePolicyFile,
  removeTerminalArchiveFile,
  setAllTerminalBizFeedback,
  setDistributionMatrixCell,
  setPaymentFrequency,
  setPaymentQuarter,
  setPaymentSummaryStatus,
  PAYMENT_QUARTER_KEYS,
  PAYMENT_QUARTER_STATUSES,
  setTerminalBizFeedback,
  setTerminalBizRejectReason,
  setTerminalDecision,
  setTerminalDecisionsBatch,
  setTerminalFeedbackDeadline,
  submitDistributionFeedback,
  submitTerminalBizFeedback,
  useConcept05Project,
  useDemandBucket,
  type ApprovalOwnerKey,
  type PaymentQuarterKey,
  type PaymentQuarterStatus,
  type PolicyDocFile,
  type TerminalArchiveFile,
  type TerminalArchiveKind,
} from '@/concepts/concept05/roleJourney/projectStore'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import {
  canActAsWorkflowOwner,
  isCentralCommerceRole,
  isRegionalCommerceRole,
  regionalCommerceActorName,
} from '@/concepts/concept05/roleJourney/permissions'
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
import { Textarea } from '@/components/ui/textarea'
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FileIcon,
  History,
  Mail,
  Maximize2,
  SparklesIcon,
  Upload,
  UploadIcon,
  X,
} from '@/icons/lucide'
import { cn } from '@/lib/utils'
import { PAYMENT_SUMMARY } from '@/data/projectWorkspace'
import { DemandDocumentList } from '../demandPilot/DemandDocumentList'
import type { DemandPilotDocument } from '../demandPilot/demandPilotData'

const CONTENTS = [
  { key: 'compliance', title: '合规性', placeholder: '填写法务对合规要求的评估意见' },
  { key: 'business', title: '业务可行性', placeholder: '填写合作范围与需求是否足以立项' },
  { key: 'cost', title: '成本可承受性', placeholder: '填写 Controlling 确认后的成本意见' },
  { key: 'terminal', title: '终端可及性', placeholder: '填写是否存在可合作终端' },
] as const

export type FeasibilityContentKey = (typeof CONTENTS)[number]['key']
export type FeasibilityContents = Partial<Record<FeasibilityContentKey, string>>

const DEMO_ASSESSMENT_NAME = '可行性评估材料.txt'

const DEMO_ASSESSMENT_BODY = `合规性
法务已复核合作范围，未发现处方激励或账外利益。超长账期需在协议中单独披露，当前材料满足合规要求。

业务可行性
需求发起已明确华东民营医院的合作边界与产品准入范围，现有材料足以支持立项。

成本可承受性
Controlling 确认准入与配送费用处于年度预算内，成本可以承受。

终端可及性
目标区域内已有可合作终端。华东民营医院联盟总院与分院具备有效配送关系，可覆盖目标医院。
`

const READ_STEPS = ['读取材料', '识别评估项', '写入评估内容']

/** Read a template or free text and map each named section into the four fields. */
export function parseFeasibilityImport(raw: string): FeasibilityContents | null {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim()
  if (!text) return null
  const titles = [...CONTENTS].map((item) => item.title).sort((a, b) => b.length - a.length)
  const parts = text.split(new RegExp(`(${titles.join('|')})`, 'g'))
  const found: FeasibilityContents = {}
  for (let index = 1; index < parts.length; index += 2) {
    const item = CONTENTS.find((entry) => entry.title === parts[index])
    if (!item) continue
    const body = (parts[index + 1] ?? '').replace(/^[\s:：,，\t|]+/, '').trim()
    if (!body || body === '填写内容') continue
    found[item.key] = body
  }
  return CONTENTS.some((item) => found[item.key]) ? found : null
}

/** 可行性评估的四项内容，由评估负责人填写，或由智能读取写入。 */
export function FeasibilityDimensions({
  value,
  disabled,
  invalid,
  onChange,
  onImport,
}: {
  value: FeasibilityContents
  disabled?: boolean
  invalid?: boolean
  onChange: (key: FeasibilityContentKey, text: string) => void
  onImport?: (contents: FeasibilityContents) => void
}) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'upload' | 'paste'>('upload')
  const [step, setStep] = useState<'input' | 'parsing'>('input')
  const [demoSelected, setDemoSelected] = useState(false)
  const [pasted, setPasted] = useState('')
  const [pendingText, setPendingText] = useState('')
  const [parseIdx, setParseIdx] = useState(0)
  const [readError, setReadError] = useState<string | null>(null)

  const resetReader = () => {
    setMode('upload')
    setStep('input')
    setDemoSelected(false)
    setPasted('')
    setPendingText('')
    setParseIdx(0)
    setReadError(null)
  }

  const closeReader = () => {
    setOpen(false)
    resetReader()
  }

  useEffect(() => {
    if (!open || step !== 'parsing') return
    const timers = READ_STEPS.map((_, index) => window.setTimeout(() => setParseIdx(index), index * 420))
    const done = window.setTimeout(() => {
      const parsed = parseFeasibilityImport(pendingText)
      if (!parsed) {
        setReadError('未识别到评估内容。正文需包含合规性、业务可行性、成本可承受性、终端可及性。')
        setStep('input')
        return
      }
      onImport?.(parsed)
      closeReader()
    }, READ_STEPS.length * 420 + 180)
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      window.clearTimeout(done)
    }
  }, [open, step, pendingText])

  const ready = mode === 'upload' ? demoSelected : pasted.trim().length > 0

  const startRead = () => {
    setPendingText(mode === 'upload' ? DEMO_ASSESSMENT_BODY : pasted)
    setReadError(null)
    setParseIdx(0)
    setStep('parsing')
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold tracking-wide text-[#A1A1AA]">评估内容</h3>
        {!disabled ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1.5 px-2.5 text-[12px]"
            onClick={() => {
              resetReader()
              setOpen(true)
            }}
          >
            <SparklesIcon size={13} aria-hidden />
            智能读取
          </Button>
        ) : null}
      </div>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) closeReader()
          else setOpen(true)
        }}
      >
        <DialogContent className="w-[min(560px,calc(100vw-2rem))]">
          <DialogHeader>
            <DialogTitle>智能读取</DialogTitle>
            <DialogDescription>上传评估材料或粘贴正文，解析后写入四项评估内容。</DialogDescription>
          </DialogHeader>
          <DialogBody>
            {step === 'input' ? (
              <div className="space-y-3">
                <Tabs value={mode} onValueChange={(next) => setMode(next as 'upload' | 'paste')} className="w-full gap-3">
                  <TabsList className="grid h-8 w-full grid-cols-2 p-[3px]">
                    <TabsTrigger value="upload" className="h-7 text-[12px]">
                      上传文件
                    </TabsTrigger>
                    <TabsTrigger value="paste" className="h-7 text-[12px]">
                      粘贴正文
                    </TabsTrigger>
                  </TabsList>
                  <div className="relative min-h-[168px]">
                    <TabsContent
                      value="upload"
                      forceMount
                      className={cn(
                        'absolute inset-0 mt-0 transition-opacity duration-150 ease-out',
                        mode === 'upload' ? 'opacity-100' : 'pointer-events-none opacity-0',
                      )}
                    >
                      {demoSelected ? (
                        <div className="flex h-full min-h-[168px] w-full items-center rounded-lg border border-dashed border-muted-foreground/25 bg-white px-4 py-4">
                          <div className="flex w-full items-center gap-3 text-left">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                              <FileIcon className="size-4 text-muted-foreground" aria-hidden />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[13px] font-medium text-foreground">{DEMO_ASSESSMENT_NAME}</div>
                              <div className="mt-0.5 text-[11px] text-muted-foreground">演示材料</div>
                            </div>
                            <button
                              type="button"
                              className="shrink-0 text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                              onClick={() => setDemoSelected(false)}
                            >
                              移除
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setDemoSelected(true)
                            setReadError(null)
                          }}
                          className="relative flex h-full min-h-[168px] w-full flex-col items-center justify-center rounded-lg border border-dashed border-muted-foreground/25 bg-white p-6 text-center transition-colors hover:border-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                        >
                          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                            <UploadIcon className="h-5 w-5 text-muted-foreground" aria-hidden />
                          </div>
                          <p className="text-[13px] font-medium text-foreground">上传评估材料</p>
                          <p className="mt-1 text-[12px] text-muted-foreground">支持 .txt</p>
                          <p className="mt-2 text-[12px] text-primary">点击选择演示材料</p>
                        </button>
                      )}
                    </TabsContent>
                    <TabsContent
                      value="paste"
                      forceMount
                      className={cn(
                        'absolute inset-0 mt-0 transition-opacity duration-150 ease-out',
                        mode === 'paste' ? 'opacity-100' : 'pointer-events-none opacity-0',
                      )}
                    >
                      <Textarea
                        value={pasted}
                        onChange={(event) => setPasted(event.target.value)}
                        placeholder="粘贴评估正文，需包含合规性、业务可行性、成本可承受性、终端可及性…"
                        aria-label="粘贴评估正文"
                        className="h-full min-h-[168px] w-full resize-none bg-white text-[13px]"
                      />
                    </TabsContent>
                  </div>
                </Tabs>
                {readError ? (
                  <p className="text-[12px] text-[#B91C1C]" role="alert">
                    {readError}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-2 py-2">
                {READ_STEPS.map((label, index) => (
                  <div
                    key={label}
                    className={cn('flex items-center gap-2 text-[13px]', index <= parseIdx ? 'text-[#18181B]' : 'text-[#A1A1AA]')}
                  >
                    <span className="tabular-nums text-[11px] text-[#A1A1AA]">{index + 1}</span>
                    {label}
                    {index === parseIdx ? <span className="text-[11px] text-[#71717A]">…</span> : null}
                  </div>
                ))}
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            {step === 'input' ? (
              <>
                <Button type="button" variant="outline" size="sm" onClick={closeReader}>
                  返回
                </Button>
                <Button type="button" size="sm" disabled={!ready} onClick={startRead} className="gap-1.5">
                  <SparklesIcon size={14} aria-hidden />
                  智能解析
                </Button>
              </>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={() => setStep('input')}>
                返回
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {CONTENTS.map((item) => (
          <label key={item.key} className="rounded-md border border-[#E4E4E7] bg-white px-3 py-2">
            <span className="text-[12px] font-medium text-[#18181B]">
              {item.title}
              <span className="ml-0.5 text-[#B42318]" aria-hidden>
                *
              </span>
            </span>
            <textarea
              value={value[item.key] ?? ''}
              disabled={disabled}
              rows={3}
              placeholder={item.placeholder}
              onChange={(event) => onChange(item.key, event.target.value)}
              className={`mt-1.5 w-full resize-y rounded-md border bg-white px-2 py-1.5 text-[12px] leading-relaxed text-[#18181B] outline-none placeholder:text-[#A1A1AA] disabled:bg-[#FAFAFA] ${
                invalid && !(value[item.key] ?? '').trim() ? 'border-[#FECACA]' : 'border-[#E4E4E7]'
              }`}
            />
          </label>
        ))}
      </div>
    </div>
  )
}

type Verdict = '通过' | '不通过'

type YilianLevel = '一级' | '二级' | '三级'

type TerminalCheckRow = {
  name: string
  province: string
  dealer: string
  commerce: string
  yilian: Verdict
  /** 易联反馈层级（演示：1–2 条带一级/二级/三级）. */
  yilianLevel?: YilianLevel
  biz: Verdict
  final: Verdict
  bu: Verdict
}

type RowDecision = { status: Verdict; reason?: string }
type RowMail = { id: string; name: string; url: string }

/** Ten terminals. 最终确认：易联与商务结论相同为通过，不同为不通过。 */
export const TERMINAL_CHECKS: TerminalCheckRow[] = [
  { name: '申城徐汇综合门诊', province: '浙江', dealer: '华东医药股份', commerce: '王悦', yilian: '通过', yilianLevel: '一级', biz: '通过', final: '通过', bu: '通过' },
  { name: '杭城西湖专科医院', province: '上海', dealer: '上药控股华东', commerce: '张倩', yilian: '通过', biz: '通过', final: '通过', bu: '通过' },
  { name: '甬江海曙门诊部', province: '广东', dealer: '广州医药集团', commerce: '陈浩', yilian: '通过', biz: '通过', final: '通过', bu: '通过' },
  { name: '苏城工业园区诊所', province: '广东', dealer: '深圳一致药业', commerce: '杨文', yilian: '通过', biz: '通过', final: '通过', bu: '通过' },
  { name: '宁城鼓楼社区医院', province: '北京', dealer: '国药控股华北', commerce: '王悦', yilian: '不通过', yilianLevel: '二级', biz: '不通过', final: '通过', bu: '通过' },
  { name: '温州鹿城合作门诊', province: '天津', dealer: '天津医药集团', commerce: '张倩', yilian: '不通过', biz: '不通过', final: '通过', bu: '通过' },
  { name: '金华婺城连锁终端', province: '重庆', dealer: '重庆医药股份', commerce: '陈浩', yilian: '通过', yilianLevel: '三级', biz: '不通过', final: '不通过', bu: '通过' },
  { name: '嘉兴南湖民营医院', province: '四川', dealer: '四川科伦商贸', commerce: '杨文', yilian: '不通过', biz: '通过', final: '不通过', bu: '通过' },
  { name: '穗城天河医疗中心', province: '浙江', dealer: '华东医药股份', commerce: '王悦', yilian: '通过', biz: '不通过', final: '不通过', bu: '通过' },
  { name: '榕城台江合作门诊', province: '福建', dealer: '广州医药集团', commerce: '张倩', yilian: '通过', biz: '通过', final: '通过', bu: '通过' },
]

/** 配送关系拒绝原因：两个常用项，其余走「其他」手填. */
const DISTRIBUTION_REJECT_REASONS = ['不在配送覆盖范围', '已有合作经销商'] as const

/** Shared dealer pool for 配送关系 — same list for 超管 / 王悦. */
const DISTRIBUTION_DEALERS = [
  '华东医药股份',
  '上药控股华东',
  '广州医药集团',
  '深圳一致药业',
  '国药控股华北',
] as const

const TERMINAL_DEALERS = [...DISTRIBUTION_DEALERS]

export const TERMINAL_ROW_KEYS = TERMINAL_CHECKS.map((row) => row.name)
export const DISTRIBUTION_ROW_KEYS = TERMINAL_DEALERS

function VerdictText({ value, level }: { value: Verdict; level?: YilianLevel }) {
  if (level) {
    return <span className="font-medium text-[#18181B]">{level}</span>
  }
  return (
    <span className={value === '通过' ? 'font-medium text-[#166534]' : 'font-medium text-[#B91C1C]'}>
      {value}
    </span>
  )
}

type RailItem = {
  id: string
  title: string
  meta: string
  done: boolean
}

type RailGroup = {
  n: string
  label: string
  /** Flat step: show meta under the title, no nested sub-items. */
  meta?: string
  done?: boolean
  items: RailItem[]
}

/** Left rail — 阶段动态 checklist; only major stages are numbered. */
export function TerminalVerificationRail({
  projectId,
  onOpenActivity,
}: {
  projectId: string
  onOpenActivity: () => void
}) {
  const bucket = useDemandBucket(projectId)
  const decisions = bucket.meta?.terminalDecisions ?? {}
  const bizFeedback = bucket.meta?.terminalBizFeedback ?? {}
  const bizPublished =
    isRegionalCommerceRole() || Boolean(bucket.meta?.terminalBizFeedbackLocked)
  const commerceName = regionalCommerceActorName()
  const scopedRows = isRegionalCommerceRole()
    ? TERMINAL_CHECKS.filter((row) => row.commerce === commerceName)
    : TERMINAL_CHECKS
  const total = scopedRows.length
  const listReady = total > 0
  const taskPublished = Boolean(bucket.meta?.terminalTaskPublished)
  const yilianCount = scopedRows.filter((row) => row.yilian === '通过' || row.yilian === '不通过').length
  const resolveRailBiz = (row: (typeof TERMINAL_CHECKS)[number]): Verdict | '未反馈' => {
    if (row.commerce === commerceName) {
      if (!bizPublished) return '未反馈'
      return bizFeedback[row.name] ?? '未反馈'
    }
    return row.biz
  }
  const bizCount = scopedRows.filter((row) => {
    const biz = resolveRailBiz(row)
    return biz === '通过' || biz === '不通过'
  }).length
  const comprehensiveCount = scopedRows.filter((row) => {
    const biz = resolveRailBiz(row)
    return (
      (row.yilian === '通过' || row.yilian === '不通过') &&
      (biz === '通过' || biz === '不通过')
    )
  }).length
  const finalCount = scopedRows.filter((row) => decisions[row.name]?.status).length
  const terminalFinalizedRail = Boolean(bucket.meta?.terminalFinalized)
  const matrix = bucket.meta?.distributionMatrix ?? {}
  const dealers = [...DISTRIBUTION_DEALERS]
  const distScopedRows = isRegionalCommerceRole()
    ? scopedRows
    : scopedRows.filter((row) => row.commerce === commerceName)
  /** 配送关系进度：最终定版后按最终确认「通过」计入. */
  const confirmedForDist = terminalFinalizedRail
    ? distScopedRows.filter((row) => decisions[row.name]?.status === '通过')
    : []
  const distDoneCount = confirmedForDist.filter((row) =>
    dealers.every((dealer) => {
      const cell = matrix[distributionMatrixKey(dealer, row.name)]
      return cell?.status === '通过' || cell?.status === '不通过'
    }),
  ).length
  const distTotal = confirmedForDist.length

  const groups: RailGroup[] = [
    {
      n: '1',
      label: '阶段准备',
      items: [
        {
          id: 'import',
          title: '导入终端验证表',
          meta: listReady ? ('已导入 · ' + total + '家终端') : '待导入',
          done: listReady,
        },
        {
          id: 'publish',
          title: '发布任务',
          meta: taskPublished ? '已发布' : '待发布',
          done: taskPublished,
        },
      ],
    },
    {
      n: '2',
      label: '终端验证',
      items: [
        {
          id: 'yilian',
          title: '易联结果',
          meta: yilianCount + '/' + total,
          done: total > 0 && yilianCount === total,
        },
        {
          id: 'biz',
          title: '商务结果',
          meta: bizCount + '/' + total,
          done: total > 0 && bizCount === total,
        },
        {
          id: 'comprehensive',
          title: '综合结果',
          meta: comprehensiveCount + '/' + total,
          done: total > 0 && comprehensiveCount === total,
        },
        {
          id: 'final',
          title: '最终确认',
          meta:
            finalCount === total && total > 0
              ? ('已确认 · ' + finalCount + '家')
              : finalCount + '/' + total,
          done: total > 0 && finalCount === total,
        },
      ],
    },
    {
      n: '3',
      label: '配送关系确认',
      meta: !terminalFinalizedRail
        ? '待最终定版'
        : distTotal > 0
          ? distDoneCount + '/' + distTotal
          : '无通过终端',
      done: terminalFinalizedRail && distTotal > 0 && distDoneCount === distTotal,
      items: [],
    },
  ]

  const orderedSteps = groups.flatMap((group) =>
    group.items.length > 0
      ? group.items.map((item) => ({ id: item.id, done: item.done, groupN: group.n }))
      : [{ id: `group-${group.n}`, done: Boolean(group.done), groupN: group.n }],
  )
  const activeStepId = orderedSteps.find((step) => !step.done)?.id ?? null
  const activeGroupN = orderedSteps.find((step) => step.id === activeStepId)?.groupN ?? null

  return (
    <aside className="flex min-h-0 flex-1 flex-col overflow-y-auto px-1 pt-3 pr-2">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold tracking-wide text-[#A1A1AA]">阶段动态</h3>
        <button
          type="button"
          aria-label="动态"
          onClick={onOpenActivity}
          className="inline-flex size-7 items-center justify-center rounded-md border border-[#E3E7EA] bg-white text-[#002D54] hover:bg-[#F4F7F9]"
        >
          <History size={14} aria-hidden />
        </button>
      </div>
      <div className="space-y-4">
        {groups.map((group) => {
          const groupActive = activeGroupN === group.n
          const flatActive = group.items.length === 0 && activeStepId === `group-${group.n}`
          return (
            <div key={group.n}>
              <div
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-1.5',
                  flatActive && 'bg-[#E8EEF4]',
                  group.meta != null ? '' : 'mb-1',
                )}
              >
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#18181B] text-[10px] font-semibold text-white">
                  {group.n}
                </span>
                <h4
                  className={cn(
                    'text-[13px] font-medium',
                    flatActive || groupActive ? 'text-[#002D54]' : 'text-[#262626]',
                  )}
                >
                  {group.label}
                </h4>
              </div>
              {group.meta != null ? (
                <div className="mt-0.5 ml-9 text-[12px] leading-5 text-[#8C8C8C]">{group.meta}</div>
              ) : (
                <ul className="ml-2.5 space-y-1 border-l border-[#E3E7EA] pl-3">
                  {group.items.map((item) => {
                    const active = item.id === activeStepId
                    return (
                      <li
                        key={item.id}
                        className={cn(
                          'min-w-0 rounded-md px-2 py-1.5 transition-colors',
                          active && 'bg-[#E8EEF4]',
                          item.done && !active && 'opacity-70',
                        )}
                      >
                        <div
                          className={cn(
                            'text-[13px] leading-5',
                            active ? 'font-medium text-[#002D54]' : 'text-[#262626]',
                          )}
                        >
                          {item.title}
                        </div>
                        <div
                          className={cn(
                            'mt-0.5 text-[12px] leading-5',
                            active ? 'text-[#E20044]' : 'text-[#8C8C8C]',
                          )}
                        >
                          {item.meta}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </aside>
  )
}

function downloadCsv(filename: string, lines: string[]) {
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function csvCell(value: string) {
  return `"${String(value).replace(/"/g, '""')}"`
}

/** 终端验证表导出. */
export function exportTerminalVerificationCsv() {
  const header = ['终端名称', '省份', '经销商', '商务', '易联结果', '商务结果', '最终确认', '综合结果']
  const lines = [
    header.map(csvCell).join(','),
    ...TERMINAL_CHECKS.map((row) => {
      const comprehensive =
        row.yilian === '不通过' || row.biz === '不通过' ? '不通过' : '通过'
      return [row.name, row.province, row.dealer, row.commerce, row.yilian, row.biz, row.final, comprehensive]
        .map(csvCell)
        .join(',')
    }),
  ]
  downloadCsv('终端验证.csv', lines)
}

/** 配送关系表导出（终端为行、经销商为列）；仅最终定版后、最终确认通过的王悦负责终端. */
export function exportDistributionRelationCsv(projectId: string) {
  const dealers = [...DISTRIBUTION_DEALERS]
  const meta = getDemandMeta(projectId)
  const matrix = meta?.distributionMatrix ?? {}
  const decisions = meta?.terminalDecisions ?? {}
  const commerceName = regionalCommerceActorName()
  const header = ['终端', '省份', '负责商务', ...dealers]
  const rows = Boolean(meta?.terminalFinalized)
    ? TERMINAL_CHECKS.filter(
        (row) => row.commerce === commerceName && decisions[row.name]?.status === '通过',
      )
    : []
  const lines = [
    header.map(csvCell).join(','),
    ...rows.map((row) => {
      const cells = dealers.map((dealer) => {
        const status = matrix[distributionMatrixKey(dealer, row.name)]?.status
        return status ?? ''
      })
      return [row.name, row.province, row.commerce, ...cells].map(csvCell).join(',')
    }),
  ]
  downloadCsv('配送关系表.csv', lines)
}

/** 终端验证主表：审批、提醒、沟通邮件、反馈截止与反馈信息. */
export function TerminalRelationPanel({ projectId }: { projectId: string }) {
  const bucket = useDemandBucket(projectId)
  const project = useConcept05Project(projectId)
  const role = useConcept05Role()
  const decisions = (bucket.meta?.terminalDecisions ?? {}) as Record<string, RowDecision>
  const bizFeedback = bucket.meta?.terminalBizFeedback ?? {}
  const deadlines = bucket.meta?.terminalFeedbackDeadlines ?? {}
  const commentsByTerminal = bucket.meta?.terminalFeedbackComments ?? {}
  const bizRejectReasons = bucket.meta?.terminalBizRejectReasons ?? {}
  const isWangYue = isRegionalCommerceRole()
  const isSteven = isCentralCommerceRole()
  const bizLocked = Boolean(bucket.meta?.terminalBizFeedbackLocked)
  const distributionLocked = Boolean(bucket.meta?.distributionFeedbackLocked)
  const canEditBiz = isWangYue && !bizLocked && !bucket.meta?.ended
  const terminalStageDone =
    project?.stages.find((s) => s.id === 'terminal')?.status === '已完成'
  const terminalFinalized = Boolean(bucket.meta?.terminalFinalized)
  /** 超级管理员提交审批 / 最终定版后锁定：通过 / 拒绝不可再改. */
  const finalLocked =
    Boolean(bucket.meta?.ended) ||
    project?.currentStageId !== 'terminal' ||
    terminalStageDone ||
    terminalFinalized
  const canEditFinal = isSteven && !finalLocked
  const canComment = (isSteven || isWangYue) && !bucket.meta?.ended
  const canEditDeadline = isSteven && !finalLocked
  const commerceName = regionalCommerceActorName()
  const sourceRows = isWangYue
    ? TERMINAL_CHECKS.filter((row) => row.commerce === commerceName)
    : TERMINAL_CHECKS
  const allFinalConfirmed =
    sourceRows.length > 0 &&
    sourceRows.every(
      (row) => decisions[row.name]?.status === '通过' || decisions[row.name]?.status === '不通过',
    )
  const canFinalize =
    isSteven &&
    allFinalConfirmed &&
    !terminalFinalized &&
    !bucket.meta?.ended &&
    project?.currentStageId === 'terminal' &&
    !terminalStageDone
  const taskPublished = Boolean(bucket.meta?.terminalTaskPublished)
  const canRepublishTask = Boolean(bucket.meta?.terminalTaskRepublishAllowed)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [draftComments, setDraftComments] = useState<Record<string, string>>({})
  const [mails, setMails] = useState<Record<string, RowMail[]>>({})
  const [mailName, setMailName] = useState<string | null>(null)
  const [commentsOpenFor, setCommentsOpenFor] = useState<string | null>(null)
  const [batchFeedbackOpen, setBatchFeedbackOpen] = useState(false)
  const [batchFeedbackText, setBatchFeedbackText] = useState('')
  const [publishOpen, setPublishOpen] = useState(false)
  const [publishForm, setPublishForm] = useState({
    emailAt: '',
    terminalDeadline: '',
    distributionDeadline: '',
    note: '',
  })
  const terminalListInputRef = useRef<HTMLInputElement>(null)
  const [distributionCollapsed, setDistributionCollapsed] = useState<Record<string, boolean>>({})
  const [distributionOtherReason, setDistributionOtherReason] = useState<Record<string, boolean>>({})
  const archiveDocs = {
    yilian: bucket.meta?.terminalArchiveDocs?.yilian ?? [],
    bu: bucket.meta?.terminalArchiveDocs?.bu ?? [],
  }
  /** 点叉 / 批量拒绝：商务批量拒绝、终审批量拒绝走反馈信息弹窗写驳回理由. */
  const [rejectPrompt, setRejectPrompt] = useState<{
    mode: 'biz' | 'final' | 'distribution'
    names: string[]
    dealer?: string
    terminal?: string
  } | null>(null)
  const [rejectDraft, setRejectDraft] = useState('')
  type SortKey = 'yilian' | 'biz' | 'comprehensive' | 'final'
  /** 可同时勾选多列：仅置顶「所选列全部不通过」的行，其余保持原顺序. */
  const [sortKeys, setSortKeys] = useState<SortKey[]>([])
  const distributionMatrix = bucket.meta?.distributionMatrix ?? {}
  const taskNote = bucket.meta?.terminalTaskConfig?.note?.trim() ?? ''

  /** 王悦提交前，管理员侧不展示其商务反馈. */
  const wangYueBizPublished = isWangYue || bizLocked

  const resolveBiz = (row: TerminalCheckRow): Verdict | '未反馈' => {
    if (row.commerce === commerceName) {
      if (!wangYueBizPublished) return '未反馈'
      return bizFeedback[row.name] ?? '未反馈'
    }
    return row.biz
  }

  const resolveComprehensive = (row: TerminalCheckRow): Verdict => {
    const biz = resolveBiz(row)
    if (row.yilian === '不通过' || biz === '不通过') return '不通过'
    return '通过'
  }

  const isRejectedOn = (row: TerminalCheckRow, key: SortKey) => {
    // 易联结果列带等级（一级/二级/三级）的行显示的是等级而非「不通过」，不参与置顶.
    if (key === 'yilian') return row.yilian === '不通过' && !row.yilianLevel
    if (key === 'biz') return resolveBiz(row) === '不通过'
    if (key === 'comprehensive') return resolveComprehensive(row) === '不通过'
    return decisions[row.name]?.status === '不通过'
  }

  const toggleSort = (key: SortKey) => {
    setSortKeys((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    )
  }

  const rows = sourceRows
    .filter((row) => {
      const text = `${row.name}${row.province}${row.dealer}${row.commerce}`.toLowerCase()
      if (query.trim() && !text.includes(query.trim().toLowerCase())) return false
      return true
    })
    .slice()
    .sort((a, b) => {
      if (sortKeys.length === 0) return 0
      const pinned = (row: TerminalCheckRow) =>
        sortKeys.every((key) => isRejectedOn(row, key)) ? 0 : 1
      return pinned(a) - pinned(b)
    })

  const selectedNames = rows.filter((row) => selected[row.name]).map((row) => row.name)
  const allVisibleSelected = rows.length > 0 && rows.every((row) => selected[row.name])

  /** 管理员配送关系表仅保留王悦负责终端；商务端本身已按负责人过滤. */
  const distributionSourceRows = isWangYue
    ? sourceRows
    : sourceRows.filter((row) => row.commerce === commerceName)
  /** 最终定版后，按管理员「最终确认」生成；仅「通过」的终端进入配送关系表. */
  const confirmedTerminalRows = terminalFinalized
    ? distributionSourceRows.filter((row) => decisions[row.name]?.status === '通过')
    : []
  const confirmedTerminals = confirmedTerminalRows.map((row) => row.name)
  const matrixDealers = [...DISTRIBUTION_DEALERS]
  const canEditDistribution = isWangYue && !distributionLocked && !bucket.meta?.ended
  /** 管理员仅在王悦提交配送关系后看到结果值. */
  const distributionPublished = isWangYue || distributionLocked
  const showDistribution = terminalFinalized && confirmedTerminals.length > 0

  const copyRejectReasonToOthers = (terminal: string, preferredDealer?: string) => {
    if (!canEditDistribution) return
    const preferred = preferredDealer
      ? distributionMatrix[distributionMatrixKey(preferredDealer, terminal)]
      : undefined
    const preferredReason =
      preferred?.status === '不通过' ? preferred.reason?.trim() : undefined
    const fallbackDealer = preferredReason
      ? preferredDealer
      : matrixDealers.find((dealer) => {
          const cell = distributionMatrix[distributionMatrixKey(dealer, terminal)]
          return cell?.status === '不通过' && Boolean(cell.reason?.trim())
        })
    const reason =
      preferredReason ||
      (fallbackDealer
        ? distributionMatrix[distributionMatrixKey(fallbackDealer, terminal)]?.reason?.trim()
        : undefined)
    const sourceDealer = preferredReason ? preferredDealer : fallbackDealer
    if (!reason || !sourceDealer) return
    // 仅套用到尚未操作的经销商，不覆盖已确认 / 已拒绝
    const targets = matrixDealers.filter((dealer) => {
      if (dealer === sourceDealer) return false
      const cell = distributionMatrix[distributionMatrixKey(dealer, terminal)]
      return !cell?.status
    })
    if (targets.length === 0) return
    targets.forEach((dealer) => {
      setDistributionMatrixCell(projectId, dealer, terminal, '不通过', reason)
    })
    recordTerminalActivity(
      projectId,
      `复制拒绝原因：${terminal} · ${sourceDealer} → ${targets.length} 家经销商`,
    )
  }

  const submitDistribution = () => {
    if (!canEditDistribution) return
    submitDistributionFeedback(projectId)
  }

  const passOne = (row: TerminalCheckRow) => {
    if (!canEditFinal) return
    setTerminalDecision(projectId, row.name, { status: '通过' })
    recordTerminalActivity(projectId, `审批通过：${row.name}`)
  }

  const rejectOne = (row: TerminalCheckRow) => {
    if (!canEditFinal) return
    if (decisions[row.name]?.status === '不通过') return
    setTerminalDecision(projectId, row.name, { status: '不通过', reason: '' })
    recordTerminalActivity(projectId, `审批拒绝：${row.name}`)
  }

  const targetNames = selectedNames.length > 0 ? selectedNames : rows.map((row) => row.name)

  const passSelected = () => {
    if (!canEditFinal || targetNames.length === 0) return
    setTerminalDecisionsBatch(projectId, targetNames, { status: '通过' })
    recordTerminalActivity(projectId, `批量通过：${targetNames.length} 家终端`)
    setSelected({})
  }

  const confirmSelectedBiz = () => {
    if (targetNames.length === 0) return
    setAllTerminalBizFeedback(projectId, targetNames, '通过')
    setSelected({})
  }

  const openRejectViaFeedback = (
    mode: 'biz' | 'final' | 'distribution',
    names: string[],
    extra?: { dealer?: string; terminal?: string },
  ) => {
    if (mode === 'final' && !canEditFinal) return
    if ((mode === 'biz' || mode === 'distribution') && !canEditBiz) return
    const list = [...new Set(names.map((name) => name.trim()).filter(Boolean))]
    if (mode !== 'distribution' && list.length === 0) return
    if (mode === 'distribution' && (!extra?.dealer || !extra?.terminal)) return
    setRejectPrompt({ mode, names: list, dealer: extra?.dealer, terminal: extra?.terminal })
    setRejectDraft('')
    setCommentsOpenFor(mode === 'distribution' ? null : list[0] ?? null)
  }

  const cancelRejectViaFeedback = () => {
    setRejectPrompt(null)
    setRejectDraft('')
    setCommentsOpenFor(null)
  }

  const confirmRejectViaFeedback = () => {
    if (!rejectPrompt || !rejectDraft.trim()) return
    const note = rejectDraft.trim()
    const { mode, names } = rejectPrompt
    if (mode === 'distribution' && rejectPrompt.dealer && rejectPrompt.terminal) {
      setDistributionMatrixCell(
        projectId,
        rejectPrompt.dealer,
        rejectPrompt.terminal,
        '不通过',
        note,
      )
      recordTerminalActivity(
        projectId,
        `配送拒绝：${rejectPrompt.dealer} → ${rejectPrompt.terminal}：${note}`,
      )
      setRejectPrompt(null)
      setRejectDraft('')
      return
    }
    for (const name of names) {
      addTerminalFeedbackComment(projectId, name, note)
    }
    if (mode === 'biz') {
      setAllTerminalBizFeedback(projectId, names, '不通过', note)
      recordTerminalActivity(projectId, `拒绝：${names.length} 家终端 · 不通过：${note}`)
    } else {
      setTerminalDecisionsBatch(projectId, names, { status: '不通过', reason: note })
      recordTerminalActivity(
        projectId,
        names.length === 1
          ? `审批不通过：${names[0]}：${note}`
          : `批量拒绝：${names.length} 家终端：${note}`,
      )
    }
    setSelected((current) => {
      const next = { ...current }
      names.forEach((name) => {
        delete next[name]
      })
      return next
    })
    setRejectPrompt(null)
    setRejectDraft('')
    setCommentsOpenFor(null)
  }

  const addMail = (name: string, file: File) => {
    const next: RowMail = {
      id: `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      url: URL.createObjectURL(file),
    }
    setMails((current) => ({ ...current, [name]: [...(current[name] ?? []), next] }))
    recordTerminalActivity(projectId, `沟通邮件：${name}：${file.name}`)
  }

  const removeMail = (name: string, fileId: string) => {
    setMails((current) => {
      const list = current[name] ?? []
      const target = list.find((item) => item.id === fileId)
      if (target?.url) URL.revokeObjectURL(target.url)
      return { ...current, [name]: list.filter((item) => item.id !== fileId) }
    })
    recordTerminalActivity(projectId, `删除沟通邮件：${name}`)
  }

  const submitComment = (terminalName: string) => {
    const text = draftComments[terminalName] ?? ''
    if (!addTerminalFeedbackComment(projectId, terminalName, text)) return
    setDraftComments((current) => ({ ...current, [terminalName]: '' }))
  }

  const renderBizCell = (row: TerminalCheckRow) => {
    if (isWangYue) {
      const status = bizFeedback[row.name]
      return (
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label={`商务结果通过 ${row.name}`}
            disabled={!canEditBiz}
            onClick={() => {
              if (!canEditBiz) return
              setTerminalBizFeedback(projectId, row.name, '通过')
            }}
            className={cn(
              'inline-flex size-7 items-center justify-center rounded-md',
              status === '通过'
                ? 'bg-[#DCFCE7] text-[#166534]'
                : 'text-[#166534] hover:bg-[#DCFCE7]/60',
              !canEditBiz && 'cursor-default hover:bg-transparent',
              !canEditBiz && status !== '通过' && 'opacity-50',
            )}
          >
            <Check size={14} aria-hidden />
          </button>
          <button
            type="button"
            aria-label={`商务结果拒绝 ${row.name}`}
            disabled={!canEditBiz}
            onClick={() => {
              if (!canEditBiz) return
              if (status === '不通过') return
              setTerminalBizFeedback(projectId, row.name, '不通过')
            }}
            className={cn(
              'inline-flex size-7 items-center justify-center rounded-md',
              status === '不通过'
                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                : 'text-[#B91C1C] hover:bg-[#FEE2E2]/60',
              !canEditBiz && 'cursor-default hover:bg-transparent',
              !canEditBiz && status !== '不通过' && 'opacity-50',
            )}
          >
            <X size={14} aria-hidden />
          </button>
        </div>
      )
    }
    const value = resolveBiz(row)
    if (value === '未反馈') {
      return <span className="font-medium text-[#A1A1AA]">未反馈</span>
    }
    return <VerdictText value={value} />
  }

  const renderDeadlineCell = (row: TerminalCheckRow) => {
    const value = deadlines[row.name] ?? ''
    if (canEditDeadline) {
      return (
        <input
          type="date"
          value={value}
          aria-label={`${row.name}反馈截止`}
          onChange={(event) => setTerminalFeedbackDeadline(projectId, row.name, event.target.value)}
          className="h-8 w-[132px] rounded-md border border-[#E4E4E7] bg-white px-1.5 text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
        />
      )
    }
    return value ? (
      <span className="tabular-nums text-[#18181B]">{value}</span>
    ) : (
      <span className="text-[#A1A1AA]">未发布</span>
    )
  }

  const renderFeedbackCell = (row: TerminalCheckRow) => {
    const comments = commentsByTerminal[row.name] ?? []
    const latest = comments[comments.length - 1]
    return (
      <div className="flex min-w-[180px] items-center gap-1">
        <button
          type="button"
          aria-label={`反馈信息 ${row.name}`}
          onClick={() => setCommentsOpenFor(row.name)}
          className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]"
        >
          <Maximize2 size={14} aria-hidden />
          {comments.length > 0 ? (
            <span className="text-[11px] tabular-nums">{comments.length}</span>
          ) : null}
        </button>
        <span className="min-w-0 flex-1 truncate text-[12px] text-[#52525B]">
          {latest ? `${latest.author}：${latest.text}` : '点击填写反馈'}
        </span>
      </div>
    )
  }

  const showRowSelect = isSteven || isWangYue

  const renderRow = (row: TerminalCheckRow) => {
    const decision = decisions[row.name]
    const mailCount = mails[row.name]?.length ?? 0
    const comprehensive = resolveComprehensive(row)
    return (
      <tr key={row.name} className="border-t border-[#E4E4E7]">
        {showRowSelect ? (
          <td className="px-2 py-2">
            <input
              type="checkbox"
              checked={Boolean(selected[row.name])}
              aria-label={`选择${row.name}`}
              onChange={(event) =>
                setSelected((current) => ({ ...current, [row.name]: event.target.checked }))
              }
            />
          </td>
        ) : null}
        <td className="px-2 py-2 text-[#18181B]">{row.name}</td>
        <td className="px-2 py-2">{row.province}</td>
        <td className="px-2 py-2">{row.commerce}</td>
        {!isWangYue ? (
          <td className="px-2 py-2">
            <VerdictText value={row.yilian} level={row.yilianLevel} />
          </td>
        ) : null}
        <td className="px-2 py-2">{renderBizCell(row)}</td>
        {isWangYue ? (
          <td className="px-2 py-2">
            {bizFeedback[row.name] === '不通过' ? (
              <input
                type="text"
                value={bizRejectReasons[row.name] ?? ''}
                disabled={!canEditBiz}
                placeholder="填写拒绝原因"
                aria-label={`${row.name}拒绝原因`}
                onChange={(event) => {
                  setTerminalBizRejectReason(projectId, row.name, event.target.value)
                }}
                className="h-8 w-[168px] rounded-md border border-[#E4E4E7] bg-white px-2 text-[12px] text-[#18181B] outline-none placeholder:text-[#A1A1AA] focus-visible:ring-2 focus-visible:ring-[#D7DCE2] disabled:bg-[#FAFAFA]"
              />
            ) : (
              <span className="text-[#A1A1AA]">—</span>
            )}
          </td>
        ) : null}
        {!isWangYue ? (
          <td
            className={cn(
              'px-2 py-2',
              comprehensive === '不通过' ? 'bg-[#FEF2F2]' : 'bg-[#F0FDF4]',
            )}
          >
            <VerdictText value={comprehensive} />
          </td>
        ) : null}
        {!isWangYue ? (
          <td className="px-2 py-2">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label={`最终确认通过 ${row.name}`}
                disabled={!canEditFinal}
                onClick={() => passOne(row)}
                className={cn(
                  'inline-flex size-7 items-center justify-center rounded-md',
                  decision?.status === '通过'
                    ? 'bg-[#F0FDF4] text-[#166534]'
                    : 'text-[#166534] hover:bg-[#F0FDF4]',
                  !canEditFinal && 'cursor-default hover:bg-transparent',
                  !canEditFinal && decision?.status !== '通过' && 'opacity-50',
                )}
              >
                <Check size={14} aria-hidden />
              </button>
              <button
                type="button"
                aria-label={`最终确认拒绝 ${row.name}`}
                disabled={!canEditFinal}
                onClick={() => rejectOne(row)}
                className={cn(
                  'inline-flex size-7 items-center justify-center rounded-md',
                  decision?.status === '不通过'
                    ? 'bg-[#FEF2F2] text-[#B91C1C]'
                    : 'text-[#B91C1C] hover:bg-[#FEF2F2]',
                  !canEditFinal && 'cursor-default hover:bg-transparent',
                  !canEditFinal && decision?.status !== '不通过' && 'opacity-50',
                )}
              >
                <X size={14} aria-hidden />
              </button>
            </div>
          </td>
        ) : null}
        {!isWangYue ? (
          <td className="px-2 py-2">
            {decision?.status === '不通过' ? (
              <input
                type="text"
                value={decision.reason ?? ''}
                disabled={!canEditFinal}
                placeholder="填写拒绝原因"
                aria-label={`${row.name}拒绝原因`}
                onChange={(event) => {
                  setTerminalDecision(projectId, row.name, {
                    status: '不通过',
                    reason: event.target.value,
                  })
                }}
                className="h-8 w-[168px] rounded-md border border-[#E4E4E7] bg-white px-2 text-[12px] text-[#18181B] outline-none placeholder:text-[#A1A1AA] focus-visible:ring-2 focus-visible:ring-[#D7DCE2] disabled:bg-[#FAFAFA]"
              />
            ) : (
              <span className="text-[#A1A1AA]">—</span>
            )}
          </td>
        ) : null}
        {!isWangYue ? <td className="px-2 py-2">{renderDeadlineCell(row)}</td> : null}
        <td className="px-2 py-2">{renderFeedbackCell(row)}</td>
        <td className="px-2 py-2">
          <button
            type="button"
            aria-label={`沟通邮件 ${row.name}`}
            onClick={() => setMailName(row.name)}
            className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <Upload size={14} aria-hidden />
            {mailCount > 0 ? <span className="text-[11px] tabular-nums">{mailCount}</span> : null}
          </button>
        </td>
      </tr>
    )
  }

  const columnLabels = isWangYue
    ? ['终端名称', '省份', '商务', '商务结果', '拒绝原因', '反馈信息', '沟通邮件']
    : [
        '终端名称',
        '省份',
        '商务',
        '易联结果',
        '商务结果',
        '综合结果',
        '最终确认',
        '拒绝原因',
        '反馈截止',
        '反馈信息',
        '沟通邮件',
      ]

  const sortableHeaders: Record<string, SortKey> = {
    易联结果: 'yilian',
    商务结果: 'biz',
    综合结果: 'comprehensive',
    最终确认: 'final',
  }

  const body = rows.map(renderRow)

  const mailRow = mailName ? sourceRows.find((row) => row.name === mailName) : null
  const mailList = mailName ? mails[mailName] ?? [] : []
  const openComments = commentsOpenFor ? commentsByTerminal[commentsOpenFor] ?? [] : []

  if (isWangYue && !taskPublished) {
    return (
      <div className="rounded-md border border-dashed border-[#E4E4E7] bg-[#FAFAFA] px-6 py-16 text-center">
        <p className="text-[14px] font-medium text-[#18181B]">任务尚未由中央商务发布</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
    {isWangYue && taskNote ? (
      <div className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-[12px] text-[#3F3F46]">
        <span className="font-medium text-[#18181B]">任务说明：</span>
        {taskNote}
      </div>
    ) : null}

    {isSteven ? (
      <section className="space-y-3">
        <div className="flex items-center gap-2 px-0.5">
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#18181B] text-[10px] font-semibold text-white">
            1
          </span>
          <h3 className="text-[14px] font-semibold text-[#262626]">阶段准备</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3.5 rounded-xl border border-[#E3E7EA] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,45,84,0.04)]">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#E8EEF4] text-[#002D54]">
              <Upload size={18} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold text-[#262626]">导入终端验证表</div>
              <div className="mt-0.5 text-[12px] leading-5 text-[#8C8C8C]">
                {sourceRows.length > 0
                  ? `已导入 ${sourceRows.length} 家终端，可重新导入覆盖`
                  : '尚未导入，点击导入终端名单'}
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={Boolean(bucket.meta?.ended)}
              className="h-8 shrink-0 border-[#E3E7EA] px-3 text-[12px] text-[#002D54]"
              onClick={() => terminalListInputRef.current?.click()}
            >
              {sourceRows.length > 0 ? '重新导入' : '导入'}
            </Button>
            <input
              ref={terminalListInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) {
                  recordTerminalActivity(projectId, `导入终端名单：${file.name}`)
                }
                event.target.value = ''
              }}
            />
          </div>
          <div className="flex items-center gap-3.5 rounded-xl border border-[#E3E7EA] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,45,84,0.04)]">
            <span
              className={cn(
                'inline-flex size-11 shrink-0 items-center justify-center rounded-xl',
                taskPublished ? 'bg-[#F6FFED] text-[#389E0D]' : 'bg-[#FDE8EF] text-[#E20044]',
              )}
            >
              {taskPublished ? <Check size={18} aria-hidden /> : <Mail size={18} aria-hidden />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold text-[#262626]">发布任务</div>
              <div className="mt-0.5 text-[12px] leading-5 text-[#8C8C8C]">
                {!taskPublished
                  ? '配置邮件与截止日后，向商务同学发布任务'
                  : canRepublishTask
                    ? '协议签署已撤回，可重新发布覆盖'
                    : '任务已下达至商务同学，执行状态可查看'}
              </div>
            </div>
            {!taskPublished || canRepublishTask ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={Boolean(bucket.meta?.ended)}
                className="h-8 shrink-0 border-[#E3E7EA] px-3 text-[12px] text-[#002D54]"
                onClick={() => {
                  setPublishForm({
                    emailAt: (bucket.meta?.terminalTaskConfig?.emailAt ?? '').slice(0, 10),
                    terminalDeadline: bucket.meta?.terminalTaskConfig?.terminalDeadline ?? '',
                    distributionDeadline:
                      bucket.meta?.terminalTaskConfig?.distributionDeadline ?? '',
                    note: bucket.meta?.terminalTaskConfig?.note ?? '',
                  })
                  setPublishOpen(true)
                }}
              >
                {taskPublished ? '重新发布' : '发布任务'}
              </Button>
            ) : null}
          </div>
        </div>
      </section>
    ) : null}

    <section className="overflow-hidden rounded-xl border border-[#E3E7EA] bg-white shadow-[0_1px_2px_rgba(0,45,84,0.04)]">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E3E7EA] px-3 py-2.5">
        {isWangYue ? (
          <>
            <h3 className="text-[14px] font-semibold text-[#262626]">终端验证</h3>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索终端 / 经销商 / 省份"
              className="h-8 w-[200px] rounded-md border border-[#E3E7EA] bg-[#F8F9FA] px-2 text-[12px] outline-none focus:border-[#002D54]/30 focus:bg-white"
              aria-label="搜索终端"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canEditBiz}
              className={cn(
                'h-8 border-[#52C41A] bg-white px-2.5 text-[12px] text-[#389E0D] hover:bg-[#F6FFED]',
                'disabled:border-[#E4E4E7] disabled:bg-[#F4F4F5] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#F4F4F5]',
              )}
              onClick={confirmSelectedBiz}
            >
              确认{selectedNames.length > 0 ? ` (${selectedNames.length})` : ''}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canEditBiz}
              className={cn(
                'h-8 border-[#F5222D] bg-white px-2.5 text-[12px] text-[#CF1322] hover:bg-[#FFF1F0]',
                'disabled:border-[#E4E4E7] disabled:bg-[#F4F4F5] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#F4F4F5]',
              )}
              onClick={() =>
                openRejectViaFeedback(
                  'biz',
                  selectedNames.length > 0 ? selectedNames : targetNames,
                )
              }
            >
              拒绝{selectedNames.length > 0 ? ` (${selectedNames.length})` : ''}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={bizLocked || Boolean(bucket.meta?.ended)}
              className={cn(
                'ml-auto h-8 bg-[#E20044] px-3.5 text-[12px] font-medium text-white hover:bg-[#C4003B]',
                'disabled:bg-[#E20044] disabled:text-white disabled:opacity-70 disabled:hover:bg-[#E20044]',
              )}
              onClick={() => {
                if (bizLocked || bucket.meta?.ended) return
                submitTerminalBizFeedback(projectId)
              }}
            >
              {bizLocked ? '已提交' : '提交'}
            </Button>
          </>
        ) : (
          <>
            {isSteven ? (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#18181B] text-[10px] font-semibold text-white">
                2
              </span>
            ) : null}
            <h3 className="text-[14px] font-semibold text-[#262626]">终端验证</h3>
            {isSteven ? (
              <span className="mr-1 text-[12px] text-[#8C8C8C]">
                待终审{' '}
                {Math.max(
                  0,
                  sourceRows.length -
                    sourceRows.filter((row) => decisions[row.name]?.status).length,
                )}
                /{sourceRows.length}
              </span>
            ) : null}
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索终端 / 经销商 / 省份"
              className="h-8 w-[200px] rounded-md border border-[#E3E7EA] bg-[#F8F9FA] px-2 text-[12px] outline-none focus:border-[#002D54]/30 focus:bg-white"
              aria-label="搜索终端"
            />
            {isSteven ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canComment || selectedNames.length === 0}
                  className="h-8 border-[#E3E7EA] bg-white px-2.5 text-[12px] text-[#002D54] hover:bg-[#F4F7F9]"
                  onClick={() => {
                    setBatchFeedbackText('')
                    setBatchFeedbackOpen(true)
                  }}
                >
                  批量发送反馈{selectedNames.length > 0 ? ` (${selectedNames.length})` : ''}
                </Button>
                <span className="mx-0.5 hidden h-4 w-px bg-[#E3E7EA] sm:inline-block" aria-hidden />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canEditFinal}
                  className={cn(
                    'h-8 border-[#166534] bg-white px-2.5 text-[12px] text-[#166534] hover:bg-[#F0FDF4]',
                    'disabled:border-[#E4E4E7] disabled:bg-[#F4F4F5] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#F4F4F5]',
                  )}
                  onClick={passSelected}
                >
                  通过{selectedNames.length > 0 ? ` (${selectedNames.length})` : ''}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canEditFinal}
                  className={cn(
                    'h-8 border-[#B91C1C] bg-white px-2.5 text-[12px] text-[#B91C1C] hover:bg-[#FEF2F2]',
                    'disabled:border-[#E4E4E7] disabled:bg-[#F4F4F5] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#F4F4F5]',
                  )}
                  onClick={() =>
                    openRejectViaFeedback(
                      'final',
                      selectedNames.length > 0 ? selectedNames : targetNames,
                    )
                  }
                >
                  拒绝{selectedNames.length > 0 ? ` (${selectedNames.length})` : ''}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!canFinalize}
                  title={
                    terminalFinalized
                      ? '已最终定版'
                      : !allFinalConfirmed
                        ? '请先完成全部终端的最终确认'
                        : '锁定当前终审结果'
                  }
                  className={cn(
                    'ml-auto h-8 bg-[#E20044] px-3 text-[12px] font-medium text-white hover:bg-[#C4003B]',
                    'disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] disabled:opacity-100 disabled:hover:bg-[#E4E4E7]',
                  )}
                  onClick={() => {
                    if (!canFinalize) return
                    finalizeTerminalVerification(projectId)
                  }}
                >
                  {terminalFinalized ? '已定版' : '最终定版'}
                </Button>
              </>
            ) : null}
          </>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className={cn('w-full text-left text-[12px]', isWangYue ? 'min-w-[900px]' : 'min-w-[1480px]')}>
          <thead className="bg-[#FAFAFA] text-[#71717A]">
            <tr>
              {showRowSelect ? (
                <th className="px-2 py-2 font-medium">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    aria-label="全选当前终端"
                    onChange={(event) => {
                      const checked = event.target.checked
                      setSelected((current) => {
                        const next = { ...current }
                        rows.forEach((row) => {
                          next[row.name] = checked
                        })
                        return next
                      })
                    }}
                  />
                </th>
              ) : null}
              {columnLabels.map((label) => {
                const key = sortableHeaders[label]
                const active = Boolean(key && sortKeys.includes(key))
                return (
                  <th key={label} className="px-2 py-2 font-medium">
                    {key ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(key)}
                        className={cn(
                          'inline-flex items-center gap-1 hover:text-[#18181B]',
                          active && 'text-[#18181B]',
                        )}
                        title="点击置顶不通过（可多列叠加：同时不通过的置顶）"
                      >
                        {label}
                        <span className="text-[10px] text-[#A1A1AA]">{active ? '↓' : '↕'}</span>
                      </button>
                    ) : (
                      label
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>{body}</tbody>
        </table>
      </div>
      <div className="border-t border-[#E4E4E7] px-3 py-2 text-[12px] text-[#71717A]">
        显示 {rows.length} / {sourceRows.length}
        {isWangYue ? ` · ${commerceName}负责终端` : ''}
      </div>

      {isSteven ? (
        <TerminalArchivePanel
          projectId={projectId}
          yilian={archiveDocs.yilian}
          bu={archiveDocs.bu}
          disabled={Boolean(bucket.meta?.ended)}
        />
      ) : null}
    </section>

      {commentsOpenFor || rejectPrompt ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
            <h3 className="text-[14px] font-semibold text-[#18181B]">
              {rejectPrompt?.mode === 'distribution'
                ? '拒绝配送关系'
                : rejectPrompt?.mode === 'biz'
                  ? '拒绝终端'
                  : rejectPrompt
                    ? '拒绝终端'
                    : '反馈信息'}
            </h3>
            {!rejectPrompt && commentsOpenFor ? (
              <p className="mt-1 text-[12px] text-[#71717A]">{commentsOpenFor}</p>
            ) : null}
            {!rejectPrompt ? (
              openComments.length === 0 ? (
                <p className="mt-3 rounded-md border border-dashed border-[#E4E4E7] px-3 py-6 text-center text-[12px] text-[#A1A1AA]">
                  暂无反馈信息
                </p>
              ) : (
                <ul className="mt-3 max-h-[240px] space-y-2 overflow-y-auto">
                  {openComments.map((item) => (
                    <li key={item.id} className="rounded-md border border-[#E4E4E7] px-3 py-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#71717A]">
                        <span className="font-medium text-[#3F3F46]">{item.author}</span>
                        <span className="tabular-nums">{item.at}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-[#18181B]">
                        {item.text}
                      </p>
                    </li>
                  ))}
                </ul>
              )
            ) : null}
            {rejectPrompt ? (
              <>
                {rejectPrompt.mode === 'distribution' ? (
                  <dl className="mt-3 grid grid-cols-2 gap-2 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-[12px]">
                    <div>
                      <dt className="text-[#71717A]">经销商</dt>
                      <dd className="font-medium text-[#18181B]">{rejectPrompt.dealer}</dd>
                    </div>
                    <div>
                      <dt className="text-[#71717A]">终端</dt>
                      <dd className="font-medium text-[#18181B]">{rejectPrompt.terminal}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#71717A]">反馈结果</dt>
                      <dd className="font-medium text-[#B91C1C]">不通过</dd>
                    </div>
                  </dl>
                ) : rejectPrompt.mode === 'biz' && rejectPrompt.names.length === 1 ? (
                  (() => {
                    const row = sourceRows.find((item) => item.name === rejectPrompt.names[0])
                    if (!row) return null
                    return (
                      <dl className="mt-3 grid grid-cols-2 gap-2 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-[12px]">
                        <div>
                          <dt className="text-[#71717A]">省份</dt>
                          <dd className="font-medium text-[#18181B]">{row.province}</dd>
                        </div>
                        <div>
                          <dt className="text-[#71717A]">终端</dt>
                          <dd className="font-medium text-[#18181B]">{row.name}</dd>
                        </div>
                        <div>
                          <dt className="text-[#71717A]">商务</dt>
                          <dd className="font-medium text-[#18181B]">{row.commerce}</dd>
                        </div>
                        <div>
                          <dt className="text-[#71717A]">反馈结果</dt>
                          <dd className="font-medium text-[#B91C1C]">不通过</dd>
                        </div>
                      </dl>
                    )
                  })()
                ) : rejectPrompt.names.length > 1 ? (
                  <p className="mt-3 rounded-md border border-dashed border-[#E4E4E7] px-3 py-3 text-[12px] text-[#71717A]">
                    {rejectPrompt.names.join('、')}
                  </p>
                ) : null}
                <label className="mt-3 block space-y-1 text-[12px] text-[#3F3F46]">
                  <span>拒绝原因</span>
                  <textarea
                    value={rejectDraft}
                    onChange={(event) => setRejectDraft(event.target.value)}
                    rows={3}
                    placeholder="请填写拒绝原因..."
                    className="w-full rounded-md border border-border bg-white px-3 py-2 text-[13px] outline-none"
                  />
                </label>
                <div className="mt-3 flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={cancelRejectViaFeedback}>
                    取消
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!rejectDraft.trim()}
                    onClick={confirmRejectViaFeedback}
                  >
                    确认
                  </Button>
                </div>
              </>
            ) : (
              <>
                {canComment && commentsOpenFor ? (
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      value={draftComments[commentsOpenFor] ?? ''}
                      onChange={(event) =>
                        setDraftComments((current) => ({
                          ...current,
                          [commentsOpenFor]: event.target.value,
                        }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          submitComment(commentsOpenFor)
                        }
                      }}
                      placeholder={`以 ${role.actorName} 身份补充评论…`}
                      className="h-8 min-w-0 flex-1 rounded-md border border-[#E4E4E7] bg-white px-2 text-[12px] outline-none"
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 px-2.5 text-[12px]"
                      onClick={() => submitComment(commentsOpenFor)}
                    >
                      发送
                    </Button>
                  </div>
                ) : null}
                <div className="mt-3 flex justify-end">
                  <Button type="button" variant="outline" size="sm" onClick={() => setCommentsOpenFor(null)}>
                    关闭
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}

      {mailName && mailRow ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
            <h3 className="text-[14px] font-semibold text-[#18181B]">沟通邮件</h3>
            <p className="mt-1 text-[12px] text-[#71717A]">
              {mailRow.name} · {mailRow.commerce}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[12px] text-[#71717A]">已上传 {mailList.length} 封</span>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white px-2.5 text-[12px] text-[#18181B] hover:bg-[#FAFAFA]">
                <Upload size={14} aria-hidden />
                上传
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    Array.from(event.target.files ?? []).forEach((file) => addMail(mailName, file))
                    event.target.value = ''
                  }}
                />
              </label>
            </div>
            {mailList.length === 0 ? (
              <p className="mt-3 rounded-md border border-dashed border-[#E4E4E7] px-3 py-6 text-center text-[12px] text-[#A1A1AA]">
                暂无沟通邮件
              </p>
            ) : (
              <ul className="mt-3 space-y-1">
                {mailList.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center gap-2 rounded-md border border-[#E4E4E7] px-2 py-1.5 text-[12px]"
                  >
                    <a href={file.url} download={file.name} className="min-w-0 flex-1 truncate text-[#18181B] hover:underline">
                      {file.name}
                    </a>
                    <button
                      type="button"
                      aria-label={`删除 ${file.name}`}
                      className="inline-flex size-6 shrink-0 items-center justify-center rounded text-[#71717A] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                      onClick={() => removeMail(mailName, file.id)}
                    >
                      <X size={14} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex justify-end">
              <Button type="button" variant="outline" size="sm" onClick={() => setMailName(null)}>
                关闭
              </Button>
            </div>
          </div>
        </div>
      ) : null}

    {showDistribution ? (
      <section className="overflow-hidden rounded-md border border-[#E4E4E7] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] px-3 py-2.5">
          <div className="flex items-center gap-2">
            {isWangYue ? (
              <h3 className="text-[14px] font-semibold text-[#262626]">配送关系确认</h3>
            ) : (
              <>
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#18181B] text-[10px] font-semibold text-white">
                  3
                </span>
                <h3 className="text-[13px] font-medium text-[#18181B]">配送关系确认</h3>
              </>
            )}
            <span className="text-[12px] text-[#71717A]">
              {confirmedTerminalRows.length} 家终端 · 每家 {matrixDealers.length} 家经销商
            </span>
          </div>
          {isWangYue ? (
            <Button
              type="button"
              size="sm"
              className={cn(
                'h-8 bg-[#E20044] px-3.5 text-[12px] font-medium text-white hover:bg-[#C4003B]',
                'disabled:bg-[#E20044] disabled:text-white disabled:opacity-70 disabled:hover:bg-[#E20044]',
              )}
              disabled={!canEditDistribution}
              onClick={submitDistribution}
            >
              {distributionLocked ? '已提交' : '提交'}
            </Button>
          ) : null}
        </div>
        <div className="overflow-x-auto">
          <table
            className={cn(
              'w-full border-collapse text-left text-[12px]',
              isWangYue ? 'min-w-[880px]' : 'min-w-[760px]',
            )}
          >
            <thead className="bg-[#FAFAFA] text-[#71717A]">
              <tr>
                <th className="px-3 py-2.5 font-medium">终端</th>
                <th className="px-3 py-2.5 font-medium">省份</th>
                <th className="px-3 py-2.5 font-medium">负责商务</th>
                <th className="px-3 py-2.5 font-medium">经销商</th>
                <th className="px-3 py-2.5 font-medium">结果</th>
                <th className="px-3 py-2.5 font-medium">拒绝原因</th>
                {isWangYue ? <th className="px-3 py-2.5 font-medium">操作</th> : null}
              </tr>
            </thead>
            <tbody>
              {confirmedTerminalRows.map((row) => {
                const terminal = row.name
                const cells = matrixDealers.map((dealer) => ({
                  dealer,
                  cell: distributionMatrix[distributionMatrixKey(dealer, terminal)],
                }))
                const passCount = cells.filter((item) => item.cell?.status === '通过').length
                const rejectCount = cells.filter((item) => item.cell?.status === '不通过').length
                const doneCount = passCount + rejectCount
                const collapsed = Boolean(distributionCollapsed[terminal])
                const toggleCollapse = () =>
                  setDistributionCollapsed((current) => ({
                    ...current,
                    [terminal]: !collapsed,
                  }))
                const collapsedSpan = isWangYue ? 4 : 3

                if (collapsed) {
                  return (
                    <tr key={`${terminal}-collapsed`} className="border-t border-[#D4D4D8]">
                      <td className="px-3 py-2.5 font-medium text-[#18181B]">
                        <button
                          type="button"
                          aria-label={`展开 ${terminal} 经销商`}
                          aria-expanded={false}
                          className="inline-flex max-w-full items-center gap-1.5 text-left hover:text-[#3F3F46]"
                          onClick={toggleCollapse}
                        >
                          <ChevronRight size={14} className="shrink-0 text-[#A1A1AA]" aria-hidden />
                          <span className="truncate">{terminal}</span>
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-[#52525B]">{row.province}</td>
                      <td className="px-3 py-2.5 text-[#52525B]">{row.commerce}</td>
                      <td className="px-3 py-2.5 text-[#71717A]" colSpan={collapsedSpan}>
                        {matrixDealers.length} 家经销商已折叠 · 已处理 {doneCount}/
                        {matrixDealers.length}
                        {passCount > 0 ? ` · 确认 ${passCount}` : ''}
                        {rejectCount > 0 ? ` · 拒绝 ${rejectCount}` : ''}
                      </td>
                    </tr>
                  )
                }

                return cells.map(({ dealer, cell }, dealerIndex) => {
                  const status = cell?.status
                  const publishedStatus = distributionPublished ? status : undefined

                  return (
                    <tr
                      key={`${terminal}-${dealer}`}
                      className={cn(
                        'border-t border-[#E4E4E7]',
                        dealerIndex === 0 ? 'border-t-[#D4D4D8]' : null,
                      )}
                    >
                      {dealerIndex === 0 ? (
                        <>
                          <td
                            className="px-3 py-2.5 align-top font-medium text-[#18181B]"
                            rowSpan={matrixDealers.length}
                          >
                            <button
                              type="button"
                              aria-label={`折叠 ${terminal} 经销商`}
                              aria-expanded
                              className="inline-flex max-w-full items-center gap-1.5 text-left hover:text-[#3F3F46]"
                              onClick={toggleCollapse}
                            >
                              <ChevronDown
                                size={14}
                                className="shrink-0 text-[#A1A1AA]"
                                aria-hidden
                              />
                              <span className="truncate">{terminal}</span>
                            </button>
                          </td>
                          <td
                            className="px-3 py-2.5 align-top text-[#52525B]"
                            rowSpan={matrixDealers.length}
                          >
                            {row.province}
                          </td>
                          <td
                            className="px-3 py-2.5 align-top text-[#52525B]"
                            rowSpan={matrixDealers.length}
                          >
                            {row.commerce}
                          </td>
                        </>
                      ) : null}
                      <td className="px-3 py-2.5 text-[#18181B]">{dealer}</td>
                      <td className="px-3 py-2.5">
                        {isWangYue ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`确认 ${terminal} / ${dealer}`}
                              disabled={!canEditDistribution}
                              onClick={() => {
                                if (!canEditDistribution) return
                                setDistributionMatrixCell(projectId, dealer, terminal, '通过')
                              }}
                              className={cn(
                                'inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12px]',
                                status === '通过'
                                  ? 'bg-[#166534] text-white'
                                  : 'border border-[#E4E4E7] text-[#166534] hover:bg-[#F0FDF4]',
                                !canEditDistribution &&
                                  'cursor-default opacity-70 hover:bg-transparent',
                              )}
                            >
                              <Check size={13} aria-hidden />
                              确认
                            </button>
                            <button
                              type="button"
                              aria-label={`拒绝 ${terminal} / ${dealer}`}
                              disabled={!canEditDistribution}
                              onClick={() => {
                                if (!canEditDistribution) return
                                if (status === '不通过') return
                                setDistributionMatrixCell(
                                  projectId,
                                  dealer,
                                  terminal,
                                  '不通过',
                                  cell?.reason?.trim() || DISTRIBUTION_REJECT_REASONS[0],
                                )
                              }}
                              className={cn(
                                'inline-flex h-7 items-center gap-1 rounded-md px-2 text-[12px]',
                                status === '不通过'
                                  ? 'bg-[#B91C1C] text-white'
                                  : 'border border-[#E4E4E7] text-[#B91C1C] hover:bg-[#FEF2F2]',
                                !canEditDistribution &&
                                  'cursor-default opacity-70 hover:bg-transparent',
                              )}
                            >
                              <X size={13} aria-hidden />
                              拒绝
                            </button>
                          </div>
                        ) : publishedStatus === '通过' ? (
                          <span className="font-medium text-[#166534]">确认</span>
                        ) : publishedStatus === '不通过' ? (
                          <span className="font-medium text-[#B91C1C]">拒绝</span>
                        ) : (
                          <span className="text-[#A1A1AA]">—</span>
                        )}
                      </td>
                      {!isWangYue ? (
                        <td className="max-w-[220px] px-3 py-2.5">
                          {publishedStatus === '不通过' && cell?.reason?.trim() ? (
                            <span className="text-[#18181B]">{cell.reason.trim()}</span>
                          ) : (
                            <span className="text-[#A1A1AA]">—</span>
                          )}
                        </td>
                      ) : null}
                      {isWangYue ? (
                        <>
                          <td className="max-w-[200px] px-3 py-2.5">
                            {status === '不通过' ? (
                              (() => {
                                const reasonKey = `${terminal}|||${dealer}`
                                const text = cell?.reason?.trim() ?? ''
                                const isPreset = (
                                  DISTRIBUTION_REJECT_REASONS as readonly string[]
                                ).includes(text)
                                const showOther =
                                  Boolean(distributionOtherReason[reasonKey]) ||
                                  (!isPreset && text.length > 0)
                                const selectValue = isPreset
                                  ? text
                                  : showOther
                                    ? '其他'
                                    : DISTRIBUTION_REJECT_REASONS[0]
                                return (
                                  <div className="overflow-hidden rounded border border-[#FECACA] bg-white">
                                    <select
                                      aria-label={`${terminal} / ${dealer} 拒绝原因`}
                                      disabled={!canEditDistribution}
                                      value={selectValue}
                                      onChange={(event) => {
                                        const next = event.target.value
                                        if (next === '其他') {
                                          setDistributionOtherReason((current) => ({
                                            ...current,
                                            [reasonKey]: true,
                                          }))
                                          setDistributionMatrixCell(
                                            projectId,
                                            dealer,
                                            terminal,
                                            '不通过',
                                            isPreset ? '' : text,
                                          )
                                          return
                                        }
                                        setDistributionOtherReason((current) => ({
                                          ...current,
                                          [reasonKey]: false,
                                        }))
                                        setDistributionMatrixCell(
                                          projectId,
                                          dealer,
                                          terminal,
                                          '不通过',
                                          next,
                                        )
                                      }}
                                      className={cn(
                                        'h-7 w-full border-0 bg-transparent px-1.5 text-[11px] text-[#18181B] outline-none disabled:bg-[#FAFAFA]',
                                        showOther && 'border-b border-[#FECACA]',
                                      )}
                                    >
                                      {DISTRIBUTION_REJECT_REASONS.map((item) => (
                                        <option key={item} value={item}>
                                          {item}
                                        </option>
                                      ))}
                                      <option value="其他">其他</option>
                                    </select>
                                    {showOther ? (
                                      <input
                                        type="text"
                                        value={isPreset ? '' : (cell?.reason ?? '')}
                                        disabled={!canEditDistribution}
                                        placeholder="填写其他原因"
                                        aria-label={`${terminal} / ${dealer} 其他拒绝原因`}
                                        onChange={(event) => {
                                          setDistributionMatrixCell(
                                            projectId,
                                            dealer,
                                            terminal,
                                            '不通过',
                                            event.target.value,
                                          )
                                        }}
                                        className="h-7 w-full border-0 bg-transparent px-1.5 text-[11px] text-[#18181B] outline-none placeholder:text-[#A1A1AA] disabled:bg-[#FAFAFA]"
                                      />
                                    ) : null}
                                  </div>
                                )
                              })()
                            ) : (
                              <span className="text-[#A1A1AA]">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              aria-label={`套用拒绝到其余未操作经销商 ${terminal}`}
                              disabled={!canEditDistribution}
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E4E4E7] px-2 text-[12px] text-[#52525B] hover:bg-[#FAFAFA] disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent"
                              onClick={() => copyRejectReasonToOthers(terminal, dealer)}
                            >
                              <Copy size={13} aria-hidden />
                              套用到其余
                            </button>
                          </td>
                        </>
                      ) : null}
                    </tr>
                  )
                })
              })}
            </tbody>
          </table>
        </div>
      </section>
    ) : null}


    {publishOpen ? (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
        <div className="w-full max-w-md rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
          <h3 className="text-[14px] font-semibold text-[#262626]">
            {taskPublished && canRepublishTask
              ? '重新发布终端筛选及验证任务'
              : '发布终端筛选及验证任务'}
          </h3>
          <div className="mt-3 space-y-3">
            <label className="block space-y-1 text-[12px] text-[#3F3F46]">
              <span>邮件发送日期</span>
              <input
                type="date"
                value={publishForm.emailAt.slice(0, 10)}
                onChange={(event) =>
                  setPublishForm((current) => ({ ...current, emailAt: event.target.value }))
                }
                className="h-9 w-full rounded-md border border-[#E4E4E7] px-2 text-[13px] outline-none"
              />
            </label>
            <label className="block space-y-1 text-[12px] text-[#3F3F46]">
              <span>终端确认截止</span>
              <input
                type="date"
                value={publishForm.terminalDeadline}
                onChange={(event) =>
                  setPublishForm((current) => ({
                    ...current,
                    terminalDeadline: event.target.value,
                  }))
                }
                className="h-9 w-full rounded-md border border-[#E4E4E7] px-2 text-[13px] outline-none"
              />
            </label>
            <label className="block space-y-1 text-[12px] text-[#3F3F46]">
              <span>配送关系反馈截止</span>
              <input
                type="date"
                value={publishForm.distributionDeadline}
                onChange={(event) =>
                  setPublishForm((current) => ({
                    ...current,
                    distributionDeadline: event.target.value,
                  }))
                }
                className="h-9 w-full rounded-md border border-[#E4E4E7] px-2 text-[13px] outline-none"
              />
            </label>
            <label className="block space-y-1 text-[12px] text-[#3F3F46]">
              <span>说明</span>
              <textarea
                value={publishForm.note}
                onChange={(event) =>
                  setPublishForm((current) => ({ ...current, note: event.target.value }))
                }
                rows={3}
                placeholder="填写任务说明，供区域商务参考…"
                className="w-full rounded-md border border-[#E4E4E7] px-2 py-2 text-[13px] outline-none"
              />
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setPublishOpen(false)}>
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 bg-[#E20044] px-3.5 text-[12px] text-white hover:bg-[#C4003B]"
              onClick={() => {
                if (!publishTerminalTask(projectId, publishForm)) return
                if (publishForm.terminalDeadline) {
                  for (const row of sourceRows) {
                    setTerminalFeedbackDeadline(projectId, row.name, publishForm.terminalDeadline)
                  }
                }
                setPublishOpen(false)
              }}
            >
              {taskPublished && canRepublishTask ? '重新发布' : '发布'}
            </Button>
          </div>
        </div>
      </div>
    ) : null}

    {batchFeedbackOpen ? (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
        <div className="w-full max-w-md rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
          <h3 className="text-[14px] font-semibold text-[#18181B]">批量发送反馈</h3>
          <textarea
            value={batchFeedbackText}
            onChange={(event) => setBatchFeedbackText(event.target.value)}
            rows={4}
            placeholder="输入要发送给商务的反馈内容…"
            className="mt-3 w-full rounded-md border border-border bg-white px-3 py-2 text-[13px] outline-none"
          />
          <div className="mt-3 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setBatchFeedbackOpen(false)
                setBatchFeedbackText('')
              }}
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!batchFeedbackText.trim() || selectedNames.length === 0}
              onClick={() => {
                const text = batchFeedbackText.trim()
                for (const name of selectedNames) {
                  addTerminalFeedbackComment(projectId, name, text)
                }
                recordTerminalActivity(projectId, `批量发送反馈：${selectedNames.length} 家终端`)
                setBatchFeedbackOpen(false)
                setBatchFeedbackText('')
                setSelected({})
              }}
            >
              发送
            </Button>
          </div>
        </div>
      </div>
    ) : null}

    </div>
  )
}

const POLICY_DOC_GROUPS = [
  ['table', '表格上传'],
  ['email', '邮件上传'],
] as const

function toPolicyDemandDoc(file: PolicyDocFile): DemandPilotDocument {
  const fileType =
    file.fileType ||
    (file.name.includes('.') ? file.name.split('.').pop()!.toUpperCase() : 'FILE')
  return {
    id: file.id,
    name: file.name,
    fileType,
    version: 'v1.0',
    uploadedBy: '',
    uploadedAt: '',
    hasDemoContent: false,
    sizeLabel: file.sizeLabel || '—',
    objectUrl: file.url,
  }
}

type NoteEntry = { id: string; author: string; text: string; at: string }

function NoteAvatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-[#E4A201] font-normal text-white',
        size === 'sm' ? 'size-6 text-[10px]' : 'size-8 text-[11px]',
      )}
    >
      {paymentNoteInitials(name)}
    </span>
  )
}

/**
 * 意见与备注（追加式记录，样式同可行性评估）。
 * full：横向排列全部记录；compact：只显示最近一条，图标 + 弹窗查看全部（用于面积较小的位置）。
 */
function NotesThread({
  title = '意见与备注',
  entries,
  canAct,
  placeholder = '写下您的备注...',
  variant = 'full',
  onAdd,
  onDelete,
}: {
  title?: string
  entries: NoteEntry[]
  canAct: boolean
  placeholder?: string
  variant?: 'full' | 'compact'
  onAdd: (text: string) => boolean
  onDelete: (noteId: string) => void
}) {
  const [draft, setDraft] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const newestFirst = [...entries].reverse()
  const latest = newestFirst[0]

  const input = (
    <div className="flex items-start gap-3">
      <Textarea
        value={draft}
        disabled={!canAct}
        rows={2}
        placeholder={placeholder}
        onChange={(event) => setDraft(event.target.value)}
        className="min-h-[52px] flex-1 resize-y border-[#C9C9C9] text-[13px] font-normal shadow-none focus-visible:border-[#1B96FF] focus-visible:ring-[#1B96FF]/30"
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 shrink-0 border-[#1B96FF] bg-white px-4 text-[13px] font-normal text-[#0176D3] hover:bg-[#F3F9FF]"
        disabled={!canAct || !draft.trim()}
        onClick={() => {
          if (onAdd(draft)) setDraft('')
        }}
      >
        添加
      </Button>
    </div>
  )

  if (variant === 'full') {
    return (
      <section className="space-y-3">
        <h3 className="text-[13px] font-medium text-[#181818]">{title}</h3>
        {input}
        {newestFirst.length > 0 ? (
          <ul className="flex flex-wrap items-start gap-x-6 gap-y-3">
            {newestFirst.map((entry) => (
              <li key={entry.id} className="flex min-w-[180px] max-w-[280px] gap-2.5">
                <NoteAvatar name={entry.author} />
                <div className="min-w-0">
                  <div className="text-[13px] font-normal text-[#181818]">{entry.author}</div>
                  <div className="text-[12px] font-normal text-[#706E6B]">{entry.at}</div>
                  <p className="mt-1 whitespace-pre-wrap text-[13px] font-normal leading-5 text-[#0176D3]">
                    {entry.text}
                  </p>
                  {canAct ? (
                    <button
                      type="button"
                      className="mt-1 text-[13px] font-normal text-[#0176D3] hover:underline"
                      onClick={() => onDelete(entry.id)}
                    >
                      删除
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    )
  }

  return (
    <section className="flex min-w-0 flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[12px] font-medium text-[#181818]">{title}</h3>
        <button
          type="button"
          aria-label={`查看全部${title}`}
          title={entries.length > 0 ? `查看全部 ${entries.length} 条` : '暂无记录'}
          disabled={entries.length === 0}
          onClick={() => setDialogOpen(true)}
          className={cn(
            'inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[12px] transition-colors',
            entries.length > 0
              ? 'text-[#0176D3] hover:bg-[#F3F9FF]'
              : 'cursor-default text-[#C0C4CC]',
          )}
        >
          <History size={14} aria-hidden />
          <span className="tabular-nums">{entries.length}</span>
        </button>
      </div>
      {input}
      {latest ? (
        <div className="flex gap-2.5 rounded-md bg-[#F7F9FA] px-3 py-2.5">
          <NoteAvatar name={latest.author} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 text-[12px]">
              <span className="text-[#181818]">{latest.author}</span>
              <span className="text-[#706E6B]">{latest.at}</span>
            </div>
            <p className="mt-0.5 line-clamp-2 whitespace-pre-wrap text-[13px] leading-5 text-[#0176D3]">
              {latest.text}
            </p>
            {entries.length > 1 ? (
              <button
                type="button"
                className="mt-1 text-[12px] text-[#0176D3] hover:underline"
                onClick={() => setDialogOpen(true)}
              >
                另有 {entries.length - 1} 条，查看全部
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[min(520px,calc(100vw-2rem))]">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>共 {entries.length} 条记录，按时间由新到旧排列。</DialogDescription>
          </DialogHeader>
          <DialogBody className="max-h-[60vh] overflow-y-auto pt-2">
            {newestFirst.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-[#8C8C8C]">暂无记录</p>
            ) : (
              <ul className="divide-y divide-[#EEF1F4]">
                {newestFirst.map((entry) => (
                  <li key={entry.id} className="flex gap-3 py-3 first:pt-0">
                    <NoteAvatar name={entry.author} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[13px] text-[#181818]">{entry.author}</span>
                        <span className="text-[12px] text-[#706E6B]">{entry.at}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-[13px] leading-5 text-[#0176D3]">
                        {entry.text}
                      </p>
                      {canAct ? (
                        <button
                          type="button"
                          className="mt-1 text-[12px] text-[#0176D3] hover:underline"
                          onClick={() => onDelete(entry.id)}
                        >
                          删除
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" size="sm" variant="outline" onClick={() => setDialogOpen(false)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

/** 政策及指标测算：表格上传 / 邮件上传两个独立模块 + 意见与备注. */
export function PolicyFilePanel({ projectId }: { projectId: string }) {
  const bucket = useDemandBucket(projectId)
  const canAct = canActAsWorkflowOwner() && !bucket.meta?.ended
  const docs = bucket.meta?.policyDocs

  return (
    <div className="space-y-10">
      {POLICY_DOC_GROUPS.map(([group, title]) => {
        const files = docs?.[group] ?? []
        return (
          <DemandDocumentList
            key={group}
            title={title}
            emptyLabel={`暂无${title}`}
            documents={files.map(toPolicyDemandDoc)}
            canUpload={canAct}
            onUpload={(file) => {
              addPolicyFile(projectId, group, file)
            }}
            onDelete={(doc) => {
              removePolicyFile(projectId, group, doc.id)
            }}
          />
        )
      })}

      <NotesThread
        canAct={canAct}
        entries={bucket.meta?.policyNoteEntries ?? []}
        onAdd={(text) => addPolicyNote(projectId, text)}
        onDelete={(noteId) => removePolicyNote(projectId, noteId)}
      />    </div>
  )
}

export function approvalOwnersFor(
  keys: string[] | undefined,
  labels?: Partial<Record<string, string>>,
): Array<{ key: ApprovalOwnerKey; title: string; short: string }> {
  return readApprovalOwnerKeys(keys).map((key) => {
    const index = key.replace(/^owner/, '')
    return { key, title: labels?.[key]?.trim() || approvalOwnerTitle(key), short: index || key }
  })
}

export const APPROVAL_OWNERS: Array<{ key: ApprovalOwnerKey; title: string; short: string }> =
  approvalOwnersFor(undefined)

/** 政策及指标审批：负责人卡片 — 附件与意见并排，系统浅灰底. */
export function ApprovalPathPanel({ projectId }: { projectId: string }) {
  const bucket = useDemandBucket(projectId)
  const canAct = isCentralCommerceRole() && !bucket.meta?.ended
  const ownerDocs = bucket.meta?.approvalOwnerDocs ?? {}
  const ownerNotes = bucket.meta?.approvalOwnerNotes ?? {}
  const noteEntries = bucket.meta?.approvalOwnerNoteEntries ?? {}
  const ownerAssignees = bucket.meta?.approvalOwnerAssignees ?? {}
  const owners = approvalOwnersFor(
    bucket.meta?.approvalApproverKeys,
    bucket.meta?.approvalOwnerLabels,
  )

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-[14px] font-semibold text-[#262626]">审批意见收集</h3>
          <p className="mt-0.5 text-[12px] text-[#8C8C8C]">
            各负责人分别上传附件并填写意见，确认后记入阶段动态
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {owners.map((owner) => {
          const files = ownerDocs[owner.key] ?? []
          const notes = ownerNotes[owner.key] ?? ''
          const assignee = ownerAssignees[owner.key]
          return (
            <article
              key={owner.key}
              className="overflow-hidden rounded-xl border border-[#E3E7EA] bg-[#F8F9FA] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
              <header className="flex flex-wrap items-center gap-2.5 border-b border-[#E3E7EA] bg-white px-4 py-3">
                <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#262626] text-[12px] font-semibold text-white">
                  {owner.short}
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#262626]">
                    {owner.title}
                    {assignee?.name ? (
                      <span className="ml-2 font-normal text-[#002D54]">{assignee.name}</span>
                    ) : null}
                  </div>
                  <div className="text-[11px] text-[#8C8C8C]">
                    {assignee?.email ? `${assignee.email} · ` : ''}
                    附件 {files.length} · {(notes ?? '').trim() ? '意见已填写' : '待填写意见'}
                  </div>
                </div>
              </header>

              <div className="grid gap-0 lg:grid-cols-2">
                <div className="border-b border-[#E3E7EA] bg-white p-4 lg:border-r lg:border-b-0">
                  <DemandDocumentList
                    title="审批附件"
                    emptyLabel="暂无附件，点击右上角上传"
                    compact
                    documents={files.map(toPolicyDemandDoc)}
                    canUpload={canAct}
                    onUpload={(file) => {
                      addApprovalOwnerFile(projectId, owner.key, file)
                    }}
                    onDelete={(doc) => {
                      removeApprovalOwnerFile(projectId, owner.key, doc.id)
                    }}
                  />
                </div>

                <div className="bg-white p-4">
                  <NotesThread
                    variant="compact"
                    canAct={canAct}
                    entries={noteEntries[owner.key] ?? []}
                    placeholder={`填写${owner.title}的审批意见与备注…`}
                    onAdd={(text) => addApprovalOwnerNote(projectId, owner.key, owner.title, text)}
                    onDelete={(noteId) => removeApprovalOwnerNote(projectId, owner.key, noteId)}
                  />
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

const REBATE_BASE_ROWS = [
  ['协议编号', 'AG-2026-014'],
  ['返利规则', '取已签署协议'],
] as const

const REBATE_YEAR_ROWS = [
  ['计算周期', '2026 全年'],
  ['指标基数', '待业务数据回传'],
  ['实际达成', '待业务数据回传'],
  ['应返金额', '签署完成前不计算'],
  ['状态', '待计算'],
] as const

const QUARTER_LABEL: Record<PaymentQuarterKey, string> = {
  Q1: '2026 Q1',
  Q2: '2026 Q2',
  Q3: '2026 Q3',
  Q4: '2026 Q4',
}

function quarterStatusTone(status: string) {
  if (status === '已支付') return 'bg-[#84B8FF] text-white'
  if (status === '未开始') return 'bg-[#F4F4F5] text-[#71717A]'
  return 'bg-[#EAF3FF] text-[#3B7FD9]'
}

function quarterBarTone(status: string) {
  if (status === '已支付') return 'bg-[#84B8FF]'
  if (status === '未开始') return 'bg-[#D4D4D8]'
  return 'bg-[#CFE3FF]'
}
/** 返利页副标题：加大、黑色，左侧 DM 藏青竖线。 */
function paymentNoteInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return ``.toUpperCase()
  return name.trim().slice(0, 2) || '—'
}

function PayTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2.5 text-[16px] font-semibold leading-6 text-black">
        <span className="h-4 w-[3px] rounded-full bg-[#002D54]" aria-hidden />
        {children}
      </h3>
      {aside}
    </div>
  )
}

function PayField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="text-[12px] leading-4 text-[#6B7785]">{label}</div>
      {children}
    </div>
  )
}

const PAY_BOX = 'flex h-9 w-full items-center rounded-md border px-3 text-[13px] leading-none'

function PayReadValue({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return (
    <div
      className={cn(
        PAY_BOX,
        'border-[#E3E7EA] bg-[#F7F9FA] font-medium',
        muted ? 'text-[#8C8C8C]' : 'text-[#18181B]',
      )}
    >
      <span className="truncate">{children}</span>
    </div>
  )
}

function PaySelect({
  value,
  onChange,
  ariaLabel,
  options,
  placeholder,
  compact,
}: {
  value: string
  onChange: (value: string) => void
  ariaLabel: string
  options: readonly string[]
  placeholder?: string
  compact?: boolean
}) {
  return (
    <div className="relative w-full">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          'w-full cursor-pointer appearance-none rounded-md border border-[#C9D3DC] bg-white pr-8 text-[13px] font-medium leading-none outline-none transition-colors',
          'hover:border-[#002D54]/50 focus-visible:border-[#002D54] focus-visible:ring-2 focus-visible:ring-[#002D54]/15',
          compact ? 'h-8 pl-2.5' : 'h-9 pl-3',
          value ? 'text-[#18181B]' : 'text-[#8C8C8C]',
        )}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option} value={option} className="text-[#18181B]">
            {option}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        aria-hidden
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#002D54]"
      />
    </div>
  )
}

/** 返利计算与支付：阶段摘要 + 返利计算 + 阶段文件 + 意见与备注。 */
export function RebateCalcPanel({
  projectId,
  stageStatus,
  projectEnded,
}: {
  projectId: string
  stageStatus: string
  projectEnded: boolean
}) {
  const bucket = useDemandBucket(projectId)
  const canAct =
    isCentralCommerceRole() &&
    !bucket.meta?.ended &&
    getConcept05Project(projectId)?.currentStageId === 'payment'
  const paymentDocIds = new Set(bucket.meta?.paymentDocIds ?? [])
  const documents = bucket.documents.filter((doc) => paymentDocIds.has(doc.id))
  const frequency = bucket.meta?.paymentFrequency
  const quarters = bucket.meta?.paymentQuarters ?? {}
  const [noteDraft, setNoteDraft] = useState('')
  const noteEntries = bucket.meta?.paymentNoteEntries ?? []
  const summaryStatus = bucket.meta?.paymentSummaryStatus ?? (canAct ? '进行中' : stageStatus)

  return (
    <div className="space-y-8">
      <section>
        <PayTitle>阶段摘要</PayTitle>
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          <PayField label="支付频率">
            {canAct ? (
              <PaySelect
                ariaLabel="支付频率"
                value={frequency ?? ''}
                placeholder="请选择"
                options={['年度', '季度']}
                onChange={(next) =>
                  setPaymentFrequency(
                    projectId,
                    next === '年度' || next === '季度' ? next : undefined,
                  )
                }
              />
            ) : (
              <PayReadValue muted={!frequency}>{frequency ?? '未选择'}</PayReadValue>
            )}
          </PayField>
          <PayField label="计划周期">
            <PayReadValue>{PAYMENT_SUMMARY.plannedCycle}</PayReadValue>
          </PayField>
          <PayField label="负责团队">
            <PayReadValue>{PAYMENT_SUMMARY.owner}</PayReadValue>
          </PayField>
          <PayField label="状态">
            {projectEnded ? (
              <PayReadValue>已结束</PayReadValue>
            ) : canAct ? (
              <PaySelect
                ariaLabel="返利阶段状态"
                value={summaryStatus}
                options={['未进行', '进行中', '已完成']}
                onChange={(next) =>
                  setPaymentSummaryStatus(projectId, next as '未进行' | '进行中' | '已完成')
                }
              />
            ) : (
              <PayReadValue>{summaryStatus}</PayReadValue>
            )}
          </PayField>
        </div>
      </section>

      <section>
        <PayTitle
          aside={
            frequency ? (
              <span className="inline-flex h-6 items-center rounded-full bg-[#002D54]/8 px-2.5 text-[12px] font-medium text-[#002D54]">
                按{frequency}支付
              </span>
            ) : null
          }
        >
          返利计算
        </PayTitle>

        {!frequency ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-[#C9D3DC] bg-[#F7F9FA] px-6 py-12 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-[#E20044]/10 text-[16px] font-semibold text-[#E20044]">
              ?
            </span>
            <p className="text-[14px] font-medium text-[#18181B]">尚未选择支付频率</p>
            <p className="text-[12px] text-[#6B7785]">
              请先在上方「阶段摘要」中选择支付频率（年度 / 季度），选择后将展示对应的返利计算情况
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
              {REBATE_BASE_ROWS.map(([label, value]) => (
                <PayField key={label} label={label}>
                  <PayReadValue>{value}</PayReadValue>
                </PayField>
              ))}
              <PayField label="支付频率">
                <PayReadValue>{frequency}</PayReadValue>
              </PayField>
            </div>

            {frequency === '年度' ? (
              <div className="rounded-lg border border-[#E3E7EA] bg-[#FBFCFD] p-4">
                <div className="mb-3 text-[14px] font-semibold text-black">2026 全年</div>
                <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                  {REBATE_YEAR_ROWS.map(([label, value]) => (
                    <PayField key={label} label={label}>
                      <PayReadValue muted={label !== '计算周期'}>{value}</PayReadValue>
                    </PayField>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-4 gap-2" aria-label="各季度进度">
                  {PAYMENT_QUARTER_KEYS.map((key) => {
                    const status = quarters[key]?.status ?? '待计算'
                    return (
                      <div key={key} className="space-y-1.5">
                        <div className={cn('h-1.5 rounded-full', quarterBarTone(status))} />
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-semibold text-black">{key}</span>
                          <span className="text-[#6B7785]">{status}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {PAYMENT_QUARTER_KEYS.map((key) => {
                    const info = quarters[key] ?? { status: '待计算' as const }
                    return (
                      <article
                        key={key}
                        className="relative overflow-hidden rounded-xl border border-[#E3E7EA] bg-white"
                      >
                        <span
                          className={cn('absolute inset-y-0 left-0 w-1', quarterBarTone(info.status))}
                          aria-hidden
                        />
                        <header className="flex items-center justify-between gap-3 border-b border-[#EEF1F4] bg-[#F7F9FA] py-3 pl-5 pr-4">
                          <div className="text-[14px] font-semibold text-black">
                            {QUARTER_LABEL[key]}
                          </div>
                          {canAct ? (
                            <div className="w-[112px]">
                              <PaySelect
                                compact
                                ariaLabel={`${QUARTER_LABEL[key]}状态`}
                                value={info.status}
                                options={PAYMENT_QUARTER_STATUSES}
                                onChange={(next) =>
                                  setPaymentQuarter(projectId, key, {
                                    status: next as PaymentQuarterStatus,
                                  })
                                }
                              />
                            </div>
                          ) : (
                            <span
                              className={cn(
                                'inline-flex h-6 items-center rounded px-2.5 text-[12px] font-medium',
                                quarterStatusTone(info.status),
                              )}
                            >
                              {info.status}
                            </span>
                          )}
                        </header>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-4 py-4 pl-5 pr-4">
                          {(
                            [
                              ['baseline', '指标基数', '待业务数据回传'],
                              ['actual', '实际达成', '待业务数据回传'],
                              ['amount', '应返金额', '签署完成前不计算'],
                            ] as const
                          ).map(([field, label, placeholder]) => (
                            <PayField key={field} label={label}>
                              {canAct ? (
                                <input
                                  value={info[field] ?? ''}
                                  placeholder={placeholder}
                                  onChange={(event) =>
                                    setPaymentQuarter(projectId, key, {
                                      [field]: event.target.value,
                                    })
                                  }
                                  className={cn(
                                    PAY_BOX,
                                    'border-[#C9D3DC] bg-white font-medium text-[#18181B] outline-none transition-colors placeholder:font-normal placeholder:text-[#A3A3A3]',
                                    'hover:border-[#002D54]/50 focus:border-[#002D54] focus:ring-2 focus:ring-[#002D54]/15',
                                  )}
                                />
                              ) : (
                                <PayReadValue muted={!info[field]?.trim()}>
                                  {info[field]?.trim() || placeholder}
                                </PayReadValue>
                              )}
                            </PayField>
                          ))}
                          <PayField label="计算周期">
                            <PayReadValue>{QUARTER_LABEL[key]}</PayReadValue>
                          </PayField>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section>
        <DemandDocumentList
          title="阶段文件"
          titleClassName="flex items-center gap-2.5 text-[16px] font-semibold leading-6 text-black before:h-4 before:w-[3px] before:rounded-full before:bg-[#002D54] before:content-['']"
          emptyLabel="暂无阶段文件"
          documents={documents}
          canUpload={canAct}
          onUpload={(file) => {
            addPaymentDocument(projectId, file)
          }}
          onDelete={(doc) => {
            removePaymentDocument(projectId, doc.id)
          }}
        />
      </section>

      <section>
        <PayTitle>意见与备注</PayTitle>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <Textarea
              value={noteDraft}
              disabled={!canAct}
              rows={2}
              placeholder="写下您的备注..."
              onChange={(event) => setNoteDraft(event.target.value)}
              className="min-h-[52px] flex-1 resize-y border-[#C9C9C9] text-[13px] font-normal shadow-none focus-visible:border-[#1B96FF] focus-visible:ring-[#1B96FF]/30"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 shrink-0 border-[#1B96FF] bg-white px-4 text-[13px] font-normal text-[#0176D3] hover:bg-[#F3F9FF]"
              disabled={!canAct || !noteDraft.trim()}
              onClick={() => {
                if (addPaymentNote(projectId, noteDraft)) setNoteDraft('')
              }}
            >
              添加
            </Button>
          </div>
          {noteEntries.length > 0 ? (
            <ul className="flex flex-wrap items-start gap-x-6 gap-y-3">
              {[...noteEntries].reverse().map((entry) => (
                <li key={entry.id} className="flex min-w-[180px] max-w-[280px] gap-2.5">
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#E4A201] text-[11px] font-normal text-white">
                    {paymentNoteInitials(entry.author)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-normal text-[#181818]">{entry.author}</div>
                    <div className="text-[12px] font-normal text-[#706E6B]">{entry.at}</div>
                    <p className="mt-1 whitespace-pre-wrap text-[13px] font-normal leading-5 text-[#0176D3]">
                      {entry.text}
                    </p>
                    {canAct ? (
                      <button
                        type="button"
                        className="mt-1 text-[13px] font-normal text-[#0176D3] hover:underline"
                        onClick={() => removePaymentNote(projectId, entry.id)}
                      >
                        删除
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
    </div>
  )
}


function TerminalArchivePanel({
  projectId,
  yilian,
  bu,
  disabled,
}: {
  projectId: string
  yilian: TerminalArchiveFile[]
  bu: TerminalArchiveFile[]
  disabled?: boolean
}) {
  return (
    <div className="border-t border-[#E3E7EA] bg-[#F8F9FA] px-3 py-2.5">
      <div className="mb-2 text-[13px] font-medium text-[#262626]">归档文件</div>
      <div className="grid gap-2 md:grid-cols-2">
      <TerminalArchiveLane
        projectId={projectId}
        kind="yilian"
        title="易联结果归档"
        docs={yilian}
        disabled={disabled}
      />
      <TerminalArchiveLane
        projectId={projectId}
        kind="bu"
        title="BU 结果归档"
        docs={bu}
        disabled={disabled}
      />
      </div>
    </div>
  )
}

function TerminalArchiveLane({
  projectId,
  kind,
  title,
  docs,
  disabled,
}: {
  projectId: string
  kind: TerminalArchiveKind
  title: string
  docs: TerminalArchiveFile[]
  disabled?: boolean
}) {
  const [historyOpen, setHistoryOpen] = useState(false)
  const count = docs.length
  const history = [...docs].reverse()

  return (
    <>
      <div className="flex items-center gap-3 rounded-lg border border-[#E3E7EA] bg-white px-3 py-2.5">
        <span
          className={cn(
            'inline-flex size-9 shrink-0 items-center justify-center rounded-lg',
            count > 0 ? 'bg-[#F6FFED] text-[#389E0D]' : 'bg-[#F4F7F9] text-[#9099A3]',
          )}
        >
          <FileIcon size={16} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium text-[#262626]">{title}</div>
          <div className={cn('mt-0.5 text-[12px]', count > 0 ? 'text-[#389E0D]' : 'text-[#8C8C8C]')}>
            {count > 0 ? `已存档 ${count} 个文件` : '待补充材料'}
          </div>
        </div>
        <button
          type="button"
          className={cn(
            'relative inline-flex size-8 items-center justify-center rounded-md border border-[#E3E7EA] bg-white text-[#002D54] hover:bg-[#F4F7F9]',
            count === 0 && 'text-[#A1A1AA]',
          )}
          title={count > 0 ? '查看存档记录' : '暂无存档记录'}
          aria-label={`${title}存档记录`}
          onClick={() => setHistoryOpen(true)}
        >
          <History size={15} aria-hidden />
          {count > 0 ? (
            <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#002D54] px-1 text-[10px] leading-none text-white">
              {count}
            </span>
          ) : null}
        </button>
        <label
          className={cn(
            'inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-[#E3E7EA] bg-white px-3 text-[12px] text-[#002D54] hover:bg-[#F4F7F9]',
            disabled && 'pointer-events-none opacity-50',
          )}
        >
          <Upload size={13} aria-hidden />
          上传
          <input
            type="file"
            multiple
            className="sr-only"
            disabled={disabled}
            onChange={(event) => {
              const files = event.target.files
              if (files && files.length > 0) addTerminalArchiveFiles(projectId, kind, files)
              event.target.value = ''
            }}
          />
        </label>
      </div>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="w-[min(520px,calc(100vw-2rem))]">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {count > 0 ? `共 ${count} 次存档，最新在上` : '还没有存档记录'}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {count === 0 ? (
              <p className="py-6 text-center text-[13px] text-[#8C8C8C]">上传后会在这里保留每一次记录</p>
            ) : (
              <ul className="space-y-2">
                {history.map((doc, index) => {
                  const version = count - index
                  const isLatest = index === 0
                  return (
                    <li
                      key={doc.id}
                      className="flex items-start gap-2 rounded-lg border border-[#EEF1F4] bg-[#F8FAFB] px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              'inline-flex h-[18px] items-center rounded px-1.5 text-[10px] font-medium',
                              isLatest ? 'bg-[#002D54] text-white' : 'bg-[#E8ECF0] text-[#4B5563]',
                            )}
                          >
                            #{version}
                          </span>
                          {isLatest ? <span className="text-[10px] text-[#002D54]">最新</span> : null}
                          <span className="truncate text-[13px] text-[#1A2332]">{doc.name}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-2 text-[11px] text-[#6B7280]">
                          <span>{doc.uploadedBy}</span>
                          <span aria-hidden>·</span>
                          <span>{doc.uploadedAt}</span>
                          {doc.sizeLabel ? (
                            <>
                              <span aria-hidden>·</span>
                              <span>{doc.sizeLabel}</span>
                            </>
                          ) : null}
                          {doc.fileType ? (
                            <>
                              <span aria-hidden>·</span>
                              <span>{doc.fileType}</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center">
                        <a
                          href={doc.url}
                          download={doc.name}
                          className="inline-flex size-7 items-center justify-center rounded-md text-[#002D54] hover:bg-white"
                          title="下载"
                        >
                          <Download size={14} aria-hidden />
                        </a>
                        {!disabled ? (
                          <button
                            type="button"
                            className="inline-flex size-7 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-white hover:text-[#CF1322]"
                            title="删除此条存档"
                            onClick={() => removeTerminalArchiveFile(projectId, kind, doc.id)}
                          >
                            <X size={14} aria-hidden />
                          </button>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  )
}
