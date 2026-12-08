import { STAGES } from '@/data/stages'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { isMyOwnedStage } from '@/concepts/concept05/roleJourney/stageOwnership'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'
import { cn } from '@/lib/utils'

/** Stage accumulation board — one card per project in its current stage. */
export function StageBoardView() {
  useConcept05Role()
  const { filteredProjects, selection, selectStage } = useConcept05()

  if (!filteredProjects.length) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted-foreground">
        当前筛选条件下没有项目
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto px-6 py-3">
      <div className="flex min-w-max gap-5">
        {STAGES.map((stage) => {
          const columnProjects = filteredProjects.filter((p) => p.currentStageId === stage.id)
          return (
            <section key={stage.id} className="flex w-[210px] flex-col">
              <header className="mb-2 flex items-baseline justify-between border-b border-border pb-2">
                <h3 className="text-[12px] font-semibold">
                  {stage.short}
                  {isMyOwnedStage(stage.id) ? (
                    <span className="ml-1 text-[10px] font-normal text-muted-foreground">我的环节</span>
                  ) : null}
                </h3>
                <span className="text-[11px] tabular-nums text-muted-foreground">{columnProjects.length}</span>
              </header>
              <div className="flex flex-col">
                {columnProjects.length === 0 ? (
                  <div className="py-4 text-[11px] text-muted-foreground">无项目</div>
                ) : (
                  columnProjects.map((project) => {
                    const stageData = project.stages.find((s) => s.id === project.currentStageId)
                    const selected = selection?.projectId === project.id
                    return (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => selectStage(project.id, project.currentStageId)}
                        className={cn(
                          'border-b border-border py-3 text-left',
                          selected && 'bg-[#f1f1ef]',
                        )}
                      >
                        <div className="text-[13px] font-semibold leading-snug">{project.name}</div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                          <span>{project.region}</span>
                        </div>
                        {stageData?.progressLabel ? (
                          <div className="mt-1 text-[11px] text-foreground">{stageData.progressLabel}</div>
                        ) : null}
                        <div className="mt-1 text-[11px] text-muted-foreground">
                          等待{project.pendingWith}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          停留 {project.dwellDays} 天
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
