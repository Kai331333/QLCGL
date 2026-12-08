import { useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  addAgreementFeedbackComment,
  setAgreementStage,
  useDemandBucket,
  type AgreementStageValue,
} from '@/concepts/concept05/roleJourney/projectStore'
import {
  canEditAgreementStage,
  isRegionalCommerceRole,
} from '@/concepts/concept05/roleJourney/permissions'
import { AgreementTrackingBoard } from './AgreementTrackingBoard'

/** 商务协议准备：仅空值与未签署. */
const COMMERCE_PREPARE_STAGES: AgreementStageValue[] = ['未签署']

type AdminDisplayStage =
  | '已开启签署'
  | '商务已下载'
  | '签署无误'
  | '无法签署'
  | '签署有误，正在退回'

type AgreementSignRow = {
  id: string
  terminal: string
  dealer: string
  agreementName: string
  province: string
  stage: AgreementStageValue
  /** 管理员「协议准备」表格展示的协议阶段文案. */
  adminStage: AdminDisplayStage
  /** 无法签署 / 签署有误时的反馈原因. */
  feedbackInfo?: string
  commerce: string
}

const AGREEMENT_SIGN_ROWS: AgreementSignRow[] = [
  {
    id: 'ag-1',
    terminal: '申城徐汇综合门诊',
    dealer: '华东医药股份',
    agreementName: '2026华东民营医院合作协议-A01',
    province: '浙江',
    stage: '已盖章',
    adminStage: '已开启签署',
    commerce: '王悦',
  },
  {
    id: 'ag-2',
    terminal: '杭城西湖专科医院',
    dealer: '华东医药股份',
    agreementName: '2026华东民营医院合作协议-A01补充',
    province: '浙江',
    stage: '已寄出',
    adminStage: '已开启签署',
    commerce: '王悦',
  },
  {
    id: 'ag-3',
    terminal: '甬江海曙门诊部',
    dealer: '广州医药集团',
    agreementName: '2026华东民营医院合作协议-A03',
    province: '广东',
    stage: '已返回',
    adminStage: '无法签署',
    feedbackInfo: '客户盖章主体与系统备案名称不一致，暂无法签署。',
    commerce: '陈浩',
  },
  {
    id: 'ag-4',
    terminal: '苏城工业园区诊所',
    dealer: '深圳一致药业',
    agreementName: '2026华东民营医院合作协议-A04',
    province: '广东',
    stage: '已存档',
    adminStage: '签署有误，正在退回',
    feedbackInfo: '协议条款第 3 条返利比例填写错误，已退回商务修正。',
    commerce: '杨文',
  },
  {
    id: 'ag-5',
    terminal: '宁城鼓楼社区医院',
    dealer: '国药控股华北',
    agreementName: '2026华东民营医院合作协议-A05',
    province: '北京',
    stage: '已寄出',
    adminStage: '已开启签署',
    commerce: '王悦',
  },
  {
    id: 'ag-6',
    terminal: '温州鹿城合作门诊',
    dealer: '天津医药集团',
    agreementName: '2026华东民营医院合作协议-A06',
    province: '天津',
    stage: '已盖章',
    adminStage: '签署无误',
    commerce: '张倩',
  },
  {
    id: 'ag-7',
    terminal: '金华婺城连锁终端',
    dealer: '重庆医药股份',
    agreementName: '2026华东民营医院合作协议-A07',
    province: '重庆',
    stage: '已盖章',
    adminStage: '商务已下载',
    commerce: '陈浩',
  },
  {
    id: 'ag-8',
    terminal: '嘉兴南湖民营医院',
    dealer: '四川科伦商贸',
    agreementName: '2026华东民营医院合作协议-A08',
    province: '四川',
    stage: '已存档',
    adminStage: '签署无误',
    commerce: '杨文',
  },
  {
    id: 'ag-9',
    terminal: '穗城天河医疗中心',
    dealer: '华东医药股份',
    agreementName: '2026华东民营医院合作协议-A09',
    province: '浙江',
    stage: '已寄出',
    adminStage: '已开启签署',
    commerce: '王悦',
  },
  {
    id: 'ag-10',
    terminal: '榕城台江合作门诊',
    dealer: '广州医药集团',
    agreementName: '2026华东民营医院合作协议-A10',
    province: '福建',
    stage: '已返回',
    adminStage: '商务已下载',
    commerce: '张倩',
  },
]

/**
 * 协议签署：
 * - 管理员：协议追踪闭环（准备 / 开启签署 / 返回 / 提醒 / 盖章）
 * - 商务：协议准备 + 返回登记
 */
export function AgreementSignPanel({ projectId }: { projectId: string }) {
  const isWangYue = isRegionalCommerceRole()

  if (isWangYue) {
    return (
      <AgreementTrackingBoard
        projectId={projectId}
        variant="commerce"
        prepareContent={<CommercePrepareTable projectId={projectId} />}
      />
    )
  }

  return (
    <AgreementTrackingBoard
      projectId={projectId}
      prepareContent={<AgreementFigureTwoTable projectId={projectId} />}
    />
  )
}

/**
 * 商务王悦表：协议名称 / 经销商与管理员台账中「王悦」行一致。
 * 列顺序：协议名称、经销商、省份、商务、协议阶段、未签署原因、快递单号。
 */
const WANG_YUE_COMMERCE_ROWS = [
  {
    id: 'lg-1',
    agreementName: '可申达非凡',
    dealer: '华东医药股份有限公司',
    province: '浙江',
    commerce: '王悦',
    trackingNo: '',
  },
  {
    id: 'lg-2',
    agreementName: '可申达非凡',
    dealer: '国药控股湖南有限公司',
    province: '湖南',
    commerce: '王悦',
    trackingNo: 'SF0223383403206',
  },
  {
    id: 'lg-4',
    agreementName: '可申达非凡',
    dealer: '国药控股山东有限公司',
    province: '山东',
    commerce: '王悦',
    trackingNo: '',
  },
  {
    id: 'lg-5',
    agreementName: '可申达非凡',
    dealer: '国药集团药业股份有限公司新特药分公司',
    province: '北京',
    commerce: '王悦',
    trackingNo: '',
  },
  {
    id: 'lg-8',
    agreementName: '可申达非凡',
    dealer: '嘉事堂药业股份有限公司',
    province: '北京',
    commerce: '王悦',
    trackingNo: '',
  },
] as const

type CommerceTableRow = (typeof WANG_YUE_COMMERCE_ROWS)[number]

/** 商务「协议签署」表. */
function CommercePrepareTable({ projectId }: { projectId: string }) {
  const bucket = useDemandBucket(projectId)
  const wangYueLocked = Boolean(bucket.meta?.wangYueAgreementLocked)
  const canEditStage = canEditAgreementStage() && !bucket.meta?.ended && !wangYueLocked
  const stages = bucket.meta?.agreementStages ?? {}
  const commentsByRow = bucket.meta?.agreementFeedbackComments ?? {}

  const [query, setQuery] = useState('')
  const [unsignedPrompt, setUnsignedPrompt] = useState<{
    row: CommerceTableRow
    note: string
  } | null>(null)

  const rows = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!text) return [...WANG_YUE_COMMERCE_ROWS]
    return WANG_YUE_COMMERCE_ROWS.filter((row) =>
      `${row.agreementName}${row.dealer}${row.province}${row.commerce}${row.trackingNo}`
        .toLowerCase()
        .includes(text),
    )
  }, [query])

  const selectValueFor = (row: CommerceTableRow): string => {
    const selected = stages[row.id] ?? ''
    return selected === '未签署' ? '未签署' : ''
  }

  const unsignedReasonFor = (rowId: string) => {
    if ((stages[rowId] ?? '') !== '未签署') return '—'
    const comments = commentsByRow[rowId] ?? []
    const latest = comments[comments.length - 1]
    return latest?.text?.trim() || '—'
  }

  const applyStage = (row: CommerceTableRow, next: AgreementStageValue) => {
    setAgreementStage(projectId, row.id, next, {
      terminal: row.dealer,
      agreementName: row.agreementName,
    })
  }

  return (
    <section className="space-y-3">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2.5 text-[16px] font-semibold leading-6 text-black">
          <span className="h-4 w-[3px] rounded-full bg-[#002D54]" aria-hidden />
          协议签署 ({rows.length})
        </h3>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索经销商 / 协议 / 省份 / 单号"
          aria-label="搜索协议"
          className="h-8 w-[260px] rounded-md border border-[#E4E4E7] px-2 text-[12px] outline-none"
        />
      </div>

      <div className="overflow-x-auto rounded-md border border-[#E4E4E7]">
        <table className="w-full min-w-[900px] text-left text-[12px]">
          <thead className="bg-[#FAFAFA] text-[#71717A]">
            <tr>
              {['协议名称', '经销商', '省份', '商务', '协议阶段', '未签署原因', '快递单号'].map((label) => (
                <th key={label} className="px-2.5 py-2 font-medium">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const selectValue = selectValueFor(row)
              const unsigned = selectValue === '未签署'
              return (
                <tr
                  key={row.id}
                  className={cn('border-t border-[#E4E4E7]', unsigned && 'bg-[#FEF2F2]')}
                >
                  <td className="px-2.5 py-2 text-[#18181B]">{row.agreementName}</td>
                  <td className="px-2.5 py-2 text-[#18181B]">{row.dealer}</td>
                  <td className="px-2.5 py-2">{row.province}</td>
                  <td className="px-2.5 py-2">{row.commerce}</td>
                  <td className="px-2.5 py-2">
                    {canEditStage ? (
                      <select
                        value={selectValue}
                        aria-label={`${row.dealer}协议阶段`}
                        onChange={(event) => {
                          const next = event.target.value as AgreementStageValue | ''
                          if (!next) return
                          if (next === '未签署') {
                            setUnsignedPrompt({ row, note: '' })
                          }
                        }}
                        className="h-8 w-full min-w-[96px] rounded-md border border-[#E4E4E7] bg-white px-2 text-[12px] outline-none"
                      >
                        <option value="" />
                        {COMMERCE_PREPARE_STAGES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-[#18181B]">{selectValue || '—'}</span>
                    )}
                  </td>
                  <td className="max-w-[260px] px-2.5 py-2 text-[#52525B]">
                    {unsignedReasonFor(row.id)}
                  </td>
                  <td className="px-2.5 py-2 text-[#18181B]">{row.trackingNo || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {unsignedPrompt ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-lg">
            <h3 className="text-[14px] font-semibold text-[#18181B]">未签署须填写原因</h3>
            <p className="mt-1 text-[12px] text-[#71717A]">
              {unsignedPrompt.row.dealer} · {unsignedPrompt.row.agreementName}
            </p>
            <textarea
              value={unsignedPrompt.note}
              onChange={(event) =>
                setUnsignedPrompt((current) =>
                  current ? { ...current, note: event.target.value } : current,
                )
              }
              rows={3}
              className="mt-3 w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-[13px] outline-none"
              placeholder="说明未签署原因…"
            />
            <div className="mt-3 flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setUnsignedPrompt(null)}>
                取消
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!unsignedPrompt.note.trim()}
                onClick={() => {
                  if (!unsignedPrompt.note.trim()) return
                  applyStage(unsignedPrompt.row, '未签署')
                  addAgreementFeedbackComment(
                    projectId,
                    unsignedPrompt.row.id,
                    unsignedPrompt.note.trim(),
                  )
                  setUnsignedPrompt(null)
                }}
              >
                确认
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

/** 管理员「协议签署」大表：字段对应线下协议台账. */
const LEDGER_COLUMNS = [
  { key: 'agreementName', label: '协议名称', fill: false },
  { key: 'dealer', label: '经销商名称', fill: false },
  { key: 'commerce', label: '商务', fill: false },
  { key: 'thirdParty', label: '丙方', fill: true },
  { key: 'arriveDate', label: '到拜耳', fill: true },
  { key: 'bizSign', label: '商务签字', fill: true },
  { key: 'clientSeal', label: '客户盖章(签字)', fill: true },
  { key: 'seamSeal', label: '骑缝章', fill: true },
  { key: 'copies', label: '份数', fill: true },
  { key: 'note', label: '备注', fill: true },
  { key: 'received', label: '协议是否收到', fill: false },
  { key: 'crossClms', label: '交叉CLMS', fill: true },
  { key: 'signStamp', label: '签名章', fill: false },
  { key: 'sealDate', label: '公章', fill: true },
  { key: 'trackingNo', label: '快递单号', fill: true },
  { key: 'replyDate', label: '回寄日期', fill: true },
] as const

type LedgerKey = (typeof LEDGER_COLUMNS)[number]['key']
type LedgerRow = { id: string; unsigned?: boolean } & Record<LedgerKey, string>

const LEDGER_AGREEMENT_NAME = '可申达非凡'

/** 商务反馈未签署时，这些列清空且不可编辑。 */
const UNSIGNED_LOCKED_KEYS = [
  'thirdParty',
  'arriveDate',
  'bizSign',
  'clientSeal',
  'seamSeal',
  'copies',
  'note',
  'crossClms',
  'signStamp',
  'sealDate',
  'trackingNo',
  'replyDate',
] as const satisfies readonly LedgerKey[]

type UnsignedLockedKey = (typeof UNSIGNED_LOCKED_KEYS)[number]

function isUnsignedLockedKey(key: LedgerKey): key is UnsignedLockedKey {
  return (UNSIGNED_LOCKED_KEYS as readonly string[]).includes(key)
}

const READONLY_KEYS = ['agreementName', 'dealer', 'commerce', 'received'] as const satisfies readonly LedgerKey[]

function isReadonlyKey(key: LedgerKey) {
  return (READONLY_KEYS as readonly string[]).includes(key)
}

const YN_KEYS = ['bizSign', 'clientSeal', 'seamSeal', 'copies'] as const satisfies readonly LedgerKey[]

function isYnKey(key: LedgerKey) {
  return (YN_KEYS as readonly string[]).includes(key)
}

/** 置顶四条以外的草稿行：可编辑字段初始为空。 */
const BLANK_EDITABLE_FIELDS: Partial<Record<LedgerKey, string>> = {
  thirdParty: '',
  arriveDate: '',
  bizSign: '',
  clientSeal: '',
  seamSeal: '',
  copies: '',
  note: '',
  crossClms: '',
  signStamp: '',
  sealDate: '',
  trackingNo: '',
  replyDate: '',
}

function ledgerRow(
  index: number,
  dealer: string,
  commerce: string,
  trackingNo: string,
  extra: Partial<LedgerRow> = {},
): LedgerRow {
  const { id: _id, unsigned, ...fieldExtra } = extra
  return {
    id: `lg-${index}`,
    unsigned,
    agreementName: LEDGER_AGREEMENT_NAME,
    dealer,
    commerce,
    thirdParty: '',
    arriveDate: '4/15/2026',
    bizSign: 'Y',
    clientSeal: 'Y',
    seamSeal: 'Y',
    copies: 'Y',
    note: '',
    received: '',
    crossClms: '',
    signStamp: '4/23/2026',
    sealDate: '4/23/2026',
    trackingNo,
    replyDate: '4/24/2026',
    ...fieldExtra,
  }
}

/** 商务未签署优先；否则四列全 Y 为收到，任一 N 为有误。 */
function receivedStatus(row: LedgerRow) {
  if (row.unsigned) return '未签署'
  const marks = [row.bizSign, row.clientSeal, row.seamSeal, row.copies]
  if (marks.some((mark) => mark === 'N')) return '有误'
  if (marks.every((mark) => mark === 'Y')) return '拜耳收到协议'
  return ''
}

const LEDGER_ROWS: LedgerRow[] = [
  // 置顶示例：未签署 / 两行全 Y / 一行含 N
  ledgerRow(1, '华东医药股份有限公司', '王悦', '', {
    unsigned: true,
    arriveDate: '',
    bizSign: '',
    clientSeal: '',
    seamSeal: '',
    copies: '',
    signStamp: '',
    sealDate: '',
    trackingNo: '',
    replyDate: '',
    note: '商务反馈未签署',
  }),
  ledgerRow(2, '国药控股湖南有限公司', '王悦', 'SF0223383403206'),
  ledgerRow(3, '华润广东医药有限公司', '张倩', 'SF0223380487813'),
  ledgerRow(4, '国药控股山东有限公司', '王悦', '', { clientSeal: 'N', note: '客户盖章待补' }),
  ledgerRow(5, '国药集团药业股份有限公司新特药分公司', '王悦', '', BLANK_EDITABLE_FIELDS),
  ledgerRow(6, '漳州誉美医药有限公司', '陈浩', '', BLANK_EDITABLE_FIELDS),
  ledgerRow(7, '江苏康缘医药商业有限公司', '杨文', '', BLANK_EDITABLE_FIELDS),
  ledgerRow(8, '嘉事堂药业股份有限公司', '王悦', '', BLANK_EDITABLE_FIELDS),
  ledgerRow(9, '广州医药(集团)有限公司', '陈浩', '', BLANK_EDITABLE_FIELDS),
  ledgerRow(10, '国药控股苏州康民医药有限公司', '杨文', '', BLANK_EDITABLE_FIELDS),
]

function filledEditableKeys(row: LedgerRow): LedgerKey[] {
  return LEDGER_COLUMNS.map((column) => column.key).filter((key) => {
    if (isReadonlyKey(key)) return false
    if (row.unsigned && isUnsignedLockedKey(key)) return false
    return String(row[key] ?? '').trim() !== ''
  })
}

function copyLedgerRow(row: LedgerRow, id: string): LedgerRow {
  const next: LedgerRow = {
    id,
    unsigned: row.unsigned,
    agreementName: row.agreementName,
    dealer: row.dealer,
    commerce: row.commerce,
    thirdParty: '',
    arriveDate: '',
    bizSign: '',
    clientSeal: '',
    seamSeal: '',
    copies: '',
    note: '',
    received: '',
    crossClms: '',
    signStamp: '',
    sealDate: '',
    trackingNo: '',
    replyDate: '',
  }
  for (const column of LEDGER_COLUMNS) {
    const key = column.key
    if (key === 'agreementName' || key === 'dealer' || key === 'commerce' || key === 'received') {
      next[key] = row[key]
      continue
    }
    const text = String(row[key] ?? '').trim()
    if (text) next[key] = row[key]
  }
  return next
}

function AgreementFigureTwoTable({ projectId: _projectId }: { projectId: string }) {
  const [query, setQuery] = useState('')
  const [uploads, setUploads] = useState<string[]>([])
  const [ledger, setLedger] = useState<LedgerRow[]>(LEDGER_ROWS)
  const [fieldLocks, setFieldLocks] = useState<Record<string, LedgerKey[]>>({})
  const [editingIds, setEditingIds] = useState<string[]>([])
  const [saveHint, setSaveHint] = useState('')
  const importRef = useRef<HTMLInputElement>(null)

  const rows = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!text) return ledger
    return ledger.filter((row) =>
      LEDGER_COLUMNS.map((column) => (column.key === 'received' ? receivedStatus(row) : row[column.key]))
        .join('')
        .toLowerCase()
        .includes(text),
    )
  }, [query, ledger])

  const canEditCell = (row: LedgerRow, key: LedgerKey) => {
    if (isReadonlyKey(key)) return false
    if (row.unsigned && isUnsignedLockedKey(key)) return false
    if (editingIds.includes(row.id)) return true
    return !(fieldLocks[row.id] ?? []).includes(key)
  }

  const updateCell = (id: string, key: LedgerKey, value: string) =>
    setLedger((current) =>
      current.map((row) => {
        if (row.id !== id) return row
        if (!canEditCell(row, key)) return row
        return { ...row, [key]: value }
      }),
    )

  const saveTable = () => {
    const nextLocks: Record<string, LedgerKey[]> = {}
    for (const row of ledger) {
      nextLocks[row.id] = filledEditableKeys(row)
    }
    setFieldLocks(nextLocks)
    setEditingIds([])
    setSaveHint('已保存：已填字段已锁定，空字段仍可继续填写')
  }

  const editRow = (id: string) => {
    setEditingIds((current) => (current.includes(id) ? current : [...current, id]))
    setSaveHint('已解锁该行，修改后请再次保存')
  }

  const addRowBelow = (id: string) => {
    setLedger((current) => {
      const next: LedgerRow[] = []
      const stamp = Date.now()
      for (const row of current) {
        next.push(row)
        if (row.id === id) next.push(copyLedgerRow(row, `lg-copy-${stamp}`))
      }
      return next
    })
    setSaveHint('已在该行下方新增一条，请填写后保存')
  }

  const deleteRow = (id: string) => {
    setLedger((current) => current.filter((row) => row.id !== id))
    setFieldLocks((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
    setEditingIds((current) => current.filter((item) => item !== id))
    setSaveHint('已删除该行')
  }

  return (
    <section className="space-y-3">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2.5 text-[16px] font-semibold leading-6 text-black">
          <span className="h-4 w-[3px] rounded-full bg-[#002D54]" aria-hidden />
          协议签署 ({rows.length})
        </h3>
        <Button
          type="button"
          size="sm"
          className="h-8 bg-[#E20044] px-3 text-[12px] text-white hover:bg-[#C4003A]"
          onClick={saveTable}
        >
          保存
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索经销商 / 单号"
          aria-label="搜索协议"
          className="h-8 w-[220px] rounded-md border border-[#E4E4E7] px-2 text-[12px] outline-none"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-2.5 text-[12px]"
          onClick={() => importRef.current?.click()}
        >
          导入
        </Button>
        <input
          ref={importRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) setUploads((current) => [...current, `导入：${file.name}`])
            event.target.value = ''
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-3 text-[12px]"
          onClick={() => exportAgreementRows(rows)}
        >
          导出
        </Button>
        {saveHint ? <span className="text-[11px] text-[#71717A]">{saveHint}</span> : null}
      </div>

      {uploads.length > 0 ? (
        <p className="text-[11px] text-[#71717A]">已选文件：{uploads.slice(-3).join('、')}</p>
      ) : null}

      <div className="overflow-x-auto rounded-md border border-[#E3E7EA]">
        <table className="w-full min-w-[1960px] border-collapse text-left text-[12px]">
          <thead>
            <tr>
              {LEDGER_COLUMNS.map((column) => (
                <th
                  key={column.key}
                  className="whitespace-nowrap border-0 bg-[#F1F3F5] px-2.5 py-2 text-center font-medium text-[#595959]"
                >
                  {column.label}
                </th>
              ))}
              <th className="whitespace-nowrap border-0 bg-[#F1F3F5] px-2.5 py-2 text-center font-medium text-[#595959]">
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const editing = editingIds.includes(row.id)
              return (
                <tr key={row.id} className="hover:bg-[#F8FAFB]">
                  {LEDGER_COLUMNS.map((column) => {
                    const value = column.key === 'received' ? receivedStatus(row) : row[column.key]
                    const unsignedLocked = Boolean(row.unsigned && isUnsignedLockedKey(column.key))
                    const savedLocked = !editing && (fieldLocks[row.id] ?? []).includes(column.key)
                    const locked = unsignedLocked || savedLocked
                    const center =
                      column.key !== 'agreementName' &&
                      column.key !== 'dealer' &&
                      column.key !== 'commerce' &&
                      column.key !== 'thirdParty' &&
                      column.key !== 'note'
                    const editable = canEditCell(row, column.key)
                    const ynOnly = editable && isYnKey(column.key)
                    const alertText = value === 'N' || value === '有误' || value === '未签署'
                    return (
                      <td
                        key={column.key}
                        className={cn(
                          'whitespace-nowrap border-x-0 border-b border-[#E3E7EA] px-2.5 py-2',
                          center && 'text-center',
                          alertText
                            ? 'font-medium text-[#B91C1C]'
                            : locked
                              ? 'text-[#A1A1AA]'
                              : 'text-[#262626]',
                        )}
                      >
                        {ynOnly ? (
                          <select
                            value={value === 'N' || value === 'Y' ? value : ''}
                            onChange={(event) => updateCell(row.id, column.key, event.target.value)}
                            aria-label={column.label}
                            className={cn(
                              'h-7 w-[72px] rounded border border-transparent bg-transparent px-1 text-center text-[12px] outline-none hover:border-[#E4E4E7] focus:border-[#E20044] focus:bg-white',
                              value === 'N'
                                ? 'font-medium text-[#B91C1C]'
                                : value
                                  ? 'text-[#262626]'
                                  : 'text-[#A1A1AA]',
                            )}
                          >
                            <option value="">—</option>
                            <option value="Y">Y</option>
                            <option value="N">N</option>
                          </select>
                        ) : editable ? (
                          <input
                            value={value}
                            onChange={(event) => updateCell(row.id, column.key, event.target.value)}
                            aria-label={column.label}
                            placeholder="—"
                            className={cn(
                              'h-7 rounded border border-transparent bg-transparent px-1.5 text-[12px] text-[#262626] outline-none hover:border-[#E4E4E7] focus:border-[#E20044] focus:bg-white',
                              column.key === 'note' || column.key === 'thirdParty'
                                ? 'w-[140px] text-left'
                                : column.key === 'crossClms'
                                  ? 'w-[110px] text-center'
                                  : 'w-[150px] text-center',
                            )}
                          />
                        ) : (
                          value || ''
                        )}
                      </td>
                    )
                  })}
                  <td className="whitespace-nowrap border-x-0 border-b border-[#E3E7EA] px-2.5 py-2 text-center">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        className="text-[12px] font-medium text-[#002D54] hover:underline"
                        onClick={() => addRowBelow(row.id)}
                      >
                        新增
                      </button>
                      <button
                        type="button"
                        className={cn(
                          'text-[12px] font-medium hover:underline',
                          editing ? 'text-[#A1A1AA]' : 'text-[#E20044]',
                        )}
                        disabled={editing}
                        onClick={() => editRow(row.id)}
                      >
                        {editing ? '编辑中' : '编辑'}
                      </button>
                      <button
                        type="button"
                        className="text-[12px] font-medium text-[#B91C1C] hover:underline"
                        onClick={() => deleteRow(row.id)}
                      >
                        删除
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function exportAgreementRows(rows: LedgerRow[]) {
  const header = LEDGER_COLUMNS.map((column) => column.label)
  const lines = rows.map((row) =>
    LEDGER_COLUMNS.map((column) => {
      const text = column.key === 'received' ? receivedStatus(row) : String(row[column.key] ?? '')
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
    }).join(','),
  )
  const csv = `\uFEFF${[header.map((cell) => (/[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(','), ...lines].join('\n')}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `协议签署_${new Date().toISOString().slice(0, 10)}.csv`
  anchor.click()
  URL.revokeObjectURL(url)
}