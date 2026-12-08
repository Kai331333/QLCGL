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
import { FEASIBILITY_HANDOFF_OWNER } from './roles'
import {
  completeDemandHandoff,
  getDemandMeta,
  getLiveDemandDocuments,
  type HandoffValidation,
} from './projectStore'

export function DemandHandoffDialog({
  projectId,
  projectName,
  open,
  onOpenChange,
  onCompleted,
  validation,
}: {
  projectId: string
  projectName: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onCompleted: () => void
  validation: HandoffValidation
}) {
  const meta = getDemandMeta(projectId)
  const docs = getLiveDemandDocuments(projectId)
  const next = FEASIBILITY_HANDOFF_OWNER

  const confirm = () => {
    const result = completeDemandHandoff(projectId)
    if (!result) return
    onOpenChange(false)
    onCompleted()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(440px,calc(100vw-2rem))]">
        <DialogHeader>
          <DialogTitle>确认通过并交接</DialogTitle>
          <DialogDescription>
            确认后将完成需求发起，并流转至可行性评估（同一负责人：{next.actorName}）。
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-2 text-[13px] text-[#3F3F46]">
          <Row label="项目" value={projectName} />
          <Row label="当前阶段" value="需求发起" />
          <Row label="下一阶段" value="可行性评估" />
          <Row label="下一负责人" value={`${next.actorName} · ${next.org}`} />
          <Row
            label="材料状态"
            value={
              docs.length > 0 && meta?.demandBackground && meta?.cooperationScope
                ? `已齐备（${docs.length} 份文档）`
                : '不完整'
            }
          />
          {!validation.ok ? (
            <p className="pt-1 text-[12px] text-[#B42318]" role="alert">
              尚缺：{validation.errors.join('、')}
            </p>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button type="button" size="sm" disabled={!validation.ok} onClick={confirm}>
            确认通过并交接
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[#8A95A0]">{label}</span>
      <span className="text-right font-medium text-[#18181B]">{value}</span>
    </div>
  )
}
