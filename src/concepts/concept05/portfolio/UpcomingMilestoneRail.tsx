import { PROJECTS } from '@/data/projects'
import type { StageId } from '@/data/types'
import { PROTOTYPE_TODAY, cn } from '@/lib/utils'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'

type Mark = {
  id: string
  projectId: string
  projectName: string
  title: string
  stageId?: StageId
  date: Date
  leftPct: number
  lane: number
}

const LANE_COUNT = 3
/** Approximate label footprint as % of the 30-day axis — used for collision packing. */
const LABEL_SPAN_PCT = 14

function buildMarks(start: Date, end: Date): Mark[] {
  const span = end.getTime() - start.getTime()
  const raw: Omit<Mark, 'lane'>[] = []

  for (const p of PROJECTS) {
    for (const m of p.milestones) {
      const date = new Date(`${m.date}T00:00:00`)
      if (date < start || date > end) continue
      raw.push({
        id: m.id,
        projectId: p.id,
        projectName: p.name,
        title: m.title,
        stageId: m.stageId,
        date,
        leftPct: ((date.getTime() - start.getTime()) / span) * 100,
      })
    }
  }

  raw.sort((a, b) => a.date.getTime() - b.date.getTime() || a.title.localeCompare(b.title, 'zh'))

  const laneEnds = Array.from({ length: LANE_COUNT }, () => -Infinity)

  return raw.map((m) => {
    let lane = 0
    let placed = false
    for (let i = 0; i < LANE_COUNT; i++) {
      if (m.leftPct - laneEnds[i] >= LABEL_SPAN_PCT) {
        lane = i
        placed = true
        break
      }
    }
    if (!placed) {
      // Pick the lane whose previous mark ends earliest
      lane = laneEnds.indexOf(Math.min(...laneEnds))
    }
    laneEnds[lane] = m.leftPct
    return { ...m, lane }
  })
}

/** Multi-lane upcoming milestone rail — structural fix for label collision. */
export function UpcomingMilestoneRail({ fillWorkspace = false }: { fillWorkspace?: boolean } = {}) {
  const { selection, selectStage, selectProject, setView, filteredProjects } = useConcept05()
  const visibleIds = new Set(filteredProjects.map((p) => p.id))

  const start = new Date(PROTOTYPE_TODAY)
  start.setHours(0, 0, 0, 0)
  const end = new Date(PROTOTYPE_TODAY)
  end.setDate(end.getDate() + 30)

  const marks = buildMarks(start, end).filter((m) => visibleIds.has(m.projectId))
  const selectedId = selection?.projectId
  const hasSelection = !!selectedId
  const span = end.getTime() - start.getTime()

  const ticks = [0, 3, 6, 9, 13, 17, 21, 26, 30].map((offset) => {
    const d = new Date(PROTOTYPE_TODAY)
    d.setDate(d.getDate() + offset)
    return {
      key: offset,
      label: offset === 0 ? 'Today' : `${d.getMonth() + 1}/${String(d.getDate()).padStart(2, '0')}`,
      left: ((d.getTime() - start.getTime()) / span) * 100,
    }
  })

  function onMilestoneClick(m: Mark) {
    if (m.stageId) selectStage(m.projectId, m.stageId)
    else selectProject(m.projectId)
    setView('lifecycle')
  }

  const lanes = Array.from({ length: LANE_COUNT }, (_, i) => marks.filter((m) => m.lane === i))

  return (
    <section
      className={cn(
        'bg-card px-6 py-3',
        fillWorkspace ? 'flex min-h-0 flex-1 flex-col' : 'shrink-0 border-t border-border',
      )}
      aria-label="近期关键节点"
      style={fillWorkspace ? undefined : { minHeight: 168 }}
    >
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-[12px] font-semibold tracking-wide">近期节点</h2>
        <span className="text-[11px] text-muted-foreground">未来 30 天 →</span>
      </div>

      <div className="overflow-x-auto">
        <div className="relative min-w-[1280px]">
          <div className="relative mb-1 h-5">
            {ticks.map((t) => (
              <div
                key={t.key}
                className="absolute top-0 -translate-x-1/2 text-[11px] tabular-nums text-muted-foreground"
                style={{ left: `${t.left}%` }}
              >
                {t.label}
              </div>
            ))}
          </div>

          <div className="relative border-t border-border pt-1">
            {lanes.map((laneMarks, laneIdx) => (
              <div key={laneIdx} className="relative h-[44px] border-b border-border/50 last:border-b-0">
                {ticks.map((t) => (
                  <div
                    key={`g-${laneIdx}-${t.key}`}
                    className="absolute top-0 bottom-0 w-px bg-border/40"
                    style={{ left: `${t.left}%` }}
                    aria-hidden
                  />
                ))}

                {laneMarks.map((m) => {
                  const related = selectedId === m.projectId
                  const dimmed = hasSelection && !related
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onMilestoneClick(m)}
                      className={cn(
                        'absolute top-1 z-[1] w-[128px] -translate-x-1/2 overflow-hidden text-left',
                        dimmed && 'opacity-25',
                        related && 'z-[2]',
                      )}
                      style={{ left: `${m.leftPct}%` }}
                      title={`${m.title} · ${m.projectName}`}
                    >
                      <span className="flex items-start gap-1.5">
                        <span
                          className={cn(
                            'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                            related ? 'bg-[#181818]' : 'bg-[#6f7175]',
                          )}
                        />
                        <span className="min-w-0">
                          <span
                            className={cn(
                              'block truncate text-[12px] leading-tight',
                              related ? 'font-semibold' : 'font-medium',
                            )}
                          >
                            {m.title}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                            {m.projectName}
                          </span>
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            ))}

            {!marks.length ? (
              <div className="grid h-[88px] place-items-center text-[12px] text-muted-foreground">
                未来 30 天内无关键节点
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
