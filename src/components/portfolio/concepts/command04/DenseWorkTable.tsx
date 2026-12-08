import type { WorkItem } from '@/data/workItems'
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

function shortAction(action: string) {
  return action.replace(/^确认/, '').replace(/^回应/, '').replace(/^检查/, '')
}

/** Layout B — dense work table under the timeline. */
export function DenseWorkTable() {
  const { workItems, selectedWorkItemId, selectTask, openTask, openFullFocus } = useCommand04()

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className={c04.sectionTitle}>我的工作</h2>
        <button type="button" onClick={openFullFocus} className={c04.link}>
          查看全部工作 →
        </button>
      </div>

      <div className={cn(c04.headerToContent, 'min-w-0')}>
        <div className={cn('grid grid-cols-[1.4fr_1fr_72px] gap-2 border-b pb-1.5', c04.divider, c04.label)}>
          <span>事项</span>
          <span>项目</span>
          <span className="text-right">截止</span>
        </div>
        <ul>
          {workItems.map((item) => {
            const selected = selectedWorkItemId === item.id
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => selectTask(item)}
                  onDoubleClick={() => openTask(item)}
                  className={cn(
                    'grid w-full grid-cols-[1.4fr_1fr_72px] items-center gap-2 border-b py-2.5 text-left last:border-b-0',
                    c04.divider,
                    selected && c04.selectedBg,
                  )}
                >
                  <span className={cn('truncate', c04.taskTitle)}>{shortAction(item.action)}</span>
                  <span className={cn('truncate', c04.meta)}>{item.projectName.replace(/合作项目$/, '项目')}</span>
                  <span className={cn('text-right tabular-nums', c04.metaSm)}>{deadlineShort(item)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
