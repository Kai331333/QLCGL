import { useState } from 'react'
import { compareActivitiesByTime } from '@/data/stageActivity'
import { isProjectEnded } from '@/concepts/concept05/roleJourney/projectStore'
import type { StageId } from '@/data/types'
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
} from '@/components/reui/timeline'
import { FileType, getFileType } from '@/components/reui/file-type'
import { Check, Download, LoaderCircle } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import type {
  DemandPilotActivity,
  DemandPilotActivityAttachment,
  DemandPilotDocument,
  DemandPilotParticipant,
} from './demandPilotData'
import { CommentComposer } from './DemandDiscussionPanel'

function looksLikeFile(related?: string) {
  if (!related) return false
  return /\.\w{2,5}$/.test(related) || related.includes('《')
}

/** Actor + action (+ related file) as the primary line. */
function activityHeadline(a: DemandPilotActivity) {
  if (a.related && looksLikeFile(a.related)) {
    const name = a.related.replace(/^《|》$/g, '')
    return (
      <>
        <span className="font-medium text-[#18181B]">{a.actor}</span>
        <span className="text-[#3F3F46]"> {a.action} </span>
        <span className="text-[#18181B]">《{name}》</span>
      </>
    )
  }
  return (
    <>
      <span className="font-medium text-[#18181B]">{a.actor}</span>
      <span className="text-[#3F3F46]"> {a.action}</span>
    </>
  )
}

function activityMeta(a: DemandPilotActivity) {
  return a.timestamp
}

function isCommentActivity(a: DemandPilotActivity) {
  return a.kind === 'comment_added' || a.kind === 'comment_replied'
}

function ActivityCommentBody({
  activity,
  replyContext,
}: {
  activity: DemandPilotActivity
  replyContext?: {
    projectId: string
    projectName: string
    participants: DemandPilotParticipant[]
    stageId: StageId
  }
}) {
  const [replying, setReplying] = useState(false)
  const body = activity.commentBody?.trim()
  if (!body) return null

  return (
    <div className="mt-1.5">
      <div className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-2">
        <p className="whitespace-pre-wrap text-[12px] leading-[18px] text-[#3F3F46]">{body}</p>
        {replyContext && activity.commentId && !isProjectEnded(replyContext.projectId) ? (
          <div className="mt-1.5 flex justify-end">
            <button
              type="button"
              className="text-[11px] text-[#71717A] hover:text-[#18181B]"
              onClick={() => setReplying((v) => !v)}
            >
              {replying ? '取消' : '回复'}
            </button>
          </div>
        ) : null}
      </div>
      {replying && replyContext && activity.commentId ? (
        <div className="mt-2">
          <CommentComposer
            projectId={replyContext.projectId}
            projectName={replyContext.projectName}
            participants={replyContext.participants}
            parentId={activity.commentId}
            stageId={replyContext.stageId}
            compact
            onDone={() => setReplying(false)}
          />
        </div>
      ) : null}
    </div>
  )
}

function downloadAttachment(att: DemandPilotActivityAttachment) {
  if (att.objectUrl) {
    const a = document.createElement('a')
    a.href = att.objectUrl
    a.download = att.name
    a.click()
    return
  }
  const body = att.demoBody ?? `【演示文件】${att.name}\n`
  const blob = new Blob([body], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = /\.\w{2,5}$/.test(att.name) ? att.name.replace(/\.\w+$/, '.txt') : `${att.name}.txt`
  a.click()
  URL.revokeObjectURL(url)
}

function toAttachment(doc: DemandPilotDocument): DemandPilotActivityAttachment {
  return {
    id: doc.id,
    name: doc.name,
    sizeLabel: doc.sizeLabel,
    objectUrl: doc.objectUrl,
    hasDemoContent: doc.hasDemoContent,
    demoBody: doc.demoBody,
  }
}

function resolveAttachments(
  a: DemandPilotActivity,
  documents: DemandPilotDocument[],
): DemandPilotActivityAttachment[] {
  if (a.attachments?.length) return a.attachments

  // Fallback for session projects created before nested attachments were stored.
  if (a.kind === 'source_email_archived' && documents.length) {
    const relatedName = a.related?.replace(/^《|》$/g, '') ?? ''
    const email =
      documents.find((d) => d.name === relatedName) ??
      documents.find((d) => looksLikeEmail(d.name))
    const rest = documents.filter((d) => d.id !== email?.id)
    return [...(email ? [toAttachment(email)] : []), ...rest.map(toAttachment)]
  }

  if (!a.related || !looksLikeFile(a.related)) return []
  const name = a.related.replace(/^《|》$/g, '')
  const doc = documents.find((d) => d.name === name)
  return doc ? [toAttachment(doc)] : []
}

function looksLikeEmail(name: string) {
  return /\.(eml|msg)$/i.test(name) || /邮件/.test(name)
}

function ActivityAttachments({ items }: { items: DemandPilotActivityAttachment[] }) {
  if (!items.length) return null

  const [first, ...rest] = items
  if (first && looksLikeEmail(first.name) && rest.length > 0) {
    return (
      <div className="mt-1.5 space-y-1">
        <AttachmentRow att={first} hint="邮件" />
        <ul className="space-y-1 border-l border-[#E4E4E7] pl-2.5">
          {rest.map((att) => (
            <li key={att.id}>
              <AttachmentRow att={att} hint="附件" />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <ul className="mt-1.5 space-y-1">
      {items.map((att) => (
        <li key={att.id}>
          <AttachmentRow att={att} hint={looksLikeEmail(att.name) ? '邮件' : undefined} />
        </li>
      ))}
    </ul>
  )
}

function fileExtLabel(name: string) {
  if (!name.includes('.')) return 'FILE'
  return name.split('.').pop()!.toUpperCase()
}

/** Compact file chip — same language as DemandDocumentList, denser for timeline. */
function AttachmentRow({
  att,
  hint,
}: {
  att: DemandPilotActivityAttachment
  hint?: string
}) {
  const canDownload = !!(att.objectUrl || att.hasDemoContent || att.demoBody)
  const ext = fileExtLabel(att.name)
  return (
    <div
      className={cn(
        'flex h-9 min-w-0 items-center gap-2 rounded border border-[#E4E4E7] bg-[#FAFAFA] px-1.5',
        'hover:bg-[#F4F4F5]',
      )}
    >
      <FileType
        type={getFileType(att.name)}
        variant="light"
        size="xs"
        aria-hidden="true"
        className="shrink-0 scale-90"
      />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12px] font-medium leading-4 text-[#18181B]">{att.name}</div>
        <div className="truncate text-[10px] leading-3 text-[#71717A]">
          {hint ? (
            <>
              {hint}
              <span className="mx-1 text-[#D4D4D8]" aria-hidden>
                ·
              </span>
            </>
          ) : null}
          {ext}
          {att.sizeLabel ? (
            <>
              <span className="mx-1 text-[#D4D4D8]" aria-hidden>
                ·
              </span>
              {att.sizeLabel}
            </>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        disabled={!canDownload}
        className={cn(
          'inline-flex size-7 shrink-0 items-center justify-center rounded text-[#71717A]',
          canDownload
            ? 'hover:bg-white hover:text-[#18181B]'
            : 'cursor-not-allowed opacity-40',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]',
        )}
        aria-label={`下载 ${att.name}`}
        onClick={() => {
          if (!canDownload) return
          downloadAttachment(att)
        }}
      >
        <Download size={13} aria-hidden />
      </button>
    </div>
  )
}

/**
 * Demand Stage activity — ReUI timeline rail.
 * Loading node from @reui/c-stepper-3 (primary fill + LoaderCircle);
 * completed nodes keep Check.
 */
export function DemandActivityPanel({
  activities,
  documents = [],
  stageInProgress = false,
  replyContext,
}: {
  activities: DemandPilotActivity[]
  documents?: DemandPilotDocument[]
  /** When true (stage still open), the latest event shows the spinning active node. */
  stageInProgress?: boolean
  /** Enables inline reply under comment events. */
  replyContext?: {
    projectId: string
    projectName: string
    participants: DemandPilotParticipant[]
    stageId: StageId
  }
}) {
  if (activities.length === 0) {
    return <p className="px-1 py-3 text-[12px] text-[#71717A]">暂无阶段动态。</p>
  }

  // Oldest at the top, latest at the bottom. An open stage leaves the latest step spinning.
  const ordered = [...activities].sort(compareActivitiesByTime)
  const activeStep = stageInProgress ? Math.max(0, ordered.length - 1) : ordered.length

  return (
    <Timeline
      defaultValue={activeStep}
      value={activeStep}
      className="px-1 pt-0.5"
      aria-label="阶段动态时间线"
    >
      {ordered.map((a, index) => {
        const step = index + 1
        const isActive = stageInProgress && index === ordered.length - 1
        const attachments = resolveAttachments(a, documents)
        return (
          <TimelineItem
            key={a.id}
            step={step}
            className="group-data-[orientation=vertical]/timeline:ms-10 group-data-[orientation=vertical]/timeline:not-last:pb-4"
          >
            <TimelineHeader className="relative">
              <TimelineIndicator
                className={cn(
                  // c-stepper-3 indicator: size-5 + border-2
                  'flex size-5 items-center justify-center border-2',
                  'group-data-[orientation=vertical]/timeline:-left-7',
                  isActive
                    ? // loading / active — primary fill + spinner (c-stepper-3)
                      'border-primary bg-primary text-primary-foreground'
                    : cn(
                        'border-muted bg-muted text-muted-foreground',
                        'group-data-completed/timeline-item:border-primary',
                        'group-data-completed/timeline-item:bg-primary',
                        'group-data-completed/timeline-item:text-primary-foreground',
                      ),
                )}
              >
                {isActive ? (
                  <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
                )}
              </TimelineIndicator>
              <TimelineContent className="text-[13px] leading-[18px] text-[#3F3F46]">
                {activityHeadline(a)}
                {isCommentActivity(a) ? (
                  <ActivityCommentBody activity={a} replyContext={replyContext} />
                ) : (
                  <ActivityAttachments items={attachments} />
                )}
              </TimelineContent>
              <TimelineDate className="mt-0.5 text-[11px] font-normal tabular-nums text-[#A1A1AA]">
                {activityMeta(a)}
              </TimelineDate>
            </TimelineHeader>
            <TimelineSeparator
              className={cn(
                'bg-[#E4E4E7] group-data-[orientation=vertical]/timeline:-left-7',
                /* size-5 nodes need a lower start than the size-4 default (translate-y-4.5) */
                'group-data-[orientation=vertical]/timeline:translate-y-6',
                'group-data-[orientation=vertical]/timeline:h-[calc(100%-1.25rem-0.5rem)]',
              )}
            />
          </TimelineItem>
        )
      })}
    </Timeline>
  )
}
