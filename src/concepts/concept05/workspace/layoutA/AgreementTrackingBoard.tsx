import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AgreementStepId } from '@/data/agreementWorkflow'
import { isProjectEnded, recordAgreementOverride } from '@/concepts/concept05/roleJourney/projectStore'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { Button } from '@/components/ui/button'
import { FileText, Mail, Upload, X } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import { SectionLabel } from '../shared'

type Mark = 'Y' | 'N' | ''
type ReturnFieldKey =
  | 'agreementNo'
  | 'arriveDate'
  | 'trackingNo'
  | 'bizSign'
  | 'clientSeal'
  | 'clientSign'
  | 'seamSeal'
  | 'copies'
  | 'returnMail'

const MARK_FIELDS = ['bizSign', 'clientSeal', 'clientSign', 'seamSeal', 'returnMail'] as const

const RETURN_FIELDS: { key: ReturnFieldKey; label: string }[] = [
  { key: 'agreementNo', label: '关联协议编号' },
  { key: 'arriveDate', label: '到拜耳日期' },
  { key: 'trackingNo', label: '快递单号' },
  { key: 'bizSign', label: '商务签字' },
  { key: 'clientSeal', label: '客户盖章' },
  { key: 'clientSign', label: '客户签字' },
  { key: 'seamSeal', label: '骑缝章' },
  { key: 'copies', label: '份数' },
  { key: 'returnMail', label: '返回邮件/文件' },
]

const AGREEMENT_NAME = '2026年度华北EP合作协议'

type AgreementRow = {
  id: string
  groupId: string
  name: string
  seq: 'A' | 'A+1'
  kind: '主协议' | '补充协议'
  year: string
  period: string
  commercial: string
  thirdParty: string
  region: string
  province: string
  owner: string
  projectName: string
  sent: boolean
  inLibrary: boolean
  payFrequency: string
  sentDate: string
  agreementNo: string
  arriveDate: string
  trackingNo: string
  copies: string
  bizSign: Mark
  clientSeal: Mark
  clientSign: Mark
  seamSeal: Mark
  note: string
  libraryName: string
  stampName: string
  manualField: '' | ReturnFieldKey
  manualReasons: string[]
  /** 返回登记 · 已上传的协议文件. */
  uploads?: Array<{ id: string; name: string }>
  returnMail: Mark
  clmsDate: string
  sealDate: string
  replyDate: string
  replyNo: string
  recipient: string
  phone: string
  address: string
}

type RemindLog = { id: string; at: string; to: string; cc: string; subject: string }

const INITIAL: AgreementRow[] = [
  {
    id: 'a-east',
    groupId: 'g-east',
    name: '2026年度商业协议',
    seq: 'A',
    kind: '主协议',
    year: '2026',
    period: '2026 Q1',
    commercial: '华东医药股份',
    thirdParty: '华东民营医院联盟总院',
    region: '东区',
    province: '江苏',
    owner: '陈可',
    projectName: '华东联盟合作项目',
    sent: true,
    inLibrary: true,
    payFrequency: '季度',
    sentDate: '2026-01-08',
    agreementNo: 'AG-2026-014',
    arriveDate: '2026-01-20',
    trackingNo: 'SF1029384756',
    copies: '2',
    bizSign: 'Y',
    clientSeal: 'Y',
    clientSign: 'N',
    seamSeal: 'Y',
    note: '',
    libraryName: '华东医药股份',
    stampName: '华东医药股份有限公司',
    manualField: '',
    returnMail: 'Y',
    manualReasons: [],
    clmsDate: '2026-02-01',
    sealDate: '',
    replyDate: '',
    replyNo: '',
    recipient: '周宁',
    phone: '13800001111',
    address: '南京市建邺区商业街 18 号',
  },
  {
    id: 'a-east-sup',
    groupId: 'g-east',
    name: '2026年度商业协议',
    seq: 'A+1',
    kind: '补充协议',
    year: '2026',
    period: '2026 Q2',
    commercial: '华东医药股份',
    thirdParty: '华东民营医院联盟总院',
    region: '东区',
    province: '江苏',
    owner: '陈可',
    projectName: '华东联盟合作项目',
    sent: true,
    inLibrary: true,
    payFrequency: '季度',
    sentDate: '2026-04-02',
    agreementNo: 'AG-2026-014-S1',
    arriveDate: '',
    trackingNo: '',
    copies: '',
    bizSign: '',
    clientSeal: '',
    clientSign: '',
    seamSeal: '',
    note: '',
    libraryName: '华东医药股份',
    stampName: '',
    manualField: '',
    returnMail: '',
    manualReasons: [],
    clmsDate: '',
    sealDate: '',
    replyDate: '',
    replyNo: '',
    recipient: '周宁',
    phone: '13800001111',
    address: '南京市建邺区商业街 18 号',
  },
  {
    id: 'a-sh',
    groupId: 'g-sh',
    name: '2026年度商业协议',
    seq: 'A',
    kind: '主协议',
    year: '2026',
    period: '2026 Q1',
    commercial: '申城医药',
    thirdParty: '申城综合医院',
    region: '东区',
    province: '上海',
    owner: '林悦',
    projectName: '申城等级医院项目',
    sent: true,
    inLibrary: true,
    payFrequency: '季度',
    sentDate: '2026-01-06',
    agreementNo: 'AG-2026-008',
    arriveDate: '2026-01-18',
    trackingNo: 'YT5566778899',
    copies: '3',
    bizSign: 'Y',
    clientSeal: 'Y',
    clientSign: 'Y',
    seamSeal: 'Y',
    note: '',
    libraryName: '申城医药',
    stampName: '申城医药',
    manualField: '',
    returnMail: 'Y',
    manualReasons: [],
    clmsDate: '2026-01-28',
    sealDate: '2026-01-28',
    replyDate: '2026-02-03',
    replyNo: 'SF2000111222',
    recipient: '赵启明',
    phone: '13900002222',
    address: '上海市静安区南京西路 88 号',
  },
]

const BOARD_KEY = 'c05-agreement-boards-v2'
const savedBoards = new Map<string, AgreementRow[]>()

function rememberBoards() {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(BOARD_KEY, JSON.stringify([...savedBoards.entries()]))
  } catch {
    // Keep the in-memory board if the browser refuses storage.
  }
}

if (typeof localStorage !== 'undefined') {
  try {
    const raw = localStorage.getItem(BOARD_KEY)
    const parsed = raw ? (JSON.parse(raw) as Array<[string, AgreementRow[]]>) : []
    if (Array.isArray(parsed)) {
      for (const [key, rows] of parsed) {
        if (key && Array.isArray(rows)) savedBoards.set(key, rows)
      }
    }
  } catch {
    // Ignore a corrupt board snapshot.
  }
}

function cloneRows(rows: AgreementRow[]): AgreementRow[] {
  return rows.map((row) => ({
    ...row,
    manualReasons: [...row.manualReasons],
    uploads: [...(row.uploads ?? [])],
  }))
}

function loadBoard(projectId?: string): AgreementRow[] {
  const saved = savedBoards.get(projectId ?? 'preview')
  return cloneRows(saved ?? INITIAL)
}

const CONTACTS = [
  { commercial: '华东医药股份', province: '江苏', recipient: '周宁', phone: '13800001111', address: '南京市建邺区商业街 18 号' },
  { commercial: '申城医药', province: '上海', recipient: '赵启明', phone: '13900002222', address: '上海市静安区南京西路 88 号' },
  { commercial: '苏北医药', province: '江苏', recipient: '孙衡', phone: '13700003333', address: '徐州市云龙区和平路 6 号' },
]

type TrackingStepId = AgreementStepId | 'prepare'

const ADMIN_STEP_TABS: Array<{ id: TrackingStepId; label: string; hint: string }> = [
  { id: 'prepare', label: '协议准备', hint: '从协议库选择' },
  { id: 'template', label: '开启签署', hint: '开启签署 / 导入 / 导出' },
  { id: 'return', label: '返回登记', hint: '合格判定' },
  { id: 'loop', label: '未返回提醒', hint: '一键 / 到期提醒' },
  { id: 'stamp', label: '协议盖章', hint: 'Date Summary' },
  { id: 'archive', label: '协议存档', hint: '批量上传最终版' },
]

const COMMERCE_STEP_TABS: Array<{ id: TrackingStepId; label: string; hint: string }> = [
  { id: 'prepare', label: '协议准备', hint: '下载 / 阶段反馈' },
  { id: 'return', label: '返回登记', hint: '合格判定' },
]

const AGREEMENT_LIBRARY: Array<{
  id: string
  name: string
  version: string
  region: string
  updatedAt: string
}> = [
  {
    id: 'lib-1',
    name: '2026年度商业协议（标准版）',
    version: 'v3.2',
    region: '全国',
    updatedAt: '2026-01-08',
  },
  {
    id: 'lib-2',
    name: '2026年度华北EP合作协议',
    version: 'v2.1',
    region: '华北',
    updatedAt: '2026-01-12',
  },
  {
    id: 'lib-3',
    name: '2026华东民营医院合作协议',
    version: 'v1.6',
    region: '华东',
    updatedAt: '2026-01-15',
  },
  {
    id: 'lib-4',
    name: '2026年度华南商业补充协议',
    version: 'v1.3',
    region: '华南',
    updatedAt: '2026-01-18',
  },
  {
    id: 'lib-5',
    name: '2026年度渠道激励框架协议',
    version: 'v2.0',
    region: '全国',
    updatedAt: '2026-01-20',
  },
  {
    id: 'lib-6',
    name: '2026年度经销商保密与合规附录',
    version: 'v1.1',
    region: '全国',
    updatedAt: '2026-01-22',
  },
]

function qualify(row: AgreementRow): '返回合格' | '未合格' {
  const marks = [row.bizSign, row.clientSeal, row.clientSign, row.seamSeal, row.returnMail]
  return marks.every((mark) => mark === 'Y') ? '返回合格' : '未合格'
}

function StatusText({ status }: { status: '返回合格' | '未合格' }) {
  return (
    <span className={cn('text-[12px] font-medium', status === '返回合格' ? 'text-[#166534]' : 'text-[#B91C1C]')}>
      {status}
    </span>
  )
}

function returnedOk(row: AgreementRow) {
  return row.sent && qualify(row) === '返回合格'
}

function rateText(sent: number, ok: number) {
  if (sent === 0) return '—'
  return `${ok} / ${sent}`
}

function frequencyText(rows: AgreementRow[]) {
  const values = [...new Set(rows.map((row) => row.payFrequency).filter(Boolean))]
  return values.length === 1 ? values[0] : '—'
}

/** 已发出且能对上协议编号才计数量；否则无法预计. */
function issuedCountLabel(rows: AgreementRow[]) {
  const sent = rows.filter((row) => row.sent)
  if (sent.length === 0 || sent.some((row) => !row.agreementNo.trim())) return '—'
  return String(sent.length)
}

/** 协议签署节点：概览指标与追踪闭环；协议准备步可嵌入签署表格. */
export function AgreementTrackingBoard({
  stepId,
  projectId,
  prepareContent,
  variant = 'admin',
}: {
  stepId?: AgreementStepId
  projectId?: string
  prepareContent?: ReactNode
  variant?: 'admin' | 'commerce'
}) {
  const role = useConcept05Role()
  const isCommerce = variant === 'commerce'
  const ended = Boolean(projectId && isProjectEnded(projectId))
  const canEdit =
    !ended &&
    (role.id === 'demand_owner' ||
      role.id === 'agreement_owner' ||
      role.id === 'readonly_admin' ||
      (isCommerce && role.id === 'regional_commerce'))
  const [rows, setRows] = useState(() => loadBoard(projectId))
  useEffect(() => {
    savedBoards.set(projectId ?? 'preview', cloneRows(rows))
    rememberBoards()
  }, [projectId, rows])
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [librarySelected, setLibrarySelected] = useState<Record<string, boolean>>({})
  const [preparedAgreements, setPreparedAgreements] = useState<
    Array<{ id: string; name: string; version: string; region: string; updatedAt: string }>
  >([])
  const [notice, setNotice] = useState<string | null>(null)
  const [logs, setLogs] = useState<RemindLog[]>([
    {
      id: 'log-1',
      at: '2026-04-10 09:20',
      to: '周宁',
      cc: '东区',
      subject: '2026年度商业协议 A+1 未返回',
    },
  ])

  // 管理员 / 商务均不再展示「协议追踪闭环」节点；商务固定协议准备表。
  const step: TrackingStepId = !isCommerce ? 'template' : 'prepare'
  const scoped = rows

  const ordered = [...scoped].sort((a, b) => a.groupId.localeCompare(b.groupId) || a.seq.localeCompare(b.seq))
  const sentRows = ordered.filter((row) => row.sent)
  const issuedByName = useMemo(() => {
    const groups = new Map<string, AgreementRow[]>()
    for (const row of ordered) {
      const name = row.name.trim() || '未命名协议'
      const current = groups.get(name) ?? []
      current.push(row)
      groups.set(name, current)
    }
    return [...groups.entries()].map(([name, group]) => ({
      name,
      count: issuedCountLabel(group),
    }))
  }, [ordered])
  const okCount = sentRows.filter(returnedOk).length
  const openRows = sentRows.filter((row) => !returnedOk(row))
  const returnRate =
    sentRows.length === 0 ? '—' : `${Math.round((okCount / sentRows.length) * 100)}%`

  function patch(id: string, partial: Partial<AgreementRow>) {
    if (!canEdit) return
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...partial } : row)))
  }

  function remind(targets: AgreementRow[], ignoreRole = false) {
    if ((!canEdit && !ignoreRole) || targets.length === 0) return
    const now = '刚刚'
    setLogs((current) => [
      ...targets.map((row) => ({
        id: `${row.id}-${current.length}`,
        at: now,
        to: row.recipient,
        cc: row.region,
        subject: `${row.name} ${row.seq} · ${
          [row.bizSign, row.clientSeal, row.clientSign, row.seamSeal].some(Boolean) ? '未合格补正' : '未返回'
        }`,
      })),
      ...current,
    ])
    setNotice(`已提醒 ${targets.length} 份协议，并抄送所属大区。`)
  }

  return (
    <div className="space-y-5">
      {isCommerce ? null : (
        <section>
          <div className="mb-4 flex items-center gap-3">
            <h3 className="flex items-center gap-2.5 text-[16px] font-semibold leading-6 text-black">
              <span className="h-4 w-[3px] rounded-full bg-[#002D54]" aria-hidden />
              协议概览
            </h3>
          </div>
          <AgreementOverviewPanel
            items={issuedByName.length === 0 ? [{ name: '—', count: '—' }] : issuedByName}
            okCount={String(okCount)}
            openCount={String(Math.max(0, sentRows.length - okCount))}
            frequency={frequencyText(ordered)}
            returnRate={returnRate}
          />
        </section>
      )}

      {notice ? (
        <p className="rounded-md border border-[#E3E7EA] bg-[#F8F9FA] px-3 py-2 text-[12px] text-[#595959]">
          {notice}
        </p>
      ) : null}

      {step === 'prepare' ? (
        isCommerce ? (
          prepareContent ?? null
        ) : (
          <section className="space-y-3 rounded-xl border border-[#E3E7EA] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-[#262626]">协议准备</h3>
              <span className="text-[12px] text-[#8C8C8C]">
                已选 {preparedAgreements.length} 份
              </span>
            </div>
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => {
                if (!canEdit) return
                const next: Record<string, boolean> = {}
                preparedAgreements.forEach((item) => {
                  next[item.id] = true
                })
                setLibrarySelected(next)
                setLibraryOpen(true)
              }}
              className={cn(
                'flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#E3E7EA] bg-[#F8F9FA] px-4 py-8 text-center transition-colors',
                canEdit
                  ? 'hover:border-[#18181B]/40 hover:bg-white'
                  : 'cursor-not-allowed opacity-60',
              )}
            >
              <span className="text-[13px] font-medium text-[#262626]">从协议库选择协议</span>
              <span className="mt-1 text-[12px] text-[#8C8C8C]">
                点击进入协议库，勾选后添加到本项目
              </span>
            </button>
            {preparedAgreements.length > 0 ? (
              <ul className="divide-y divide-[#E3E7EA] overflow-hidden rounded-md border border-[#E3E7EA]">
                {preparedAgreements.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-[12px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[#262626]">{item.name}</div>
                      <div className="mt-0.5 text-[#8C8C8C]">
                        {item.version} · {item.region} · 更新于 {item.updatedAt}
                      </div>
                    </div>
                    {canEdit ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 shrink-0 px-2 text-[12px]"
                        onClick={() =>
                          setPreparedAgreements((current) =>
                            current.filter((row) => row.id !== item.id),
                          )
                        }
                      >
                        移除
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        )
      ) : null}
      {step === 'template' ? prepareContent ?? null : null}
      {step === 'return' ? (
        <ReturnSection
          rows={ordered}
          canEdit={canEdit}
          isCommerce={isCommerce}
          onPatch={patch}
          onCorrect={(row) => remind([row], true)}
          onRecord={(line) => {
            if (projectId) recordAgreementOverride(projectId, `改判${line}`)
          }}
        />
      ) : null}
      {step === 'loop' ? (
        <LoopSection
          rows={openRows}
          canEdit={canEdit}
          logs={logs}
          onRemind={() => {
            remind(openRows, true)
            if (!projectId || openRows.length === 0) return
            const names = openRows.map((row) => `${row.name} ${row.seq}`).join('、')
            recordAgreementOverride(projectId, `一键提醒：${names}`)
          }}
        />
      ) : null}
      {step === 'stamp' ? (
        <StampSection
          rows={ordered.filter(returnedOk)}
          canEdit={canEdit}
          onPatch={patch}
          onPrint={() => setNotice('已提取 2026年度商业协议_DateSummary.pdf')}
        />
      ) : null}
      {step === 'archive' ? (
        <ArchiveSection
          rows={ordered.filter(returnedOk)}
          canEdit={canEdit}
          projectId={projectId}
          onNotice={setNotice}
        />
      ) : null}

      {libraryOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="flex max-h-[min(640px,85vh)] w-full max-w-2xl flex-col rounded-lg border border-[#E4E4E7] bg-white shadow-lg">
            <div className="flex items-center justify-between gap-2 border-b border-[#E4E4E7] px-4 py-3">
              <div>
                <h3 className="text-[14px] font-semibold text-[#18181B]">协议库</h3>
                <p className="mt-0.5 text-[12px] text-[#71717A]">勾选协议后添加至本项目协议准备</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setLibraryOpen(false)}>
                关闭
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              <ul className="space-y-2">
                {AGREEMENT_LIBRARY.map((item) => {
                  const checked = Boolean(librarySelected[item.id])
                  return (
                    <li key={item.id}>
                      <label
                        className={cn(
                          'flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 transition-colors',
                          checked
                            ? 'border-[#18181B] bg-[#FAFAFA]'
                            : 'border-[#E4E4E7] hover:bg-[#FAFAFA]',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          className="mt-0.5"
                          onChange={(event) =>
                            setLibrarySelected((current) => ({
                              ...current,
                              [item.id]: event.target.checked,
                            }))
                          }
                        />
                        <span className="min-w-0">
                          <span className="block text-[13px] font-medium text-[#18181B]">
                            {item.name}
                          </span>
                          <span className="mt-0.5 block text-[12px] text-[#71717A]">
                            {item.version} · {item.region} · 更新于 {item.updatedAt}
                          </span>
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E4E4E7] px-4 py-3">
              <span className="text-[12px] text-[#71717A]">
                已勾选 {Object.values(librarySelected).filter(Boolean).length} 份
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setLibraryOpen(false)}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const selected = AGREEMENT_LIBRARY.filter((item) => librarySelected[item.id])
                    setPreparedAgreements(selected)
                    setLibraryOpen(false)
                    setNotice(
                      selected.length > 0
                        ? `已从协议库添加 ${selected.length} 份协议`
                        : '未选择协议',
                    )
                  }}
                >
                  确认添加
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function AgreementOverviewPanel({
  items,
  okCount,
  openCount,
  frequency,
  returnRate,
}: {
  items: Array<{ name: string; count: string }>
  okCount: string
  openCount: string
  frequency: string
  returnRate: string
}) {
  const issuedCount =
    items.length === 0
      ? '—'
      : items.length === 1
        ? items[0].count
        : items.every((item) => item.count !== '—')
          ? String(items.reduce((sum, item) => sum + Number(item.count || 0), 0))
          : '—'

  return (
    <div>
      <div className="pb-3">
        <div className="text-[11px] font-medium tracking-wide text-[#8C8C8C]">协议名称</div>
        <ul className="mt-2 space-y-1.5">
          <li
            className="truncate text-[15px] font-semibold leading-6 text-[#18181B]"
            title="可申达非凡"
          >
            可申达非凡
          </li>
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <OverviewStat label="协议发出数量" value={issuedCount} />
        <OverviewStat label="返回合格数量" value={okCount} />
        <OverviewStat label="未返回协议" value={openCount} />
        <OverviewStat label="支付频率" value={frequency} />
        <OverviewStat label="协议返回率" value={returnRate} />
      </div>
    </div>
  )
}

function OverviewStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col rounded-md border border-[#E3E7EA] bg-white px-2.5 py-2">
      <div className="text-[11px] leading-4 text-[#8C8C8C]">{label}</div>
      <div className="mt-0.5 text-[18px] font-semibold tabular-nums leading-6 text-[#18181B]">
        {value}
      </div>
    </div>
  )
}
function TemplateSection({ rows }: { rows: AgreementRow[] }) {
  return (
    <section className="space-y-2">
      <SectionLabel>协议模板</SectionLabel>
      <div className="border border-border px-3 py-2 text-[12px]">
        <div>2026 年度模板 · 2026年度商业协议</div>
        <div className="mt-1 text-muted-foreground">存档邮件：2026 / 模板接收</div>
      </div>
      <Table>
        <thead>
          <tr>
            <Th>协议名称</Th>
            <Th>序号</Th>
            <Th>关系</Th>
            <Th>年度</Th>
            <Th>分期</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td>{row.name}</Td>
              <Td>{row.seq}</Td>
              <Td>{row.kind}</Td>
              <Td>{row.year}</Td>
              <Td>{row.period}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </section>
  )
}

function DataSection({
  rows,
  canEdit,
  onPatch,
}: {
  rows: AgreementRow[]
  canEdit: boolean
  onPatch: (id: string, partial: Partial<AgreementRow>) => void
}) {
  return (
    <section className="space-y-3">
      <SectionLabel>协议签署数据</SectionLabel>
      <Table>
        <thead>
          <tr>
            <Th>协议</Th>
            <Th>商业名称</Th>
            <Th>三方名称</Th>
            <Th>分期</Th>
            <Th>收件人</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td>
                {row.name} {row.seq}
              </Td>
              <Td>
                <input
                  value={row.commercial}
                  disabled={!canEdit}
                  onChange={(event) => onPatch(row.id, { commercial: event.target.value })}
                  className="h-7 w-full min-w-28 border border-border px-1.5 text-[12px] disabled:bg-[#fafafa]"
                />
              </Td>
              <Td>{row.thirdParty}</Td>
              <Td>{row.period}</Td>
              <Td>{row.recipient}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div>
        <div className="mb-1 text-[11px] text-muted-foreground">商业收件信息库</div>
        <Table>
          <thead>
            <tr>
              <Th>商业</Th>
              <Th>省份</Th>
              <Th>收件人</Th>
              <Th>电话</Th>
              <Th>地址</Th>
            </tr>
          </thead>
          <tbody>
            {CONTACTS.map((item) => (
              <tr key={item.commercial}>
                <Td>{item.commercial}</Td>
                <Td>{item.province}</Td>
                <Td>{item.recipient}</Td>
                <Td>{item.phone}</Td>
                <Td>{item.address}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </section>
  )
}

function SendSection({ rows }: { rows: AgreementRow[] }) {
  return (
    <section className="space-y-2">
      <SectionLabel>协议发送</SectionLabel>
      <Table>
        <thead>
          <tr>
            <Th>协议</Th>
            <Th>发送日期</Th>
            <Th>存放</Th>
            <Th>收件范围</Th>
            <Th>状态</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td>
                {row.name} {row.seq}
              </Td>
              <Td>{row.sentDate || '—'}</Td>
              <Td>
                {row.region} / {row.province}
              </Td>
              <Td>{row.province}商务</Td>
              <Td>{row.sent ? (row.inLibrary ? '已发送并入库' : '已发送，未入库') : '未发送'}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </section>
  )
}

function MarkChoice({
  row,
  field,
  canEdit,
  onChange,
  compact = false,
}: {
  row: AgreementRow
  field: (typeof MARK_FIELDS)[number]
  canEdit: boolean
  onChange: (field: (typeof MARK_FIELDS)[number], value: Mark) => void
  compact?: boolean
}) {
  const label = RETURN_FIELDS.find((item) => item.key === field)?.label ?? field
  const current = row[field]
  return (
    <ReturnCell label={label} plain={!canEdit}>
      {canEdit ? (
        <select
          value={current === 'Y' || current === 'N' ? current : ''}
          aria-label={label}
          onChange={(event) => {
            const next = event.target.value as Mark
            if (next !== 'Y' && next !== 'N') return
            onChange(field, next)
          }}
          className={cn(
            'mt-1 h-7 rounded-md border border-[#E4E4E7] bg-white px-1.5 text-[12px] outline-none',
            compact ? 'w-20' : 'w-full',
          )}
        >
          {current !== 'Y' && current !== 'N' ? <option value="">请选择</option> : null}
          <option value="Y">Y</option>
          <option value="N">N</option>
        </select>
      ) : (
        current || '—'
      )}
    </ReturnCell>
  )
}

function ReturnSection({
  rows,
  canEdit,
  isCommerce = false,
  onPatch,
  onCorrect,
  onRecord,
}: {
  rows: AgreementRow[]
  isCommerce?: boolean
  canEdit: boolean
  onPatch: (id: string, partial: Partial<AgreementRow>) => void
  onCorrect: (row: AgreementRow) => void
  onRecord: (line: string) => void
}) {
  const [epoch, setEpoch] = useState(0)
  const [search, setSearch] = useState('')
  const [reason, setReason] = useState('')
  const [draft, setDraft] = useState<{
    rowId: string
    field: ReturnFieldKey
    label: string
    from: string
    to: string
    previousReasons: string[]
    partial: Partial<AgreementRow>
  } | null>(null)

  const filtered = useMemo(() => {
    const text = search.trim().toLowerCase()
    if (!text) return rows
    return rows.filter((row) =>
      `${row.name}${row.seq}${row.agreementNo}${row.commercial}${row.projectName}${row.owner}`
        .toLowerCase()
        .includes(text),
    )
  }, [rows, search])

  const askReason = (
    row: AgreementRow,
    field: ReturnFieldKey,
    label: string,
    from: string,
    to: string,
    partial: Partial<AgreementRow>,
  ) => {
    if (from === to) return
    setReason('')
    setDraft({ rowId: row.id, field, label, from, to, previousReasons: row.manualReasons, partial })
  }

  const cancelDraft = () => {
    setDraft(null)
    setReason('')
    setEpoch((current) => current + 1)
  }

  const confirmDraft = () => {
    if (!draft || !reason.trim()) return
    const note = `${draft.label}：${reason.trim()}`
    onPatch(draft.rowId, {
      ...draft.partial,
      manualReasons: [...draft.previousReasons, note],
    })
    onRecord(note)
    setDraft(null)
    setReason('')
    setEpoch((current) => current + 1)
  }

  return (
    <section className="space-y-2">
      <SectionLabel>返回登记</SectionLabel>
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="搜索协议名称 / 编号 / 商业 / 项目"
        aria-label="搜索协议"
        className="h-8 w-full max-w-md rounded-md border border-[#E4E4E7] px-2 text-[12px] outline-none"
      />
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <p className="rounded-md border border-dashed border-[#E4E4E7] px-3 py-6 text-center text-[12px] text-[#A1A1AA]">
            未找到匹配协议
          </p>
        ) : null}
        {filtered.map((row) => {
          const status = qualify(row)
          const active = row.manualField
          const editing = (key: ReturnFieldKey) => canEdit && active === key
          const noteShown = row.note || (row.stampName && row.stampName !== row.libraryName ? `盖章名称与协议库不一致：${row.stampName}` : '')
          return (
            <article key={row.id} className="border border-border px-3 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[13px] font-medium text-[#18181B]">
                  {row.name} {row.seq}
                  <span className="ml-2 text-[11px] font-normal text-[#71717A]">{row.commercial}</span>
                </div>
                {isCommerce ? null : <StatusText status={status} />}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
                <ReturnCell label="关联协议编号" plain={!editing('agreementNo')}>
                  {editing('agreementNo') ? (
                    <CommitInput epoch={epoch} value={row.agreementNo} onCommit={(value) => askReason(row, 'agreementNo', '关联协议编号', row.agreementNo, value, { agreementNo: value })} />
                  ) : (
                    row.agreementNo || '—'
                  )}
                </ReturnCell>
                <ReturnCell label="到拜耳日期" plain={!editing('arriveDate')}>
                  {editing('arriveDate') ? (
                    <CommitInput epoch={epoch} value={row.arriveDate} onCommit={(value) => askReason(row, 'arriveDate', '到拜耳日期', row.arriveDate, value, { arriveDate: value })} />
                  ) : (
                    row.arriveDate || '—'
                  )}
                </ReturnCell>
                <ReturnCell label="快递单号" plain={!editing('trackingNo')}>
                  {editing('trackingNo') ? (
                    <CommitInput epoch={epoch} value={row.trackingNo} onCommit={(value) => askReason(row, 'trackingNo', '快递单号', row.trackingNo, value, { trackingNo: value })} />
                  ) : (
                    row.trackingNo || '—'
                  )}
                </ReturnCell>
                <ReturnCell label="份数" plain={!editing('copies')}>
                  {editing('copies') ? (
                    <CommitInput epoch={epoch} value={row.copies} onCommit={(value) => askReason(row, 'copies', '份数', row.copies, value, { copies: value })} />
                  ) : (
                    row.copies || '—'
                  )}
                </ReturnCell>
                {isCommerce ? null : (['bizSign', 'clientSeal', 'clientSign', 'seamSeal'] as const).map((key) => (
                  <MarkChoice
                    key={key}
                    row={row}
                    field={key}
                    canEdit={canEdit}
                    onChange={(field, value) => {
                      const label = RETURN_FIELDS.find((item) => item.key === field)?.label ?? field
                      const from = row[field] || '—'
                      askReason(row, field, label, from, value, { [field]: value })
                    }}
                  />
                ))}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
                {isCommerce ? null : (
                  <MarkChoice
                    row={row}
                    field="returnMail"
                    canEdit={canEdit}
                    compact
                    onChange={(field, value) => {
                      const label = RETURN_FIELDS.find((item) => item.key === field)?.label ?? field
                      const from = row[field] || '—'
                      askReason(row, field, label, from, value, { [field]: value })
                    }}
                  />
                )}
                <div className={isCommerce ? 'col-span-2 md:col-span-4' : 'col-span-2 md:col-span-3'}>
                  <ReturnCell label="备注" plain>
                    {noteShown || '—'}
                  </ReturnCell>
                </div>
              </div>
              {!isCommerce && row.manualReasons.length > 0 ? (
                <div className="mt-2 text-[12px] leading-5 text-[#3F3F46]">
                  <div>改判原因：</div>
                  {row.manualReasons.map((item, index) => (
                    <div key={`${item}-${index}`}>{item}</div>
                  ))}
                </div>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF1F4] pt-3">
                <AgreementUploadBar
                  files={row.uploads ?? []}
                  canEdit={canEdit}
                  onAdd={(names) =>
                    onPatch(row.id, {
                      uploads: [
                        ...(row.uploads ?? []),
                        ...names.map((name, index) => ({
                          id: `${row.id}-${Date.now()}-${index}`,
                          name,
                        })),
                      ],
                    })
                  }
                  onRemove={(fileId) =>
                    onPatch(row.id, {
                      uploads: (row.uploads ?? []).filter((file) => file.id !== fileId),
                    })
                  }
                />
                {!isCommerce && status === '未合格' ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!canEdit}
                    className="h-8 shrink-0 gap-1.5 border-[#E20044] bg-white px-3 text-[12px] font-medium text-[#E20044] hover:bg-[#FFF0F4] disabled:border-[#E4E4E7] disabled:text-[#A1A1AA]"
                    onClick={() => onCorrect(row)}
                  >
                    <Mail size={14} aria-hidden />
                    发送补正邮件
                  </Button>
                ) : null}
              </div>
            </article>
          )
        })}
      </div>
      {draft ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
            <h3 className="text-[14px] font-semibold text-[#18181B]">填写改判原因</h3>
            <p className="mt-1 text-[12px] text-[#71717A]">
              {draft.label}：{draft.from || '—'} → {draft.to || '—'}
            </p>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              className="mt-2 w-full rounded-md border border-border bg-white px-3 py-2 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]"
              placeholder="说明改判原因…"
            />
            <div className="mt-3 flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={cancelDraft}>
                取消
              </Button>
              <Button type="button" size="sm" disabled={!reason.trim()} onClick={confirmDraft}>
                确认
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

function AgreementUploadBar({
  files,
  canEdit,
  onAdd,
  onRemove,
}: {
  files: Array<{ id: string; name: string }>
  canEdit: boolean
  onAdd: (names: string[]) => void
  onRemove: (fileId: string) => void
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <label
        className={cn(
          'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[12px] font-medium transition-colors',
          canEdit
            ? 'cursor-pointer border-[#002D54]/30 bg-white text-[#002D54] hover:bg-[#F0F7FF]'
            : 'cursor-not-allowed border-[#E4E4E7] bg-[#FAFAFA] text-[#A1A1AA]',
        )}
      >
        <Upload size={14} aria-hidden />
        上传协议
        <input
          type="file"
          multiple
          disabled={!canEdit}
          className="hidden"
          onChange={(event) => {
            const names = Array.from(event.target.files ?? []).map((file) => file.name)
            if (names.length > 0) onAdd(names)
            event.target.value = ''
          }}
        />
      </label>
      {files.length === 0 ? (
        <span className="text-[12px] text-[#A1A1AA]">暂未上传协议文件</span>
      ) : (
        files.map((file) => (
          <span
            key={file.id}
            className="inline-flex max-w-[260px] items-center gap-1.5 rounded-md bg-[#F4F7F9] px-2 py-1 text-[12px] text-[#262626]"
          >
            <FileText size={13} className="shrink-0 text-[#6B7785]" aria-hidden />
            <span className="truncate">{file.name}</span>
            {canEdit ? (
              <button
                type="button"
                aria-label={`移除 ${file.name}`}
                className="shrink-0 text-[#8C8C8C] hover:text-[#B91C1C]"
                onClick={() => onRemove(file.id)}
              >
                <X size={12} aria-hidden />
              </button>
            ) : null}
          </span>
        ))
      )}
    </div>
  )
}
function ReturnCell({ label, plain, children }: { label: string; plain?: boolean; children: ReactNode }) {
  return (
    <div className="text-[12px]">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={cn('mt-1 text-[#18181B]', plain && 'flex h-7 items-center')}>{children}</div>
    </div>
  )
}

function CommitInput({ value, epoch, onCommit }: { value: string; epoch: number; onCommit: (next: string) => void }) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value, epoch])
  return (
    <input
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        if (text !== value) onCommit(text)
      }}
      className="h-7 w-full border border-border bg-white px-2 text-[12px]"
    />
  )
}

function LoopSection({
  rows,
  canEdit,
  logs,
  onRemind,
}: {
  rows: AgreementRow[]
  canEdit: boolean
  logs: RemindLog[]
  onRemind: () => void
}) {
  return (
    <section className="space-y-2">
      <SectionLabel>未返回提醒</SectionLabel>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] text-muted-foreground">{rows.length} 份待提醒</span>
        <Button type="button" size="sm" disabled={!canEdit} className="bg-[#18181B] text-white hover:bg-[#18181B]" onClick={onRemind}>
          一键提醒
        </Button>
      </div>
      <Table>
        <thead>
          <tr>
            <Th>协议</Th>
            <Th>发送日期</Th>
            <Th>商务</Th>
            <Th>支付频率</Th>
            <Th>状态</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td>
                {row.name} {row.seq}
              </Td>
              <Td>{row.sentDate}</Td>
              <Td>{row.owner}</Td>
              <Td>{row.payFrequency || '—'}</Td>
              <Td>
                <StatusText status={qualify(row)} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div>
        <div className="mb-1 text-[11px] text-muted-foreground">提醒记录</div>
        <ul className="space-y-1">
          {logs.map((log) => (
            <li key={log.id} className="flex flex-wrap justify-between gap-2 border-b border-border/70 py-1.5 text-[12px]">
              <span>{log.subject}</span>
              <span className="text-muted-foreground">
                {log.at} · {log.to} · 抄送{log.cc}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function StampSection({
  rows,
  canEdit,
  onPatch,
  onPrint,
}: {
  rows: AgreementRow[]
  canEdit: boolean
  onPatch: (id: string, partial: Partial<AgreementRow>) => void
  onPrint: () => void
}) {
  return (
    <section className="space-y-2">
      <SectionLabel>协议盖章</SectionLabel>
      <Button type="button" size="sm" variant="outline" disabled={!canEdit} onClick={onPrint}>
        提取 Date Summary PDF
      </Button>
      {rows.length === 0 ? <p className="text-[12px] text-muted-foreground">当前范围内没有返回合格的协议。</p> : null}
      {rows.map((row) => (
        <article key={row.id} className="border border-border px-3 py-3">
          <div className="text-[13px] font-medium">
            {row.name} {row.seq}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-3">
            <Field label="CLMS Date" value={row.clmsDate} disabled={!canEdit} onChange={(value) => onPatch(row.id, { clmsDate: value })} />
            <Field label="公章日期" value={row.sealDate} disabled={!canEdit} onChange={(value) => onPatch(row.id, { sealDate: value })} />
            <Field label="回函日期" value={row.replyDate} disabled={!canEdit} onChange={(value) => onPatch(row.id, { replyDate: value })} />
            <Field label="回函单号" value={row.replyNo} disabled={!canEdit} onChange={(value) => onPatch(row.id, { replyNo: value })} />
            <Field label="收件人" value={row.recipient} disabled={!canEdit} onChange={(value) => onPatch(row.id, { recipient: value })} />
            <Field label="电话" value={row.phone} disabled={!canEdit} onChange={(value) => onPatch(row.id, { phone: value })} />
          </div>
          <div className="mt-2">
            <Field label="地址" value={row.address} disabled={!canEdit} onChange={(value) => onPatch(row.id, { address: value })} />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            {row.sealDate && row.clmsDate && row.sealDate !== row.clmsDate
              ? '公章日期与 CLMS Date 不一致，需人工校验。'
              : 'Date Summary 与协议库、返回登记已绑定。'}
          </p>
        </article>
      ))}
    </section>
  )
}

type ArchiveFile = {
  id: string
  name: string
  sizeLabel: string
  uploadedAt: string
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function ArchiveSection({
  rows,
  canEdit,
  projectId,
  onNotice,
}: {
  rows: AgreementRow[]
  canEdit: boolean
  projectId?: string
  onNotice: (message: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<ArchiveFile[]>([])

  const addFiles = (list: FileList | File[]) => {
    if (!canEdit) return
    const next = Array.from(list).map((file, index) => ({
      id: `archive-${Date.now()}-${index}-${file.name}`,
      name: file.name,
      sizeLabel: formatFileSize(file.size),
      uploadedAt: new Date().toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    }))
    if (next.length === 0) return
    setFiles((current) => [...next, ...current])
    onNotice(`已存档 ${next.length} 份最终版协议`)
    if (projectId) {
      recordAgreementOverride(projectId, `批量上传最终版协议存档：${next.map((f) => f.name).join('、')}`)
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-[#E3E7EA] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[14px] font-semibold text-[#18181B]">协议存档</h3>
          <p className="mt-0.5 text-[12px] text-[#8C8C8C]">
            批量上传最终版协议；当前可存档 {rows.length} 份返回合格协议
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          disabled={!canEdit}
          className="h-8 gap-1.5 bg-[#E20044] px-3 text-[12px] text-white hover:bg-[#C4003A] disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA]"
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={14} aria-hidden />
          批量上传
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.zip,.png,.jpg,.jpeg"
          className="hidden"
          onChange={(event) => {
            if (event.target.files?.length) addFiles(event.target.files)
            event.target.value = ''
          }}
        />
      </div>

      {files.length === 0 ? (
        <p className="rounded-md border border-dashed border-[#E3E7EA] px-3 py-6 text-center text-[12px] text-[#8C8C8C]">
          暂无存档文件
        </p>
      ) : (
        <div className="overflow-hidden rounded-md border border-[#E3E7EA]">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[#F8F9FA] text-[#8C8C8C]">
              <tr>
                <th className="px-3 py-2 font-medium">文件名称</th>
                <th className="w-[88px] px-2 py-2 font-medium">大小</th>
                <th className="w-[120px] px-2 py-2 font-medium">上传时间</th>
                <th className="w-[64px] px-2 py-2 text-end font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {files.map((file) => (
                <tr key={file.id} className="border-t border-[#E3E7EA]">
                  <td className="px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText size={14} className="shrink-0 text-[#8C8C8C]" aria-hidden />
                      <span className="truncate font-medium text-[#18181B]">{file.name}</span>
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-[#595959]">{file.sizeLabel}</td>
                  <td className="px-2 py-2.5 text-[#595959]">{file.uploadedAt}</td>
                  <td className="px-2 py-2.5 text-end">
                    <button
                      type="button"
                      disabled={!canEdit}
                      className="inline-flex size-7 items-center justify-center rounded-md text-[#8C8C8C] hover:bg-[#F4F4F5] hover:text-[#18181B] disabled:opacity-40"
                      aria-label={`移除 ${file.name}`}
                      onClick={() => setFiles((current) => current.filter((item) => item.id !== file.id))}
                    >
                      <X size={14} aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function Field({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string
  value: string
  disabled: boolean
  onChange: (value: string) => void
}) {
  return (
    <label className="block text-[12px]">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <input
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-7 w-full border border-border px-2 text-[12px] disabled:bg-[#fafafa]"
      />
    </label>
  )
}

function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto border border-border">
      <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">{children}</table>
    </div>
  )
}

function Th({ children }: { children?: ReactNode }) {
  return <th className="border-b border-border bg-[#fafafa] px-2 py-1.5 font-medium text-[#71717A]">{children}</th>
}

function Td({ children }: { children?: ReactNode }) {
  return <td className="border-b border-border/70 px-2 py-1.5 text-[#3F3F46]">{children}</td>
}