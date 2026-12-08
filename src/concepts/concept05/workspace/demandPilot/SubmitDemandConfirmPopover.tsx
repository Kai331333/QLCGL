import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  submitDemandForConfirmation,
  validateDemandSubmission,
} from '@/concepts/concept05/roleJourney/projectStore'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'

/**
 * 「进入下一步」— 需求发起直接提交，不再弹流程节点确认.
 */
export function SubmitDemandConfirmPopover({
  projectId,
  disabled,
  beforeSubmit,
  onSubmitted,
  onError,
}: {
  projectId: string
  disabled?: boolean
  /** Persist draft fields before validation / submit. */
  beforeSubmit?: () => void
  onSubmitted: (confirmWith: string) => void
  onError: (message: string) => void
}) {
  const role = useConcept05Role()
  const [busy, setBusy] = useState(false)

  const submit = () => {
    if (busy || disabled) return
    beforeSubmit?.()
    const check = validateDemandSubmission(projectId)
    if (!check.ok) {
      onError(`尚缺：${check.errors.join('、')}`)
      return
    }
    setBusy(true)
    const confirmWith = role.actorName
    const result = submitDemandForConfirmation(projectId, { confirmWith })
    setBusy(false)
    if (!result) {
      onError('提交失败，请检查必填项与附件')
      return
    }
    onSubmitted(confirmWith)
  }

  return (
    <Button
      type="button"
      size="sm"
      disabled={disabled || busy}
      onClick={submit}
      className="h-8 rounded-md bg-[#E20044] px-3.5 text-[13px] font-medium text-white hover:bg-[#C4003B]"
    >
      进入下一步
    </Button>
  )
}
