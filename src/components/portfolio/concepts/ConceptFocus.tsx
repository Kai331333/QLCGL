import { MY_FOCUS_SUMMARY, MY_FOCUS_TODAY, MY_FOCUS_UPCOMING, type WorkItem } from '@/data/workItems'
import { getProject } from '@/data/projects'
import { getStage } from '@/data/stages'
import { cn } from '@/lib/utils'
import { usePortfolio } from '@/state/portfolio-context'

/** Concept 03 — personal action workspace for 协议签署负责人. */
export function ConceptFocus() {
  const { selectWorkItem, selectedWorkItemId } = usePortfolio()

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="shrink-0 border-b border-border px-6 pt-5 pb-4">
        <div className="text-[11px] text-muted-foreground">Concept 03 · 我的工作台</div>
        <h1 className="mt-0.5 text-[18px] font-semibold tracking-tight">今天需要我处理什么？</h1>
        <p className="mt-1 max-w-xl text-[12px] text-muted-foreground">
          商务中央 · 协议签署负责人。先看行动，再看临近节点——不从组合全景起笔。
        </p>
        <p className="mt-3 text-[12px] text-muted-foreground">
          <span className="text-foreground">待我处理 {MY_FOCUS_SUMMARY.mine}</span>
          <span className="mx-2 text-border">|</span>
          等待他人 {MY_FOCUS_SUMMARY.waitingOthers}
          <span className="mx-2 text-border">|</span>
          即将进入我的环节 {MY_FOCUS_SUMMARY.approaching}
          <span className="mx-2 text-border">|</span>
          本月完成 {MY_FOCUS_SUMMARY.doneThisMonth}
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        <section className="px-6 py-5">
          <h2 className="text-[13px] font-semibold tracking-wide">今天需要我处理</h2>
          <ol className="mt-3">
            {MY_FOCUS_TODAY.map((item, index) => (
              <WorkRow
                key={item.id}
                index={index + 1}
                item={item}
                selected={selectedWorkItemId === item.id}
                onSelect={() => selectWorkItem(item.id)}
              />
            ))}
          </ol>
        </section>

        <section className="border-t border-border px-6 py-5">
          <h2 className="text-[13px] font-semibold tracking-wide">接下来</h2>
          <ul className="mt-3">
            {MY_FOCUS_UPCOMING.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => selectWorkItem(item.id)}
                  className={cn(
                    'grid w-full grid-cols-[64px_1fr] gap-4 border-b border-border py-3 text-left last:border-b-0',
                    selectedWorkItemId === item.id && 'bg-[#f1f1ef]',
                  )}
                >
                  <span className="pt-0.5 text-[12px] tabular-nums text-muted-foreground">
                    {item.dateLabel}
                  </span>
                  <span>
                    <span className="block text-[13px] font-medium">
                      {item.projectName}
                      {item.action}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-muted-foreground">
                      {item.dependency}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

function WorkRow({
  index,
  item,
  selected,
  onSelect,
}: {
  index: number
  item: WorkItem
  selected: boolean
  onSelect: () => void
}) {
  const project = getProject(item.projectId)
  const stage = getStage(item.stageId)

  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          'grid w-full grid-cols-[40px_1fr] gap-3 border-b border-border py-4 text-left last:border-b-0',
          selected && 'bg-[#f1f1ef]',
        )}
      >
        <span className="pt-0.5 text-[15px] font-semibold tabular-nums text-muted-foreground">
          {String(index).padStart(2, '0')}
        </span>
        <span>
          <span className="block text-[15px] font-semibold leading-snug">{item.action}</span>
          <span className="mt-1 block text-[13px] text-foreground">{item.projectName}</span>
          <span className="mt-1.5 block text-[12px] text-muted-foreground">
            {item.why}
            <span className="mx-1.5 text-border">·</span>
            {item.deadline}
            {item.dependency ? (
              <>
                <span className="mx-1.5 text-border">·</span>
                {item.dependency}
              </>
            ) : null}
          </span>
          <span className="mt-1 block text-[11px] text-muted-foreground">
            {stage.name}
            {project ? ` · ${project.region}` : ''}
          </span>
        </span>
      </button>
    </li>
  )
}
