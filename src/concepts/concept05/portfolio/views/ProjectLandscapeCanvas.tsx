import { STAGES } from '@/data/stages'
import type { Project, StageId } from '@/data/types'
import { cn } from '@/lib/utils'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import { isMyOwnedStage } from '@/concepts/concept05/roleJourney/stageOwnership'
import { useConcept05Role } from '@/concepts/concept05/roleJourney/roleStore'

/** Deterministic compact offsets so tokens don't stack identically. */
function tokenOffset(projectId: string, index: number) {
  const seed = projectId.split('').reduce((n, c) => n + c.charCodeAt(0), 0)
  const x = 12 + ((seed * 13 + index * 37) % 58)
  const y = 18 + ((seed * 7 + index * 19) % 52)
  return { left: `${x}%`, top: `${y}%` }
}

/**
 * Shared Project Landscape canvas (Concept 02 visualization).
 * Used by Concept 02 page shell and as a Portfolio view in Concept 01 / 04.
 * Visual language must remain identical to the approved Concept 02 canvas.
 */
export function ProjectLandscapeCanvas() {
  useConcept05Role()
  const {
    filteredProjects,
    selection,
    selectProject,
    selectStage,
    focusTerritory,
    setFocusTerritory,
  } = useConcept05()

  const byStage = STAGES.map((stage) => ({
    stage,
    projects: filteredProjects.filter((p) => p.currentStageId === stage.id),
  }))

  return (
    <div className="min-h-0 flex-1 overflow-auto px-6 pb-6">
      <div className="relative min-h-[560px] border border-border bg-card">
        {/* process axis */}
        <div className="absolute top-4 right-4 left-4 flex items-center justify-between text-[10px] tracking-wide text-muted-foreground">
          <span>上游</span>
          <span className="mx-3 h-px flex-1 bg-border" />
          <span>业务流转</span>
          <span className="mx-3 h-px flex-1 bg-border" />
          <span>下游</span>
        </div>

        <div className="grid h-full min-h-[560px] grid-cols-7 pt-10">
          {byStage.map(({ stage, projects }, idx) => {
            const isMine = isMyOwnedStage(stage.id)
            const focused = focusTerritory === stage.id
            const dimmed = focusTerritory != null && !focused
            return (
              <Territory
                key={stage.id}
                stageId={stage.id}
                title={stage.short}
                count={projects.length}
                isMine={isMine}
                focused={focused}
                dimmed={dimmed}
                showEdge={idx < STAGES.length - 1}
                projects={projects}
                selectedProjectId={selection?.projectId}
                onFocus={() => setFocusTerritory(focused ? null : stage.id)}
                onSelectProject={(id) => selectProject(id)}
                onSelectStage={(id, sid) => selectStage(id, sid)}
              />
            )
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
        <span>● 进行中 / 当前节点</span>
        <span>○ 正常推进</span>
        <span>■ 退回</span>
        <span>◇ 即将进入协议签署</span>
      </div>
    </div>
  )
}

function Territory({
  stageId,
  title,
  count,
  isMine,
  focused,
  dimmed,
  showEdge,
  projects,
  selectedProjectId,
  onFocus,
  onSelectProject,
  onSelectStage,
}: {
  stageId: StageId
  title: string
  count: number
  isMine: boolean
  focused: boolean
  dimmed: boolean
  showEdge: boolean
  projects: Project[]
  selectedProjectId?: string
  onFocus: () => void
  onSelectProject: (id: string) => void
  onSelectStage: (id: string, stageId: StageId) => void
}) {
  return (
    <section
      className={cn(
        'relative border-r border-border last:border-r-0',
        isMine && 'bg-[#f1f1ef]',
        focused && 'bg-[#ececeb]',
        dimmed && 'opacity-35',
      )}
    >
      <button type="button" onClick={onFocus} className="w-full px-2 pt-2 pb-1 text-left">
        <div className="flex items-baseline justify-between gap-1">
          <h2 className="text-[12px] font-semibold">
            {title}
          </h2>
          <span className="text-[11px] tabular-nums text-muted-foreground">{count}</span>
        </div>
        {isMine ? <div className="mt-0.5 text-[10px] text-muted-foreground">我的责任区</div> : null}
      </button>

      {showEdge ? (
        <div className="pointer-events-none absolute top-1/2 right-0 z-[1] h-px w-3 translate-x-1/2 -translate-y-1/2 bg-[#bdbdb8]" />
      ) : null}

      <div className="relative h-[calc(100%-48px)] min-h-[420px]">
        {projects.map((p, i) => {
          const offset = tokenOffset(p.id, i)
          const risky = p.stages.some((s) => s.status === '已退回')
          const approachingContract =
            stageId === 'approval' || (stageId === 'policy' && p.progress >= 40)
          const selected = selectedProjectId === p.id
          return (
            <button
              key={p.id}
              type="button"
              style={{ left: offset.left, top: offset.top }}
              onClick={() => {
                onSelectProject(p.id)
                onSelectStage(p.id, p.currentStageId)
              }}
              className={cn(
                'absolute z-[2] max-w-[118px] -translate-x-1/2 -translate-y-1/2 border px-2 py-1.5 text-left transition-[outline,background-color]',
                'border-border bg-card hover:border-[#181818]',
                selected && 'border-[#181818] outline outline-1 outline-offset-1 outline-[#181818]',
                risky && 'border-[#181818] border-dashed',
              )}
              title={`${p.name} · ${p.pendingWith}`}
            >
              <div className="flex items-center gap-1 text-[11px] font-semibold leading-snug">
                <span aria-hidden>
                  {risky ? '■' : approachingContract && stageId !== 'contract' ? '◇' : '●'}
                </span>
                <span className="truncate">{p.name}</span>
              </div>
              <div className="mt-0.5 truncate text-[10px] text-muted-foreground">
                {p.region} · {p.pendingWith}
              </div>
            </button>
          )
        })}

        {projects.length === 0 ? (
          <div className="absolute inset-0 grid place-items-center text-[11px] text-muted-foreground/70">空</div>
        ) : null}
      </div>
    </section>
  )
}
