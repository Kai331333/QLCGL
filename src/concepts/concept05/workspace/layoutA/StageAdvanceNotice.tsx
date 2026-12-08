import { Check } from '@/icons/lucide'

/** Green handoff card shown before a stage moves to the next node. */
export function StageAdvanceNotice({
  open,
  nextStageName,
  handedTo,
}: {
  open: boolean
  nextStageName: string
  handedTo?: string
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#F0FDF4]/55 px-4 backdrop-blur-[2px]"
      role="status"
      aria-live="polite"
    >
      <div className="w-full max-w-[300px] rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-5 text-center shadow-[0_12px_40px_rgba(22,101,52,0.12)]">
        <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-white text-[#166534] ring-1 ring-[#86EFAC]">
          <Check size={18} aria-hidden />
        </span>
        <p className="mt-3 text-[14px] font-semibold text-[#166534]">提交成功</p>
        <p className="mt-1 text-[12px] leading-5 text-[#3F6B4A]">
          {handedTo ? (
            <>
              已交给 {handedTo}
              <br />
            </>
          ) : null}
          {nextStageName ? `即将进入${nextStageName}…` : '后续节点已跳过'}
        </p>
      </div>
    </div>
  )
}
