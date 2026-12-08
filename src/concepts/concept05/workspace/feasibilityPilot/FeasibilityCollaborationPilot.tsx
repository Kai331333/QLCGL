import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Project } from '@/data/types'
import { getStageActivities } from '@/data/stageActivity'
import { getStage } from '@/data/stages'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Check, X } from '@/icons/lucide'
import {
  isFeasibilityWorkMode,
  isRegionalCommerceRole,
} from '@/concepts/concept05/roleJourney/permissions'
import {
  addDemandDocument,
  addFeasibilityNote,
  approveFeasibility,
  getConcept05Project,
  isSessionCreatedProject,
  rejectFeasibility,
  removeDemandDocument,
  removeFeasibilityNote,
  updateFeasibilityAssessment,
  useConcept05Project,
  useDemandBucket,
} from '@/concepts/concept05/roleJourney/projectStore'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { StageActivityScroll } from '../layoutA/StageActivityScroll'
import { DemandActivityPanel } from '../demandPilot/DemandActivityPanel'
import {
  filterActivitiesForStage,
  getDemandPilotDocuments,
  getDemandPilotParticipants,
  mergeDemandActivities,
} from '../demandPilot/demandPilotData'
import { useDemandPilotState } from '../demandPilot/demandPilotStore'
import { DemandDocumentList } from '../demandPilot/DemandDocumentList'
import { StageAdvanceNotice } from '../layoutA/StageAdvanceNotice'
import { cn } from '@/lib/utils'

const CONCLUSION_OPTIONS = [
  {
    value: '通过' as const,
    title: '同意并通过',
    desc: '评估通过，进入下一阶段。',
  },
  {
    value: '不通过' as const,
    title: '不通过并退回',
    desc: '评估不通过，退回需求方修改。',
  },
]

const COMMERCE_DEMO_NOTES =
  '已完成法务意见确认，当前准入路径可行，建议按既定合作范围推进。'

const LEFT_W = 300

/**
 * Feasibility stage — same shell as demand (left timeline · right canvas).
 * Right canvas: assessment fields (conclusion / legal archive / notes), C05 styling.
 */
export function FeasibilityCollaborationPilot({ project: projectProp }: { project: Project }) {
  const role = useConcept05Role()
  const navigate = useNavigate()
  const location = useLocation()
  const live = useConcept05Project(projectProp.id)
  const project = live ?? projectProp
  const stage = project.stages.find((s) => s.id === 'feasibility')!
  const meta = getStage('feasibility')
  const bucket = useDemandBucket(project.id)
  const pilot = useDemandPilotState(project.id)
  const workMode = isFeasibilityWorkMode(project)
  const commerceView = isRegionalCommerceRole()
  const [banner, setBanner] = useState<string | null>(null)
  const [advanceOpen, setAdvanceOpen] = useState(false)
  const [advanceName, setAdvanceName] = useState('终端筛选及验证')
  const advanceTimer = useRef<number | null>(null)
  const [conclusionError, setConclusionError] = useState(false)
  const [notesError, setNotesError] = useState<string | null>(null)
  const [noteDraft, setNoteDraft] = useState('')

  useEffect(() => {
    const st = location.state as { fromDemandSubmit?: boolean } | null
    if (!st?.fromDemandSubmit) return
    // Clear handoff flag so refresh doesn't re-trigger enter motion; no extra banner.
    navigate(`${location.pathname}${location.search}`, { replace: true, state: {} })
  }, [])

  useEffect(
    () => () => {
      if (advanceTimer.current != null) window.clearTimeout(advanceTimer.current)
    },
    [],
  )

  const feasibility = bucket.meta?.feasibility
  const conclusion = feasibility?.conclusion ?? ''
  const notes = feasibility?.notes ?? ''
  const noteEntries = useMemo(() => {
    const entries = feasibility?.noteEntries ?? []
    if (entries.length > 0) return entries
    const legacy = notes.trim()
    if (!legacy) return []
    return [{ id: `fn-legacy-${project.id}`, author: role.actorName, text: legacy, at: '' }]
  }, [feasibility?.noteEntries, notes, project.id, role.actorName])
  const legalDocIds = feasibility?.legalDocIds ?? []

  const participants = useMemo(() => getDemandPilotParticipants(project), [project])
  const documents = useMemo(
    () => getDemandPilotDocuments(project.id),
    [project.id, bucket.documents],
  )
  const legalDocs = useMemo(
    () => documents.filter((d) => legalDocIds.includes(d.id)),
    [documents, legalDocIds],
  )
  const commerceConclusionLabel =
    conclusion === '不通过' ? '不通过并退回' : '同意并通过'
  const commerceNotes = notes.trim() || (commerceView ? COMMERCE_DEMO_NOTES : '')
  const baseActivities = useMemo(
    () =>
      isSessionCreatedProject(project.id)
        ? []
        : getStageActivities(project.id, 'feasibility', stage.status),
    [project.id, stage.status],
  )
  const activities = useMemo(
    () =>
      filterActivitiesForStage(
        mergeDemandActivities(project.id, baseActivities, [
          ...bucket.activities,
          ...pilot.activities,
        ]),
        'feasibility',
      ),
    [project.id, baseActivities, bucket.activities, pilot.activities],
  )
  const statusLabel = stage.progressLabel || stage.status
  const badgeText = statusLabel === '已完成' ? '已完成' : '进行中'

  const patchFeasibility = (patch: {
    conclusion?: '通过' | '不通过' | ''
    notes?: string
    legalDocIds?: string[]
  }) => {
    updateFeasibilityAssessment(project.id, patch)
  }

  const onSubmitApproval = () => {
    if (conclusion !== '通过' && conclusion !== '不通过') {
      setConclusionError(true)
      setNotesError(null)
      return
    }
    if (!notes.trim()) {
      setConclusionError(false)
      setNotesError('意见与备注必填')
      return
    }
    setConclusionError(false)
    setNotesError(null)
    if (conclusion === '通过') {
      const result = approveFeasibility(project.id)
      if (!result) return
      setAdvanceName(getStage(result.currentStageId).name)
      setAdvanceOpen(true)
      if (advanceTimer.current != null) window.clearTimeout(advanceTimer.current)
      advanceTimer.current = window.setTimeout(() => {
        navigate(`/concept-05/projects/${project.id}?stage=${getConcept05Project(project.id)?.currentStageId ?? 'terminal'}`)
      }, 2200)
      return
    }
    const result = rejectFeasibility(project.id, notes)
    if (!result) return
    setBanner('已退回需求发起补充。')
    navigate(`/concept-05/projects/${project.id}?stage=demand`)
  }

  return (
    <>
      <div className="relative flex h-full min-h-0 flex-1 overflow-hidden bg-white">
        <aside
          className="flex h-full min-h-0 shrink-0 flex-col overflow-hidden border-r border-[#E8ECF0] pl-5 pr-0"
          style={{ width: LEFT_W, minWidth: LEFT_W }}
        >
          <div className="flex min-h-0 flex-1 flex-col pt-3 pb-3">
            <div className="mb-3 flex shrink-0 items-center gap-2 pr-3">
              <h3 className="text-[11px] font-semibold tracking-wide text-[#A1A1AA]">阶段动态</h3>
            </div>
            <StageActivityScroll>
              <DemandActivityPanel
                activities={activities}
                documents={documents}
                stageInProgress={stage.status !== '已完成'}
                replyContext={{
                  projectId: project.id,
                  projectName: project.name,
                  participants,
                  stageId: 'feasibility',
                }}
              />
            </StageActivityScroll>
          </div>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-6 pt-5 pb-6">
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
            {commerceView ? (
              <span className="text-[12px] leading-5 text-[#8C8C8C]">用户当前权限 可查看</span>
            ) : null}
            {workMode && stage.status === '进行中' ? (
              <Button
                type="button"
                size="sm"
                className="ml-auto h-8 rounded-md bg-[#E20044] px-3.5 text-[13px] font-medium text-white hover:bg-[#C4003B]"
                onClick={onSubmitApproval}
              >
                进入下一步
              </Button>
            ) : null}
          </div>

          {banner ? (
            <p className="mt-3 rounded-md bg-[#F0FDF4] px-2.5 py-1.5 text-[12px] text-[#166534]">
              {banner}
            </p>
          ) : null}

          {commerceView ? (
            <section className="mt-5 max-w-[720px] space-y-5">
              <h3 className="text-[13px] font-medium text-[#8C8C8C]">评估信息</h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="text-[13px] text-[#8C8C8C]">可行性结论</div>
                  <div
                    className={cn(
                      'text-[14px] font-medium',
                      conclusion === '不通过' ? 'text-[#CF1322]' : 'text-[#52C41A]',
                    )}
                  >
                    {commerceConclusionLabel}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-[13px] text-[#8C8C8C]">附加评论</div>
                  <p className="text-[14px] leading-6 text-[#262626]">{commerceNotes || '—'}</p>
                </div>
              </div>
            </section>
          ) : (
            <section className="mt-5 space-y-5">
              <div>
                <div className="mb-3 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[13px] font-medium text-[#262626]">
                    可行性结论
                    <span className="ml-0.5 text-[#B42318]" aria-hidden>
                      *
                    </span>
                  </span>
                  {conclusionError ? (
                    <span className="text-[11px] text-[#B42318]" role="alert">
                      请选择结论
                    </span>
                  ) : null}
                </div>
                <div
                  role="radiogroup"
                  aria-label="可行性结论"
                  className={cn(
                    'grid max-w-[640px] grid-cols-1 gap-3 sm:grid-cols-2',
                    conclusionError && 'rounded-lg ring-1 ring-[#FECACA]',
                  )}
                >
                  {CONCLUSION_OPTIONS.map((item) => {
                    const selected = conclusion === item.value
                    const pass = item.value === '通过'
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={!workMode}
                        onClick={() => {
                          patchFeasibility({ conclusion: item.value })
                          setConclusionError(false)
                          setNotesError(null)
                        }}
                        className={cn(
                          'flex min-h-[108px] flex-col items-start rounded-lg border px-4 py-3.5 text-left transition-colors',
                          !selected && 'border-[#E5E5E5] bg-white',
                          selected && pass && 'border-[#52C41A] bg-[#F6FFED]',
                          selected && !pass && 'border-[#F5222D] bg-[#FFF1F0]',
                          workMode && !selected && 'hover:border-[#BFBFBF]',
                          !workMode && 'cursor-default',
                        )}
                      >
                        <span
                          className={cn(
                            'inline-flex size-7 items-center justify-center rounded-full',
                            !selected && 'border border-[#D9D9D9] bg-white text-[#8C8C8C]',
                            selected && pass && 'bg-white text-[#389E0D]',
                            selected && !pass && 'bg-white text-[#CF1322]',
                          )}
                        >
                          {pass ? <Check size={14} aria-hidden /> : <X size={14} aria-hidden />}
                        </span>
                        <span className="mt-3 text-[14px] font-semibold text-[#262626]">
                          {item.title}
                        </span>
                        <span className="mt-1 text-[12px] leading-5 text-[#8C8C8C]">{item.desc}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <DemandDocumentList
                title="支持文件"
                emptyLabel="暂无支持文件"
                documents={legalDocs}
                canUpload={workMode}
                onUpload={(file) => {
                  const doc = addDemandDocument(project.id, file, {
                    activityKind: 'document_uploaded',
                    action: '上传了文件',
                    stageId: 'feasibility',
                  })
                  if (!doc) return
                  patchFeasibility({ legalDocIds: [...legalDocIds, doc.id] })
                }}
                onDelete={(doc) => {
                  removeDemandDocument(project.id, doc.id)
                }}
              />

              <FeasibilityNotes
                entries={noteEntries}
                draft={noteDraft}
                canEdit={workMode}
                error={notesError}
                onDraftChange={(value) => {
                  setNoteDraft(value)
                  if (value.trim()) setNotesError(null)
                }}
                onAdd={() => {
                  const text = noteDraft.trim()
                  if (!text) return
                  if (!addFeasibilityNote(project.id, text)) return
                  setNoteDraft('')
                  setNotesError(null)
                }}
                onDelete={(noteId) => {
                  removeFeasibilityNote(project.id, noteId)
                  setNotesError(null)
                }}
              />
            </section>
          )}
        </main>
      </div>
      <StageAdvanceNotice open={advanceOpen} nextStageName={advanceName} handedTo={role.actorName} />
    </>
  )
}

function noteInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
  return name.trim().slice(0, 2) || '—'
}

function FeasibilityNotes({
  entries,
  draft,
  canEdit,
  error,
  onDraftChange,
  onAdd,
  onDelete,
}: {
  entries: Array<{ id: string; author: string; text: string; at: string }>
  draft: string
  canEdit: boolean
  error: string | null
  onDraftChange: (value: string) => void
  onAdd: () => void
  onDelete: (noteId: string) => void
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-[13px] font-medium text-[#181818]">意见与备注</h3>
        <span className="text-[#B42318]" aria-hidden>
          *
        </span>
        {error ? (
          <span className="text-[11px] text-[#B42318]" role="alert">
            {error}
          </span>
        ) : null}
      </div>
      <div className="flex items-start gap-3">
        <Textarea
          value={draft}
          disabled={!canEdit}
          rows={2}
          placeholder="写下您的备注..."
          onChange={(event) => onDraftChange(event.target.value)}
          className={cn(
            'min-h-[52px] flex-1 resize-y border-[#C9C9C9] text-[13px] font-normal shadow-none focus-visible:border-[#1B96FF] focus-visible:ring-[#1B96FF]/30',
            error ? 'border-[#FECACA]' : null,
          )}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 shrink-0 border-[#1B96FF] bg-white px-4 text-[13px] font-normal text-[#0176D3] hover:bg-[#F3F9FF]"
          disabled={!canEdit || !draft.trim()}
          onClick={onAdd}
        >
          添加
        </Button>
      </div>
      {entries.length > 0 ? (
        <ul className="flex flex-wrap items-start gap-x-6 gap-y-3">
          {[...entries].reverse().map((entry) => (
            <li key={entry.id} className="flex min-w-[180px] max-w-[280px] gap-2.5">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#E4A201] text-[11px] font-normal text-white">
                {noteInitials(entry.author)}
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-normal text-[#181818]">{entry.author}</div>
                <div className="text-[12px] font-normal text-[#706E6B]">
                  {entry.at ||
                    new Date().toLocaleDateString('zh-CN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-[13px] font-normal leading-5 text-[#0176D3]">
                  {entry.text}
                </p>
                {canEdit ? (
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
