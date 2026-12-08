import { MY_FOCUS_SUMMARY, type WorkItem } from '@/data/workItems'
import { cn } from '@/lib/utils'
import { useCommand04 } from './Command04Context'
import { c04 } from './tokens'

function deadlineShort(item: WorkItem) {
  if (item.deadline.includes('今天')) return '今天'
  if (item.deadline.includes('明天')) return '明天'
  if (item.dateLabel) return item.dateLabel
  if (item.deadline.includes('本周')) return '本周'
  if (item.deadline.includes('天')) return item.deadline.replace(/^预计\s*/, '').slice(0, 8)
  return item.deadline.slice(0, 8)
}

function isWaiting(item: WorkItem) {
  return item.kind === 'waiting' || item.dependency.startsWith('等待')
}

function partitionWork(items: WorkItem[]) {
  const today = items.filter((i) => i.deadline.includes('今天') || i.deadline.includes('明天'))
  const rest = items.filter((i) => !today.includes(i))
  const waiting = rest.filter(isWaiting)
  const next = rest.filter((i) => !isWaiting(i))
  return { today, next, waiting }
}

/** Layout A action rail — grouped 今天 / 接下来 / 等待. */
export function CompactMyWork({
  className,
  showCta = true,
}: {
  className?: string
  showCta?: boolean
  pattern?: string
  editorial?: boolean
}) {
  const {
    workItems,
    focusProject,
    focusProjectId,
    selectedWorkItemId,
    selectTask,
    openTask,
    clearFocus,
    openFullFocus,
  } = useCommand04()

  const { today, next, waiting } = partitionWork(workItems)

  return (
    <section className={cn('flex min-h-0 min-w-0 flex-col', className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className={c04.sectionTitle}>我的工作</h2>
          <p className={cn('mt-1', c04.meta)}>
            待我处理 {MY_FOCUS_SUMMARY.mine}
            <span className="mx-1.5 text-[#D7DCE2]">·</span>
            等待 {MY_FOCUS_SUMMARY.waitingOthers}
          </p>
        </div>
        {showCta ? (
          <button type="button" onClick={openFullFocus} className={c04.link}>
            查看全部工作 →
          </button>
        ) : null}
      </div>

      {focusProject ? (
        <div className="mt-2 inline-flex w-fit items-center gap-2 rounded-md bg-[#F8F9FA] px-2 py-1 text-[12px] text-[#66717D]">
          <span className="text-[#9099A3]">当前查看</span>
          <span className="font-medium text-[#303741]">{focusProject.name}</span>
          <button
            type="button"
            aria-label="清除项目筛选"
            onClick={clearFocus}
            className="text-[#9099A3] hover:text-[#303741]"
          >
            ×
          </button>
        </div>
      ) : null}

      <div className={cn(c04.headerToContent, 'min-w-0 flex-1')}>
        <Group
          title="今天"
          rows={today}
          focusProjectId={focusProjectId}
          selectedWorkItemId={selectedWorkItemId}
          onSelect={selectTask}
          onAction={openTask}
        />
        <Group
          title="接下来"
          rows={next}
          focusProjectId={focusProjectId}
          selectedWorkItemId={selectedWorkItemId}
          onSelect={selectTask}
          onAction={openTask}
        />
        <Group
          title="等待"
          rows={waiting}
          focusProjectId={focusProjectId}
          selectedWorkItemId={selectedWorkItemId}
          onSelect={selectTask}
          onAction={openTask}
        />
      </div>
    </section>
  )
}

function Group({
  title,
  rows,
  focusProjectId,
  selectedWorkItemId,
  onSelect,
  onAction,
}: {
  title: string
  rows: WorkItem[]
  focusProjectId: string | null
  selectedWorkItemId: string | null
  onSelect: (item: WorkItem) => void
  onAction: (item: WorkItem) => void
}) {
  if (!rows.length) return null
  return (
    <div className="mt-4 first:mt-0">
      <div className="text-[11px] font-medium tracking-wide text-[#9099A3]">{title}</div>
      <ul className="mt-1.5">
        {rows.map((item) => {
          const dimmed = !!focusProjectId && item.projectId !== focusProjectId
          const selected = selectedWorkItemId === item.id
          return (
            <li key={item.id}>
              <div
                className={cn(
                  'group flex w-full items-start justify-between gap-3 border-b py-2 last:border-b-0',
                  c04.divider,
                  selected && c04.selectedBg,
                  dimmed && 'text-[#A5ADB7]',
                )}
              >
                <button type="button" onClick={() => onSelect(item)} className="min-w-0 flex-1 text-left">
                  <span
                    className={cn(
                      'block truncate',
                      dimmed ? 'text-[14px] font-medium text-[#A5ADB7]' : c04.taskTitle,
                    )}
                  >
                    {item.action}
                  </span>
                  <span
                    className={cn(
                      'mt-0.5 block truncate',
                      dimmed ? 'text-[12px] text-[#BCC3CB]' : c04.meta,
                    )}
                  >
                    {item.projectName}
                  </span>
                </button>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className={cn('tabular-nums', dimmed ? 'text-[12px] text-[#BCC3CB]' : c04.metaSm)}>
                    {deadlineShort(item)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAction(item)}
                    className={cn(
                      'text-[12px] text-[#66717D] underline-offset-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 hover:underline',
                      selected && 'opacity-100',
                    )}
                  >
                    处理
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
