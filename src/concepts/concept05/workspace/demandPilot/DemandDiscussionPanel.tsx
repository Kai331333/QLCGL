import { Fragment, useMemo, useRef, useState } from 'react'
import type { StageId } from '@/data/types'
import { cn } from '@/lib/utils'
import type { DemandPilotComment, DemandPilotParticipant } from './demandPilotData'
import { isProjectEnded } from '@/concepts/concept05/roleJourney/projectStore'
import { addDemandComment } from './demandPilotStore'

export function CommentComposer({
  projectId,
  projectName,
  participants,
  parentId,
  stageId,
  onDone,
  compact,
}: {
  projectId: string
  projectName: string
  participants: DemandPilotParticipant[]
  parentId?: string | null
  stageId?: StageId
  onDone?: () => void
  compact?: boolean
}) {
  const [text, setText] = useState('')
  const [mentionOpen, setMentionOpen] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionIds, setMentionIds] = useState<string[]>([])
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const filtered = useMemo(() => {
    const q = mentionQuery.trim().toLowerCase()
    return participants.filter(
      (p) =>
        !mentionIds.includes(p.id) &&
        (!q || p.name.toLowerCase().includes(q) || p.title.toLowerCase().includes(q)),
    )
  }, [participants, mentionQuery, mentionIds])

  const insertMention = (p: DemandPilotParticipant) => {
    const el = inputRef.current
    if (!el) return
    const value = text
    const cursor = el.selectionStart ?? value.length
    const before = value.slice(0, cursor)
    const after = value.slice(cursor)
    const at = before.lastIndexOf('@')
    const next =
      at >= 0 ? `${before.slice(0, at)}@${p.name} ${after}` : `${before}@${p.name} ${after}`
    setText(next)
    setMentionIds((ids) => (ids.includes(p.id) ? ids : [...ids, p.id]))
    setMentionOpen(false)
    setMentionQuery('')
    requestAnimationFrame(() => {
      el.focus()
      const pos = (at >= 0 ? at : cursor) + p.name.length + 2
      el.setSelectionRange(pos, pos)
    })
  }

  const onChange = (value: string) => {
    setText(value)
    const cursor = inputRef.current?.selectionStart ?? value.length
    const before = value.slice(0, cursor)
    const match = before.match(/@([^\s@]*)$/)
    if (match) {
      setMentionOpen(true)
      setMentionQuery(match[1] ?? '')
    } else {
      setMentionOpen(false)
      setMentionQuery('')
    }
  }

  const submit = () => {
    const body = text.trim()
    if (!body) return
    const ids = new Set(mentionIds)
    const mentionNames: Record<string, string> = {}
    for (const id of ids) {
      const p = participants.find((x) => x.id === id)
      if (p) mentionNames[id] = p.name
    }
    for (const p of participants) {
      if (body.includes(`@${p.name}`)) {
        ids.add(p.id)
        mentionNames[p.id] = p.name
      }
    }
    addDemandComment({
      projectId,
      projectName,
      body,
      mentionIds: [...ids],
      mentionNames,
      parentId: parentId ?? null,
      stageId,
    })
    setText('')
    setMentionIds([])
    setMentionOpen(false)
    onDone?.()
  }

  return (
    <div className="relative">
      <textarea
        ref={inputRef}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        rows={compact ? 2 : 3}
        placeholder="留言或 @相关负责人..."
        className={cn(
          'w-full resize-none rounded border border-[#E3E7EA] bg-white px-2.5 py-2 text-[12px] text-[#18181B]',
          'placeholder:text-[#A1A1AA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7DCE2]',
        )}
        aria-label={parentId ? '回复评论' : '发表评论'}
      />
      {mentionOpen && filtered.length > 0 ? (
        <ul
          className="absolute bottom-full left-0 z-20 mb-1 max-h-40 w-full overflow-auto rounded border border-[#E3E7EA] bg-white py-1 shadow-[0_4px_14px_rgba(16,24,40,0.10)]"
          role="listbox"
        >
          {filtered.slice(0, 6).map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left hover:bg-[#F4F4F5]"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertMention(p)}
              >
                <span className="text-[12px] font-medium text-[#18181B]">{p.name}</span>
                <span className="text-[11px] text-[#71717A]">{p.title}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-1.5 flex justify-end">
        <button
          type="button"
          disabled={!text.trim()}
          onClick={submit}
          className={cn(
            'h-7 rounded px-2.5 text-[12px] font-medium',
            text.trim()
              ? 'bg-[#18181B] text-white hover:bg-[#27272A]'
              : 'cursor-not-allowed bg-[#E4E4E7] text-[#A1A1AA]',
          )}
        >
          发送
        </button>
      </div>
    </div>
  )
}

function BoardPost({
  comment,
  replies,
  projectId,
  projectName,
  participants,
  stageId,
  highlightId,
  isLast,
}: {
  comment: DemandPilotComment
  replies: DemandPilotComment[]
  projectId: string
  projectName: string
  participants: DemandPilotParticipant[]
  stageId?: StageId
  highlightId?: string | null
  isLast: boolean
}) {
  const [replying, setReplying] = useState(false)
  const highlighted =
    highlightId === comment.id || replies.some((r) => r.id === highlightId)

  return (
    <li
      id={`comment-${comment.id}`}
      data-comment-id={comment.id}
      className="relative flex gap-2.5"
    >
      <div className="relative flex w-3 shrink-0 flex-col items-center">
        <span
          className={cn(
            'mt-1.5 size-2.5 shrink-0 rounded-full border-2 border-[#18181B] bg-white',
            highlighted && 'bg-[#18181B]',
          )}
          aria-hidden
        />
        {!isLast ? (
          <span className="mt-1 w-px flex-1 bg-[#E4E4E7]" aria-hidden />
        ) : null}
      </div>

      <div
        className={cn(
          'min-w-0 flex-1 pb-4',
          highlighted && 'rounded-md bg-[#F4F4F5] px-2 py-1.5 -ml-1',
        )}
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[12px] font-semibold text-[#18181B]">{comment.authorName}</span>
          <span className="shrink-0 text-[10px] tabular-nums text-[#A1A1AA]">
            {comment.createdAt}
          </span>
        </div>
        <p className="mt-1 whitespace-pre-wrap text-[12px] leading-[18px] text-[#3F3F46]">
          {comment.body}
        </p>
        <button
          type="button"
          className="mt-1.5 text-[11px] text-[#71717A] hover:text-[#18181B]"
          onClick={() => setReplying((v) => !v)}
        >
          {replying ? '取消' : '回复'}
        </button>
        {replying ? (
          <div className="mt-2">
            <CommentComposer
              projectId={projectId}
              projectName={projectName}
              participants={participants}
              parentId={comment.id}
              stageId={stageId ?? comment.stageId}
              compact
              onDone={() => setReplying(false)}
            />
          </div>
        ) : null}

        {replies.length > 0 ? (
          <ul className="mt-2.5 space-y-2.5 border-l border-[#E4E4E7] pl-3">
            {replies.map((r) => (
              <li
                key={r.id}
                data-comment-id={r.id}
                className={cn(
                  highlightId === r.id && 'rounded-md bg-[#F4F4F5] px-2 py-1 -ml-1',
                )}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#18181B]">{r.authorName}</span>
                  <span className="shrink-0 text-[10px] tabular-nums text-[#A1A1AA]">
                    {r.createdAt}
                  </span>
                </div>
                <p className="mt-0.5 whitespace-pre-wrap text-[12px] leading-[18px] text-[#3F3F46]">
                  {r.body}
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  )
}

/** Stage comment board — shared wall with a light timeline rail (not 1:1 chat). */
export function DemandDiscussionPanel({
  projectId,
  projectName,
  participants,
  comments,
  stageId,
  highlightId,
}: {
  projectId: string
  projectName: string
  participants: DemandPilotParticipant[]
  comments: DemandPilotComment[]
  stageId?: StageId
  highlightId?: string | null
}) {
  const scoped = stageId ? comments.filter((c) => c.stageId === stageId) : comments
  const roots = scoped
    .filter((c) => !c.parentId)
    .sort((a, b) => a.sortKey - b.sortKey)
  const byParent = (id: string) =>
    scoped.filter((c) => c.parentId === id).sort((a, b) => a.sortKey - b.sortKey)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {roots.length === 0 ? (
          <div className="px-0.5 pt-1 pb-2 text-[12px] leading-[18px] text-[#71717A]">
            <div className="font-medium text-[#3F3F46]">暂无留言</div>
            <div className="mt-0.5">这里是阶段留言板，团队成员都可发言或 @ 相关负责人。</div>
          </div>
        ) : (
          <ul className="pt-0.5" aria-label="阶段留言板">
            {roots.map((c, i) => (
              <Fragment key={c.id}>
                <BoardPost
                  comment={c}
                  replies={byParent(c.id)}
                  projectId={projectId}
                  projectName={projectName}
                  participants={participants}
                  stageId={stageId}
                  highlightId={highlightId}
                  isLast={i === roots.length - 1}
                />
              </Fragment>
            ))}
          </ul>
        )}
      </div>
      {isProjectEnded(projectId) ? null : (
        <div className="mt-2 shrink-0 border-t border-[#E4E4E7] pt-2">
          <CommentComposer
            projectId={projectId}
            projectName={projectName}
            participants={participants}
            stageId={stageId}
          />
        </div>
      )}
    </div>
  )
}
