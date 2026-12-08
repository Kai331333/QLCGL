import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxList,
} from '@/components/ui/combobox'
import { getStage } from '@/data/stages'
import { STAGE_IDS, type StageId, type StageStatus } from '@/data/types'
import { cn } from '@/lib/utils'
import { SparklesIcon } from 'lucide-react'
import {
  FlowConfigFields,
  IncludeIndicatorCalcFields,
  showsIncludeIndicatorCalc,
} from './FlowConfigDialog'
import {
  createConcept05Project,
  findDuplicateConcept05Projects,
  type HistoricalStageConfirm,
} from './projectStore'
import { useConcept05Role } from './roleStore'
import {
  PARSE_STAGE_LABELS,
  parseEmailToProjectDraft,
  type FieldParseStatus,
  type FieldSource,
  type ParsedProjectDraft,
  type StageSuggestion,
} from './emailParseDemo'
import {
  CreationFileUpload,
  type ClassifiedCreationFiles,
} from './CreationFileUpload'
import { EmailUploadZone, createDemoEmailFile } from './EmailUploadZone'
import { C05_PROJECT_TYPES, C05_REGIONS } from './projectFieldOptions'

const REGIONS = [...C05_REGIONS]
const PROJECT_TYPES = [...C05_PROJECT_TYPES]
const STAGE_STATUS_OPTIONS: StageStatus[] = [
  '未开始',
  '进行中',
  '等待反馈',
  '待审批',
  '已退回',
  '已完成',
]

type Step = 'chooser' | 'email_input' | 'parsing' | 'review' | 'manual'
export type CreateProjectInitialStep = 'chooser' | 'email_input' | 'manual'
type EmailInputMode = 'upload' | 'paste'
type OnboardingMode = 'new' | 'historical'

type FieldKey =
  | 'name'
  | 'region'
  | 'projectType'
  | 'demandBackground'
  | 'cooperationScope'
  | 'flowStart'
  | 'flowSkip'

const EMPTY_UPLOAD: ClassifiedCreationFiles = {
  primaryEmail: null,
  isDemoEmail: false,
  supporting: [],
}

type FieldMeta = { status: FieldParseStatus; source: FieldSource; excerpt?: string }

type HistRow = {
  stageId: StageId
  status: StageStatus
  completedAt: string
  owner: string
  evidence: string
  verification: '已识别' | '需要确认' | '待核实'
}

const STATUS_STYLE: Record<string, string> = {
  已识别: 'text-[#3F3F46] bg-[#F4F4F5]',
  建议值: 'text-[#92400E] bg-[#FEF3C7]',
  需要确认: 'text-[#92400E] bg-[#FEF3C7]',
  缺失: 'text-[#B91C1C] bg-[#FEE2E2]',
  待核实: 'text-[#71717A] bg-[#F4F4F5]',
}

function displayStatus(s: FieldParseStatus) {
  return s === '建议值' ? '需要确认' : s
}

function suggestionsToRows(list: StageSuggestion[]): HistRow[] {
  return STAGE_IDS.map((id) => {
    const s = list.find((x) => x.stageId === id)
    const raw = s?.suggestedStatus
    const status: StageStatus =
      raw === '待核实' || !raw ? '未开始' : (raw as StageStatus)
    return {
      stageId: id,
      status: raw === '待核实' ? '未开始' : status,
      completedAt: s?.completedAt ?? '',
      owner: s?.owner ?? '',
      evidence: s?.evidence ?? '',
      verification: s?.verification ?? '待核实',
    }
  })
}

export function CreateProjectDialog({
  open,
  onOpenChange,
  initialStep = 'chooser',
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialStep?: CreateProjectInitialStep
}) {
  const role = useConcept05Role()
  const navigate = useNavigate()
  const parseTimerRef = useRef<number[]>([])

  const [step, setStep] = useState<Step>(initialStep)
  const [emailMode, setEmailMode] = useState<EmailInputMode>('upload')
  const [emailUpload, setEmailUpload] = useState<ClassifiedCreationFiles>(EMPTY_UPLOAD)
  const [manualUpload, setManualUpload] = useState<ClassifiedCreationFiles>(EMPTY_UPLOAD)
  const [pastedBody, setPastedBody] = useState('')
  const [parseStageIdx, setParseStageIdx] = useState(0)
  const [parseError, setParseError] = useState<string | null>(null)
  const [draftLabel, setDraftLabel] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [sourceEmailMeta, setSourceEmailMeta] = useState<{
    fileName?: string
    subject?: string
    parseMode: 'demo'
  } | null>(null)

  const [name, setName] = useState('')
  const [region, setRegion] = useState('华东')
  const [projectType, setProjectType] = useState(PROJECT_TYPES[0]!)
  const [demandBackground, setDemandBackground] = useState('')
  const [cooperationScope, setCooperationScope] = useState('')
  const [demandSourcePerson, setDemandSourcePerson] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [fieldMeta, setFieldMeta] = useState<Partial<Record<FieldKey, FieldMeta>>>({})
  const [error, setError] = useState<string | null>(null)
  const [showProcessHint, setShowProcessHint] = useState(false)

  const [onboardingMode, setOnboardingMode] = useState<OnboardingMode>('new')
  const [histRows, setHistRows] = useState<HistRow[]>([])
  const [confirmedCurrentStage, setConfirmedCurrentStage] = useState<StageId>('demand')
  const [dupWarning, setDupWarning] = useState<string | null>(null)
  const [dupAck, setDupAck] = useState(false)
  const [flowSelected, setFlowSelected] = useState<StageId[]>([...STAGE_IDS])
  const [includeIndicatorCalc, setIncludeIndicatorCalc] = useState(false)

  const clearParseTimers = () => {
    parseTimerRef.current.forEach((id) => window.clearTimeout(id))
    parseTimerRef.current = []
  }

  const reset = () => {
    clearParseTimers()
    setStep(initialStep)
    setEmailMode('upload')
    setEmailUpload(EMPTY_UPLOAD)
    setManualUpload(EMPTY_UPLOAD)
    setPastedBody('')
    setParseStageIdx(0)
    setParseError(null)
    setDraftLabel(null)
    setWarnings([])
    setSourceEmailMeta(null)
    setName('')
    setRegion('华东')
    setProjectType(PROJECT_TYPES[0]!)
    setDemandBackground('')
    setCooperationScope('')
    setDemandSourcePerson('')
    setFiles([])
    setFieldMeta({})
    setError(null)
    setShowProcessHint(false)
    setOnboardingMode('new')
    setHistRows([])
    setConfirmedCurrentStage('demand')
    setDupWarning(null)
    setDupAck(false)
    setFlowSelected([...STAGE_IDS])
    setIncludeIndicatorCalc(false)
  }

  useEffect(() => () => clearParseTimers(), [])

  useEffect(() => {
    if (!open) return
    setStep(initialStep)
  }, [open, initialStep])

  const parseReady =
    emailMode === 'upload'
      ? !!emailUpload.primaryEmail
      : pastedBody.trim().length > 0

  const applyDraft = (draft: ParsedProjectDraft) => {
    setDraftLabel(draft.label)
    setWarnings(draft.warnings)
    setSourceEmailMeta({
      fileName: draft.emailFileName,
      subject: draft.subject,
      parseMode: 'demo',
    })
    setName(draft.fields.name.value)
    setRegion(draft.fields.region.value || '华东')
    setProjectType(draft.fields.projectType.value || PROJECT_TYPES[0]!)
    setDemandBackground(draft.fields.demandBackground.value)
    setCooperationScope(draft.fields.cooperationScope.value)
    setDemandSourcePerson(draft.fields.demandSourcePerson.value)
    setFieldMeta({
      name: {
        status: draft.fields.name.status,
        source: draft.fields.name.source,
        excerpt: draft.fields.name.excerpt,
      },
      region: {
        status: draft.fields.region.status,
        source: draft.fields.region.source,
        excerpt: draft.fields.region.excerpt,
      },
      projectType: {
        status: draft.fields.projectType.status,
        source: draft.fields.projectType.source,
        excerpt: draft.fields.projectType.excerpt,
      },
      demandBackground: {
        status: draft.fields.demandBackground.status,
        source: draft.fields.demandBackground.source,
        excerpt: draft.fields.demandBackground.excerpt,
      },
      cooperationScope: {
        status: draft.fields.cooperationScope.status,
        source: draft.fields.cooperationScope.source,
        excerpt: draft.fields.cooperationScope.excerpt,
      },
    })
    setFiles([...emailUpload.supporting])
    setHistRows(suggestionsToRows(draft.suggestedStages))
    const payment = draft.suggestedStages.find((s) => s.stageId === 'payment')
    setConfirmedCurrentStage(
      payment?.verification === '需要确认' || payment?.suggestedStatus === '进行中'
        ? 'payment'
        : 'demand',
    )
    setOnboardingMode('new')
    setDupAck(false)
    setDupWarning(null)
    setStep('review')
  }

  const startParse = () => {
    setParseError(null)
    setError(null)
    if (!parseReady) {
      setParseError(
        emailMode === 'upload'
          ? '请先选择演示邮件（点击上传区域）'
          : '请粘贴非空的邮件正文',
      )
      return
    }
    setStep('parsing')
    setParseStageIdx(0)
    clearParseTimers()

    PARSE_STAGE_LABELS.forEach((_, i) => {
      const id = window.setTimeout(() => setParseStageIdx(i), i * 550)
      parseTimerRef.current.push(id)
    })

    const finishId = window.setTimeout(() => {
      // Only the primary email / paste body is parsed — supporting docs stay attachments.
      if (emailMode === 'paste') {
        const pasteOnly = parseEmailToProjectDraft({
          emailFile: null,
          pastedBody,
          supportingFiles: emailUpload.supporting,
        })
        if (!pasteOnly.ok) {
          setParseError(pasteOnly.error)
          setStep('email_input')
          return
        }
        applyDraft({
          ...pasteOnly.draft,
          emailFileName:
            emailUpload.primaryEmail?.name ?? pasteOnly.draft.emailFileName,
        })
        return
      }
      const result = parseEmailToProjectDraft({
        emailFile: emailUpload.primaryEmail,
        pastedBody: '',
        supportingFiles: emailUpload.supporting,
      })
      if (!result.ok) {
        setParseError(result.error)
        setStep('email_input')
        return
      }
      applyDraft(result.draft)
    }, PARSE_STAGE_LABELS.length * 550 + 200)
    parseTimerRef.current.push(finishId)
  }

  const validate = () => {
    if (!name.trim()) return '请填写项目名称'
    if (!region.trim()) return '请选择区域'
    if (!projectType.trim()) return '请选择项目类型'
    if (!demandBackground.trim()) return '请填写需求说明'
    if (!cooperationScope.trim()) return '请填写合作范围'
    if (onboardingMode === 'historical' && step === 'review') {
      if (!confirmedCurrentStage) return '请确认当前阶段'
    }
    return null
  }

  const submit = (asDraft: boolean) => {
    const err = validate()
    if (err) {
      setError(err)
      return
    }
    const dups = findDuplicateConcept05Projects(name)
    if (dups.length > 0 && !dupAck) {
      setDupWarning(
        `可能与已有项目重复：${dups.map((d) => d.name).join('、')}。请确认后再次提交。`,
      )
      setDupAck(true)
      return
    }

    const historicalStages: HistoricalStageConfirm[] | undefined =
      onboardingMode === 'historical'
        ? histRows.map((r) => ({
            stageId: r.stageId,
            status: r.status,
            completedAt: r.completedAt || undefined,
            owner: r.owner || undefined,
            evidence: r.evidence || undefined,
            verification: r.verification,
          }))
        : undefined

    const manualSourceMeta =
      step === 'manual' && manualUpload.primaryEmail
        ? {
            fileName: manualUpload.primaryEmail.name,
            parseMode: 'demo' as const,
          }
        : undefined

    const useFlow = !(onboardingMode === 'historical' && step === 'review')
    const selectedFlow = flowSelected.includes('demand')
      ? flowSelected
      : (['demand', ...flowSelected] as StageId[])
    const skipStageIds = useFlow
      ? STAGE_IDS.filter((id) => id !== 'demand' && !selectedFlow.includes(id))
      : undefined
    const project = createConcept05Project({
      name,
      region,
      projectType,
      demandBackground,
      cooperationScope,
      demandSourcePerson: demandSourcePerson || undefined,
      asDraft,
      files: step === 'manual' ? manualUpload.supporting : files,
      sourceEmail: sourceEmailMeta ?? manualSourceMeta,
      onboardingMode: step === 'manual' ? 'new' : onboardingMode,
      currentStageId:
        onboardingMode === 'historical' && step === 'review' ? confirmedCurrentStage : 'demand',
      historicalStages,
      startStageId: useFlow ? 'demand' : undefined,
      skipStageIds,
      includeIndicatorCalc: useFlow ? includeIndicatorCalc : undefined,
    })
    const stage = useFlow ? 'demand' : confirmedCurrentStage
    reset()
    onOpenChange(false)
    navigate(`/concept-05/projects/${project.id}?stage=${stage}`)
  }

  const title =
    step === 'chooser'
      ? '选择发起方式'
      : step === 'email_input' || step === 'parsing'
        ? '从邮件智能创建'
        : step === 'review'
          ? '确认项目信息'
          : '手动创建项目'

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) reset()
        onOpenChange(v)
      }}
    >
      <DialogContent className="w-[min(560px,calc(100vw-2rem))]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {step === 'chooser'
              ? '选择从邮件解析或手动填写。AI 结果需人工确认后才会立项。'
              : step === 'review'
                ? draftLabel ?? '请确认并补全必填信息（演示解析，非生产 AI）'
                : step === 'parsing'
                  ? '演示解析进行中（非生产 AI）'
                  : 'Concept 05 需求发起 · 本地原型'}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-3">
          {step === 'chooser' ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setStep('email_input')}
                className="w-full rounded-md border border-[#E4E4E7] bg-white px-3 py-3 text-left hover:bg-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
              >
                <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#18181B]">
                  <SparklesIcon size={14} className="text-[#52525B]" aria-hidden />
                  从邮件智能创建
                </div>
                <p className="mt-1 text-[12px] leading-[18px] text-[#71717A]">
                  上传需求邮件或粘贴邮件正文，系统将识别项目信息和附件。
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFieldMeta({})
                  setSourceEmailMeta(null)
                  setDraftLabel(null)
                  setOnboardingMode('new')
                  setStep('manual')
                }}
                className="w-full rounded-md border border-[#E4E4E7] bg-white px-3 py-3 text-left hover:bg-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
              >
                <div className="text-[13px] font-medium text-[#18181B]">手动创建</div>
                <p className="mt-1 text-[12px] leading-[18px] text-[#71717A]">
                  直接填写项目基础信息和需求内容。
                </p>
              </button>
              {showProcessHint ? (
                <ol className="mt-2 space-y-1 border-t border-[#E4E4E7] pt-2 text-[12px] text-[#52525B]">
                  <li>1. 上传邮件或填写需求</li>
                  <li>2. 确认项目信息与附件</li>
                  <li>3. 创建项目并进入需求发起</li>
                </ol>
              ) : (
                <button
                  type="button"
                  className="text-[12px] text-[#71717A] underline-offset-2 hover:underline"
                  onClick={() => setShowProcessHint(true)}
                >
                  了解项目发起流程
                </button>
              )}
            </div>
          ) : null}

          {step === 'email_input' ? (
            <div className="space-y-3">
              {/* ReUI c-tabs-1: default TabsList segmented control */}
              <Tabs
                value={emailMode}
                onValueChange={(v) => setEmailMode(v as EmailInputMode)}
                className="w-full gap-3"
              >
                <TabsList className="grid h-8 w-full grid-cols-2 p-[3px]">
                  <TabsTrigger value="upload" className="h-7 text-[12px]">
                    上传邮件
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
                      emailMode === 'upload'
                        ? 'opacity-100'
                        : 'pointer-events-none opacity-0',
                    )}
                  >
                    <EmailUploadZone
                      selected={!!emailUpload.primaryEmail}
                      fileName={emailUpload.primaryEmail?.name}
                      isDemo={emailUpload.isDemoEmail}
                      onSelectDemo={() => {
                        setEmailUpload({
                          primaryEmail: createDemoEmailFile(),
                          isDemoEmail: true,
                          supporting: emailUpload.supporting,
                        })
                        setParseError(null)
                      }}
                      onClear={() => {
                        setEmailUpload({
                          ...emailUpload,
                          primaryEmail: null,
                          isDemoEmail: false,
                        })
                      }}
                    />
                  </TabsContent>
                  <TabsContent
                    value="paste"
                    forceMount
                    className={cn(
                      'absolute inset-0 mt-0 transition-opacity duration-150 ease-out',
                      emailMode === 'paste'
                        ? 'opacity-100'
                        : 'pointer-events-none opacity-0',
                    )}
                  >
                    <Textarea
                      value={pastedBody}
                      onChange={(e) => setPastedBody(e.target.value)}
                      placeholder="粘贴邮件主题及正文内容..."
                      aria-label="粘贴邮件正文"
                      className="h-full min-h-[168px] w-full resize-none bg-white text-[13px]"
                    />
                  </TabsContent>
                </div>
              </Tabs>

              {parseError ? (
                <div className="space-y-1.5">
                  <p className="text-[12px] text-[#B91C1C]" role="alert">
                    {parseError}
                  </p>
                  <button
                    type="button"
                    className="text-[12px] text-[#52525B] underline-offset-2 hover:underline"
                    onClick={() => {
                      setFieldMeta({})
                      setSourceEmailMeta(null)
                      setStep('manual')
                    }}
                  >
                    改为手动创建
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 'parsing' ? (
            <div className="space-y-2 py-2">
              {PARSE_STAGE_LABELS.map((label, i) => (
                <div
                  key={label}
                  className={cn(
                    'flex items-center gap-2 text-[13px]',
                    i <= parseStageIdx ? 'text-[#18181B]' : 'text-[#A1A1AA]',
                  )}
                >
                  <span className="tabular-nums text-[11px] text-[#A1A1AA]">{i + 1}</span>
                  {label}
                  {i === parseStageIdx ? (
                    <span className="text-[11px] text-[#71717A]">…</span>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {step === 'review' || step === 'manual' ? (
            <>
              <ProjectFormFields
                roleLabel={`${role.title} · ${role.org}`}
                name={name}
                setName={setName}
                demandSourcePerson={demandSourcePerson}
                setDemandSourcePerson={setDemandSourcePerson}
                region={region}
                setRegion={setRegion}
                projectType={projectType}
                setProjectType={setProjectType}
                demandBackground={demandBackground}
                setDemandBackground={setDemandBackground}
                cooperationScope={cooperationScope}
                setCooperationScope={setCooperationScope}
                upload={step === 'manual' ? manualUpload : {
                  primaryEmail: null,
                  isDemoEmail: false,
                  supporting: files,
                }}
                onUploadChange={
                  step === 'manual'
                    ? setManualUpload
                    : (next) => setFiles(next.supporting)
                }
                showUnifiedUpload={step === 'manual' || step === 'review'}
                fieldMeta={step === 'review' ? fieldMeta : undefined}
                warnings={step === 'review' ? warnings : undefined}
                sourceEmail={step === 'review' ? sourceEmailMeta : null}
                flowSelected={flowSelected}
                setFlowSelected={setFlowSelected}
                includeIndicatorCalc={includeIndicatorCalc}
                setIncludeIndicatorCalc={setIncludeIndicatorCalc}
              />

              {step === 'review' ? (
                <div className="space-y-2 border-t border-[#E4E4E7] pt-3">
                  <h4 className="text-[11px] font-semibold tracking-wide text-[#A1A1AA]">
                    立项方式
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'new' as const, label: '新项目立项' },
                        { id: 'historical' as const, label: '历史项目补录' },
                      ] as const
                    ).map((opt) => (
                      <label
                        key={opt.id}
                        className={cn(
                          'flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-[12px]',
                          onboardingMode === opt.id
                            ? 'border-[#18181B] bg-[#FAFAFA] text-[#18181B]'
                            : 'border-[#E4E4E7] text-[#52525B]',
                        )}
                      >
                        <input
                          type="radio"
                          name="c05-onboarding-mode"
                          className="sr-only"
                          checked={onboardingMode === opt.id}
                          onChange={() => setOnboardingMode(opt.id)}
                        />
                        {opt.label}
                      </label>
                    ))}
                  </div>
                  {onboardingMode === 'historical' ? (
                    <HistoricalStageReview
                      rows={histRows}
                      setRows={setHistRows}
                      currentStageId={confirmedCurrentStage}
                      setCurrentStageId={setConfirmedCurrentStage}
                    />
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}

          {dupWarning ? (
            <p className="text-[12px] text-[#92400E]" role="alert">
              {dupWarning}
            </p>
          ) : null}
          {error ? (
            <p className="text-[12px] text-[#B42318]" role="alert">
              {error}
            </p>
          ) : null}
        </DialogBody>

        <DialogFooter>
          {step === 'chooser' ? (
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              取消
            </Button>
          ) : null}

          {step === 'email_input' ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => setStep('chooser')}>
                返回
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!parseReady}
                onClick={startParse}
                className="gap-1.5"
              >
                <SparklesIcon size={14} aria-hidden />
                智能解析
              </Button>
            </>
          ) : null}

          {step === 'parsing' ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                clearParseTimers()
                setStep('email_input')
              }}
            >
              返回
            </Button>
          ) : null}

          {step === 'review' || step === 'manual' ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStep(step === 'review' ? 'email_input' : 'chooser')}
              >
                返回
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => submit(true)}>
                保存为草稿
              </Button>
              <Button type="button" size="sm" onClick={() => submit(false)}>
                {dupAck && dupWarning ? '确认并继续' : '确认立项'}
              </Button>
            </>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function HistoricalStageReview({
  rows,
  setRows,
  currentStageId,
  setCurrentStageId,
}: {
  rows: HistRow[]
  setRows: (rows: HistRow[]) => void
  currentStageId: StageId
  setCurrentStageId: (id: StageId) => void
}) {
  const patch = (stageId: StageId, next: Partial<HistRow>) => {
    setRows(rows.map((r) => (r.stageId === stageId ? { ...r, ...next } : r)))
  }

  return (
    <div className="space-y-2 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] p-2.5">
      <p className="text-[11px] text-[#71717A]">
        AI 阶段建议仅供参考，需人工确认。缺失证据标记为「待核实」，不会自动写进历史业务事件。
      </p>
      <div className="space-y-1">
        <div className="text-[12px] font-medium text-[#3F3F46]">确认当前阶段</div>
        <Select
          value={currentStageId}
          onChange={(e) => setCurrentStageId(e.target.value as StageId)}
          aria-label="确认当前阶段"
          className="w-full bg-white"
        >
          {STAGE_IDS.map((id) => (
            <option key={id} value={id}>
              {getStage(id).name}
            </option>
          ))}
        </Select>
      </div>
      <ul className="max-h-52 space-y-2 overflow-y-auto pr-0.5">
        {rows.map((r) => (
          <li key={r.stageId} className="rounded border border-[#E4E4E7] bg-white px-2 py-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#18181B]">
                {getStage(r.stageId).name}
              </span>
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 text-[10px] font-medium',
                  STATUS_STYLE[r.verification],
                )}
              >
                {r.verification}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <Select
                value={r.status}
                onChange={(e) =>
                  patch(r.stageId, {
                    status: e.target.value as StageStatus,
                    verification:
                      r.verification === '待核实' ? '需要确认' : r.verification,
                  })
                }
                aria-label={`${getStage(r.stageId).name} 状态`}
                className="h-7 text-[11px]"
              >
                {STAGE_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
              <Input
                value={r.completedAt}
                onChange={(e) => patch(r.stageId, { completedAt: e.target.value })}
                placeholder="完成日期（业务）"
                aria-label={`${getStage(r.stageId).name} 完成日期`}
                className="h-7 text-[11px]"
              />
              <Input
                value={r.owner}
                onChange={(e) => patch(r.stageId, { owner: e.target.value })}
                placeholder="负责人/团队"
                aria-label={`${getStage(r.stageId).name} 负责人`}
                className="h-7 text-[11px]"
              />
              <Input
                value={r.evidence}
                onChange={(e) => patch(r.stageId, { evidence: e.target.value })}
                placeholder="证据引用"
                aria-label={`${getStage(r.stageId).name} 证据`}
                className="h-7 text-[11px]"
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function MetaBadge({ meta }: { meta?: FieldMeta }) {
  if (!meta) return null
  return (
    <span
      className={cn(
        'rounded px-1.5 py-0.5 text-[10px] font-medium',
        STATUS_STYLE[displayStatus(meta.status)],
      )}
    >
      {displayStatus(meta.status)}
      <span className="mx-1 text-[#D4D4D8]">·</span>
      {meta.source}
      {meta.excerpt ? <SourceHint excerpt={meta.excerpt} /> : null}
    </span>
  )
}

function SourceHint({ excerpt }: { excerpt: string }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="relative ml-0.5 inline-block">
      <button
        type="button"
        className="text-[#A1A1AA] underline-offset-2 hover:underline"
        onClick={(e) => {
          e.preventDefault()
          setOpen((v) => !v)
        }}
      >
        来源
      </button>
      {open ? (
        <span className="absolute top-[calc(100%+4px)] left-0 z-20 w-44 rounded border border-[#E4E4E7] bg-white p-2 text-[10px] font-normal leading-[14px] text-[#52525B] shadow-sm">
          {excerpt}
        </span>
      ) : null}
    </span>
  )
}

function ProjectFormFields({
  roleLabel,
  name,
  setName,
  demandSourcePerson,
  setDemandSourcePerson,
  region,
  setRegion,
  projectType,
  setProjectType,
  demandBackground,
  setDemandBackground,
  cooperationScope,
  setCooperationScope,
  upload,
  onUploadChange,
  showUnifiedUpload,
  fieldMeta,
  warnings,
  sourceEmail,
  flowSelected,
  setFlowSelected,
  includeIndicatorCalc,
  setIncludeIndicatorCalc,
}: {
  roleLabel: string
  name: string
  setName: (v: string) => void
  demandSourcePerson: string
  setDemandSourcePerson: (v: string) => void
  region: string
  setRegion: (v: string) => void
  projectType: string
  setProjectType: (v: string) => void
  demandBackground: string
  setDemandBackground: (v: string) => void
  cooperationScope: string
  setCooperationScope: (v: string) => void
  upload: ClassifiedCreationFiles
  onUploadChange: (next: ClassifiedCreationFiles) => void
  showUnifiedUpload: boolean
  fieldMeta?: Partial<Record<FieldKey, FieldMeta>>
  warnings?: string[]
  sourceEmail?: { fileName?: string; subject?: string } | null
  flowSelected: StageId[]
  setFlowSelected: (next: StageId[]) => void
  includeIndicatorCalc: boolean
  setIncludeIndicatorCalc: (next: boolean) => void
}) {
  return (
    <FieldGroup className="gap-4">
      {warnings && warnings.length > 0 ? (
        <ul className="space-y-0.5 rounded border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-2 text-[11px] text-[#71717A]">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}
      {sourceEmail ? (
        <details className="text-[12px] text-[#52525B]">
          <summary className="cursor-pointer select-none">查看来源邮件</summary>
          <div className="mt-1 space-y-0.5 pl-1">
            {sourceEmail.subject ? <p>主题：{sourceEmail.subject}</p> : null}
            {sourceEmail.fileName ? <p>文件：{sourceEmail.fileName}</p> : null}
            <p className="text-[#A1A1AA]">解析模式：演示（非生产 AI）</p>
          </div>
        </details>
      ) : null}

      <Field>
        <FieldLabel className="text-[12px] text-[#3F3F46]">
          项目名称 <span className="text-[#B42318]">*</span>
          <MetaBadge meta={fieldMeta?.name} />
        </FieldLabel>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="项目名称"
          className="h-8 w-full bg-white"
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel className="text-[12px] text-[#3F3F46]">需求来源人</FieldLabel>
          <Input
            value={demandSourcePerson}
            onChange={(e) => setDemandSourcePerson(e.target.value)}
            placeholder="提出需求的人或业务部门"
            aria-label="需求来源人"
            className="h-8 w-full bg-white"
          />
        </Field>
        <Field>
          <FieldLabel className="text-[12px] text-[#3F3F46]">
            需求发起人
            <span className="rounded bg-[#F4F4F5] px-1.5 py-0.5 text-[10px] font-medium text-[#3F3F46]">
              已识别 · 当前用户
            </span>
          </FieldLabel>
          <Input
            value={roleLabel}
            disabled
            readOnly
            aria-label="需求发起人"
            className="h-8 w-full bg-white"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel className="text-[12px] text-[#3F3F46]">
            区域 <span className="text-[#B42318]">*</span>
            <MetaBadge meta={fieldMeta?.region} />
          </FieldLabel>
          <Combobox items={REGIONS} value={region} onValueChange={setRegion}>
            <ComboboxInput placeholder="选择区域" aria-label="区域" />
            <ComboboxContent>
              <ComboboxEmpty>无匹配区域</ComboboxEmpty>
              <ComboboxList>{(item) => item}</ComboboxList>
            </ComboboxContent>
          </Combobox>
        </Field>
        <Field>
          <FieldLabel className="text-[12px] text-[#3F3F46]">
            项目类型 <span className="text-[#B42318]">*</span>
            <MetaBadge meta={fieldMeta?.projectType} />
          </FieldLabel>
          <Combobox items={PROJECT_TYPES} value={projectType} onValueChange={setProjectType}>
            <ComboboxInput placeholder="选择项目类型" aria-label="项目类型" />
            <ComboboxContent>
              <ComboboxEmpty>无匹配类型</ComboboxEmpty>
              <ComboboxList>{(item) => item}</ComboboxList>
            </ComboboxContent>
          </Combobox>
        </Field>
      </div>

      <Field>
        <FieldLabel className="text-[12px] text-[#3F3F46]">
          需求说明 <span className="text-[#B42318]">*</span>
          <MetaBadge meta={fieldMeta?.demandBackground} />
        </FieldLabel>
        <Textarea
          value={demandBackground}
          onChange={(e) => setDemandBackground(e.target.value)}
          rows={3}
          aria-label="需求说明"
          className="min-h-[72px] bg-white text-[13px]"
        />
      </Field>

      <Field>
        <FieldLabel className="text-[12px] text-[#3F3F46]">
          合作范围 <span className="text-[#B42318]">*</span>
          <MetaBadge meta={fieldMeta?.cooperationScope} />
        </FieldLabel>
        <Textarea
          value={cooperationScope}
          onChange={(e) => setCooperationScope(e.target.value)}
          rows={2}
          aria-label="合作范围"
          className="min-h-[56px] bg-white text-[13px]"
        />
      </Field>

      {showUnifiedUpload ? (
        <Field>
          <FieldLabel className="text-[12px] text-[#3F3F46]">相关附件</FieldLabel>
          <CreationFileUpload
            demoOnClick
            value={upload}
            onChange={onUploadChange}
            emptyHint="统一上传需求邮件与支持附件（可选）"
          />
        </Field>
      ) : null}

      <section className="space-y-3 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-3">
        <div>
          <div className="text-[13px] font-medium text-foreground">流程配置</div>
          <p className="mt-1 text-[11px] text-[#71717A]">
            选择本项目需要的节点，均可按需勾选或取消。
          </p>
        </div>
        <FlowConfigFields
          selected={flowSelected}
          onSelectedChange={(next) => {
            setFlowSelected(next)
            if (!showsIncludeIndicatorCalc(next)) setIncludeIndicatorCalc(false)
          }}
          layout="chips"
        />
        {showsIncludeIndicatorCalc(flowSelected) ? (
          <IncludeIndicatorCalcFields
            value={includeIndicatorCalc}
            onChange={setIncludeIndicatorCalc}
          />
        ) : null}
      </section>
    </FieldGroup>
  )
}
