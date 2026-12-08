import type {
  AgreementStepId,
  AgreementWorkflowSnapshot,
  AgreementWorkflowStepView,
} from '@/data/agreementWorkflow'
import { SectionLabel } from '../shared'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { OwnerContact } from '@/concepts/concept05/contacts/OwnerContact'
import { AgreementTrackingBoard } from './AgreementTrackingBoard'

/** Right-rail detail for the selected agreement workflow step. */
export function AgreementStepDetail({
  snapshot,
  step,
  onAction,
  onSelectVersion,
  selectedVersionId,
}: {
  snapshot: AgreementWorkflowSnapshot
  step: AgreementWorkflowStepView
  onAction: (actionId: string) => void
  onSelectVersion: (id: string) => void
  selectedVersionId: string | null
}) {
  const isCurrent = step.state === 'current'
  const canAct = step.availableActions.length > 0
  const activeVersion =
    snapshot.versions.find((v) => v.id === selectedVersionId) ?? snapshot.versions[1] ?? snapshot.versions[0]

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[11px] font-semibold tracking-wide text-muted-foreground">当前步骤详情</div>
        <h2 className="mt-1 text-[15px] font-semibold text-[#18181B]">{step.title}</h2>
        <p className="mt-0.5 text-[12px] text-muted-foreground">
          {step.kind === 'gate' ? '门禁核验' : `STEP ${step.stepNo}`}
          {step.state === 'preparation' ? ' · 可提前准备' : null}
          {step.state === 'loop' ? ' · 循环追踪' : null}
          {step.state === 'locked' ? ' · 尚未开放' : null}
          {step.state === 'archive' ? ' · 归档收口' : null}
          {isCurrent ? ' · 进行中' : null}
        </p>
      </div>

      <AgreementTrackingBoard stepId={step.id} />

      {step.nextAction ? (
        <div className="border border-border px-3 py-2.5">
          <div className="text-[11px] text-muted-foreground">下一步动作</div>
          <div className="mt-0.5 text-[13px] font-semibold text-[#18181B]">{step.nextAction}</div>
        </div>
      ) : null}

      {(step.owner || step.deadline) && (
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-[12px]">
          {step.owner ? (
            <div>
              <span className="text-muted-foreground">负责人</span>{' '}
              <span className="font-medium text-[#18181B]">
                <OwnerContact name={step.owner} />
              </span>
            </div>
          ) : null}
          {step.deadline ? (
            <div>
              <span className="text-muted-foreground">节点</span>{' '}
              <span className="font-medium text-[#18181B]">{step.deadline}</span>
            </div>
          ) : null}
        </div>
      )}

      {step.blockingInputs && step.blockingInputs.length > 0 ? (
        <section>
          <SectionLabel>{isCurrent ? '阻塞 / 待补信息' : '开放条件'}</SectionLabel>
          <ul className="space-y-1.5 text-[12px] text-[#3F3F46]">
            {step.blockingInputs.map((item) => (
              <li key={item} className="border-b border-border/70 py-1.5">
                {item}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {step.loopExit ? (
        <p className="border border-border bg-[#fafafa] px-3 py-2 text-[12px] leading-relaxed text-[#3F3F46]">
          循环说明：发送后若未返回或返回未合格，进入提醒清单；{step.loopExit}。
        </p>
      ) : null}

      <section>
        <SectionLabel>{step.kind === 'gate' ? '门禁清单' : '本步清单'}</SectionLabel>
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {step.checklist.map((item) => (
            <li key={item} className="flex gap-2 text-[12px] text-[#3F3F46]">
              <span aria-hidden className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#A1A1AA]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* STEP 2 supporting material — mapped from existing entity/versions */}
      {(step.id === 'data' || step.id === 'template') && (
        <section className="space-y-3">
          <SectionLabel>相关材料</SectionLabel>
          {step.id === 'data' ? (
            <div className="grid grid-cols-1 gap-x-8 gap-y-2 text-[12px] text-[#3F3F46] sm:grid-cols-2">
              <div className="flex justify-between gap-2 border-b border-border/70 py-1.5">
                <span className="text-muted-foreground">商业名称</span>
                <span className="font-medium text-[#18181B]">{snapshot.commercialName}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-border/70 py-1.5">
                <span className="text-muted-foreground">第三方名称</span>
                <span className="font-medium text-[#18181B]">{snapshot.thirdPartyName}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-border/70 py-1.5">
                <span className="text-muted-foreground">签署主体</span>
                <span className="text-right font-medium text-[#18181B]">
                  {snapshot.entity.name} · {snapshot.entity.status}
                </span>
              </div>
              <div className="flex justify-between gap-2 border-b border-border/70 py-1.5">
                <span className="text-muted-foreground">授权代表</span>
                <span className="font-medium text-[#18181B]">{snapshot.entity.representative}</span>
              </div>
            </div>
          ) : null}

          <div>
            <div className="mb-1.5 text-[11px] text-muted-foreground">协议草稿版本</div>
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
              {snapshot.versions.map((v) => {
                const selected = activeVersion?.id === v.id
                return (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => onSelectVersion(v.id)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 border px-2.5 py-1.5 text-left text-[12px]',
                        selected ? 'border-[#181818] bg-[#fafafa]' : 'border-border hover:bg-[#fafafa]',
                      )}
                    >
                      <span>
                        {v.name} {v.version}
                      </span>
                      <span className="text-muted-foreground">{v.reviewStatus}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      {/* Ordered task groups — only on current step detail to avoid duplicating left rail */}
      {isCurrent ? (
        <section>
          <SectionLabel>任务顺序</SectionLabel>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {snapshot.taskGroups.map((group) => (
              <div key={group.id}>
                <div
                  className={cn(
                    'mb-1 text-[10px] font-semibold tracking-wide',
                    group.id === 'now' ? 'text-[#18181B]' : 'text-[#A1A1AA]',
                  )}
                >
                  {group.label}
                </div>
                <ul className="space-y-1">
                  {group.tasks.map((t) => (
                    <li
                      key={t.id}
                      className={cn(
                        'flex items-center justify-between gap-2 border px-2.5 py-1.5 text-[12px]',
                        t.available ? 'border-[#181818] bg-[#fafafa] font-medium' : 'border-border text-[#A1A1AA]',
                      )}
                    >
                      <span>{t.title}</span>
                      {t.due && t.available ? (
                        <span className="text-[11px] text-muted-foreground">{t.due}</span>
                      ) : !t.available ? (
                        <span className="text-[10px]">未开放</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {canAct ? (
        <div className="flex flex-wrap gap-2">
          {step.availableActions.map((a) => (
            <Button
              key={a.id}
              type="button"
              size="sm"
              variant={a.primary ? 'default' : 'outline'}
              onClick={() => onAction(a.id)}
            >
              {a.label}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {step.state === 'locked' || step.state === 'archive'
            ? step.blockedBy ?? '完成前置步骤后开放操作。'
            : step.state === 'loop'
              ? '未返回清单可按当前筛选提醒。协议正式发送仍等待前置步骤完成。'
              : '当前无可执行操作，可查看清单与材料。'}
        </p>
      )}

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        角色可进入协议签署工作区；具体动作仍受工作流就绪状态约束。
      </p>
    </div>
  )
}

export function isAgreementStepId(id: string): id is AgreementStepId {
  return (
    id === 'gate' ||
    id === 'template' ||
    id === 'data' ||
    id === 'send' ||
    id === 'return' ||
    id === 'loop' ||
    id === 'stamp' ||
    id === 'archive'
  )
}
