import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { PROJECTS } from '@/data/projects'
import { getStage } from '@/data/stages'
import { UserRound } from '@/icons/lucide'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { isMyRelevantMilestone } from '@/concepts/concept05/milestoneRelation'
import { useConcept05 } from '@/concepts/concept05/Concept05Provider'
import {
  getLiveDemandActivities,
  useConcept05Projects,
} from '@/concepts/concept05/roleJourney/projectStore'
import { sharesStevenPortfolio } from '@/concepts/concept05/roleJourney/permissions'
import { cn, PROTOTYPE_TODAY } from '@/lib/utils'
import type { MilestoneMark } from '../shared'
import { LayoutADataOverview } from './LayoutADataOverview'
import { DemandOwnerEmptyBottom } from './DemandOwnerEmptyState'
import { useLayoutA } from './LayoutAContext'
import { a04 } from './tokens'

type ActivityCard = {
  id: string
  projectId: string
  projectName: string
  title: string
  meta: string
  stageLabel?: string
}

const CARD_W = 198
const GAP = 12
const REVEAL_DELAY_MS = 180

type UpcomingCard = MilestoneMark & { mine: boolean; stageLabel?: string }

function allMilestones(): UpcomingCard[] {
  const marks: UpcomingCard[] = []
  for (const p of PROJECTS) {
    for (const m of p.milestones) {
      const date = new Date(`${m.date}T00:00:00`)
      marks.push({
        id: m.id,
        projectId: p.id,
        projectName: p.name,
        title: m.title,
        stageId: m.stageId,
        date,
        label: `${date.getMonth() + 1}/${String(date.getDate()).padStart(2, '0')}`,
        mine: isMyRelevantMilestone(p, m),
        stageLabel: m.stageId ? getStage(m.stageId).short : undefined,
      })
    }
  }
  return marks.sort((a, b) => a.date.getTime() - b.date.getTime())
}

function rangeLabel(items: UpcomingCard[]) {
  if (!items.length) return ''
  return `${items[0].label} – ${items[items.length - 1].label}`
}

function cardInView(track: HTMLElement, card: HTMLElement) {
  const t = track.getBoundingClientRect()
  const c = card.getBoundingClientRect()
  return c.left >= t.left - 2 && c.right <= t.right + 2
}

function relationKey(rel: { projectId: string; stageId?: string; milestoneId: string } | null) {
  if (!rel) return ''
  return `${rel.projectId}|${rel.stageId ?? ''}|${rel.milestoneId}`
}

type BottomMode = 'milestones' | 'overview'

function BottomSectionSwitcher({
  value,
  onChange,
  primaryLabel = '近期节点',
}: {
  value: BottomMode
  onChange: (v: BottomMode) => void
  primaryLabel?: string
}) {
  const options: Array<{ id: BottomMode; label: string }> = [
    { id: 'milestones', label: primaryLabel },
    { id: 'overview', label: '数据概览' },
  ]
  return (
    <div
      className="inline-flex shrink-0 rounded-md border border-[#E4E4E7] bg-[#F4F4F5] p-0.5"
      role="tablist"
      aria-label="底部内容切换"
    >
      {options.map((opt) => {
        const active = value === opt.id
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'h-7 rounded px-2.5 text-[12px] transition-colors duration-150',
              active
                ? 'bg-white font-medium text-[#18181B] shadow-[0_1px_2px_rgba(24,24,27,0.06)]'
                : 'font-normal text-[#71717A] hover:text-[#18181B]',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

/** Bottom section: Milestone Carousel (default) or Data Overview. */
export function LayoutAUpcoming() {
  const navigate = useNavigate()
  const { projects } = useConcept05()
  const liveProjects = useConcept05Projects()
  const demandEmpty = sharesStevenPortfolio() && projects.length === 0
  const tingActivityMode = sharesStevenPortfolio() && !demandEmpty
  const all = useMemo(() => allMilestones(), [])
  const activityCards = useMemo((): ActivityCard[] => {
    if (!tingActivityMode) return []
    const cards: ActivityCard[] = []
    for (const p of projects) {
      const live = getLiveDemandActivities(p.id)
      if (live.length) {
        for (const a of live) {
          cards.push({
            id: a.id,
            projectId: p.id,
            projectName: p.name,
            title: `${a.actor} ${a.action}`,
            meta: [a.timestamp, a.result].filter(Boolean).join(' · '),
            stageLabel: a.related || undefined,
          })
        }
      } else {
        for (const a of p.recentActivity.slice(0, 4)) {
          cards.push({
            id: `${p.id}-${a.title}-${a.meta}`,
            projectId: p.id,
            projectName: p.name,
            title: a.title,
            meta: a.meta,
          })
        }
      }
    }
    return cards.slice(0, 24)
  }, [tingActivityMode, projects, liveProjects])
  const [mode, setMode] = useState<BottomMode>('milestones')
  const {
    openMilestone,
    selectedMilestoneId,
    drawerOpen,
    setReturnFocus,
    hoveredRelation,
    setHoveredRelation,
  } = useLayoutA()

  const trackRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const revealTimer = useRef<number | null>(null)
  const lastRevealKey = useRef('')
  const userActive = useRef(false)
  const autoScrolling = useRef(false)
  const drag = useRef<{
    active: boolean
    moved: boolean
    startX: number
    startScroll: number
  } | null>(null)
  const suppressClick = useRef(false)

  const [edges, setEdges] = useState({ left: false, right: false })

  const updateEdges = () => {
    const el = trackRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const left = el.scrollLeft > 2
    const right = el.scrollLeft < max - 2
    setEdges({ left, right })
  }

  useLayoutEffect(() => {
    const el = trackRef.current
    if (!el || !all.length) return
    const idx = all.findIndex((m) => m.date >= PROTOTYPE_TODAY)
    const target = all[idx >= 0 ? idx : 0]
    const card = cardRefs.current.get(target.id)
    if (card) {
      el.scrollLeft = Math.max(0, card.offsetLeft - 4)
    }
    updateEdges()
  }, [all])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const onScroll = () => {
      updateEdges()
      if (!autoScrolling.current) userActive.current = true
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    const ro = new ResizeObserver(updateEdges)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', onScroll)
      ro.disconnect()
    }
  }, [])

  // Auto-reveal linked milestone when hover target changes (not on every mousemove).
  useEffect(() => {
    if (revealTimer.current != null) {
      window.clearTimeout(revealTimer.current)
      revealTimer.current = null
    }

    const key = relationKey(hoveredRelation)
    if (!hoveredRelation || !key) {
      lastRevealKey.current = ''
      return
    }
    if (key === lastRevealKey.current) return

    const match =
      all.find(
        (m) =>
          m.id === hoveredRelation.milestoneId ||
          (m.projectId === hoveredRelation.projectId &&
            !!hoveredRelation.stageId &&
            m.stageId === hoveredRelation.stageId),
      ) ?? null

    if (!match) return

    revealTimer.current = window.setTimeout(() => {
      revealTimer.current = null
      if (userActive.current || drag.current?.active) return
      const track = trackRef.current
      const card = cardRefs.current.get(match.id)
      if (!track || !card) return
      lastRevealKey.current = key
      if (cardInView(track, card)) return
      autoScrolling.current = true
      track.scrollTo({ left: Math.max(0, card.offsetLeft - 4), behavior: 'smooth' })
      window.setTimeout(() => {
        autoScrolling.current = false
        updateEdges()
      }, 420)
    }, REVEAL_DELAY_MS)

    return () => {
      if (revealTimer.current != null) {
        window.clearTimeout(revealTimer.current)
        revealTimer.current = null
      }
    }
  }, [hoveredRelation, all])

  // Reset user-active flag when hover target changes so a later target can still reveal.
  useEffect(() => {
    userActive.current = false
  }, [hoveredRelation?.projectId, hoveredRelation?.stageId, hoveredRelation?.milestoneId])

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const el = trackRef.current
    if (!el) return
    drag.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startScroll: el.scrollLeft,
    }
    el.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const el = trackRef.current
    if (!d?.active || !el) return
    const delta = e.clientX - d.startX
    if (!d.moved && Math.abs(delta) < 6) return
    d.moved = true
    userActive.current = true
    suppressClick.current = true
    el.scrollLeft = d.startScroll - delta
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = trackRef.current
    if (drag.current?.active && el?.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId)
    }
    const moved = drag.current?.moved
    drag.current = null
    if (moved) {
      window.setTimeout(() => {
        suppressClick.current = false
      }, 0)
    }
  }

  if (demandEmpty) {
    return <DemandOwnerEmptyBottom />
  }

  return (
    <TooltipProvider delayDuration={200} skipDelayDuration={80}>
      <section className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {mode === 'milestones' ? (
              <>
                <h2 className={a04.sectionTitle}>
                  {tingActivityMode ? '最近动态' : '接下来 14 天'}
                </h2>
                {!tingActivityMode && all.length ? (
                  <p className={cn('mt-0.5 tabular-nums', a04.metaSm)}>{rangeLabel(all)}</p>
                ) : null}
              </>
            ) : (
              <h2 className={a04.sectionTitle}>数据概览</h2>
            )}
          </div>
          <BottomSectionSwitcher
            value={mode}
            onChange={setMode}
            primaryLabel={tingActivityMode ? '最近动态' : '近期节点'}
          />
        </div>

        {/* Ting: activity feed from real project events (same bottom container). */}
        {tingActivityMode ? (
          <div className={cn('relative mt-3 min-w-0', mode !== 'milestones' && 'hidden')}>
            {!activityCards.length ? (
              <div className={cn('py-6 text-center', a04.meta)}>暂无动态</div>
            ) : (
              <div
                className={cn(
                  'flex touch-pan-x overflow-x-auto overflow-y-hidden pb-0.5',
                  'snap-x snap-proximity',
                  '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                )}
                style={{ gap: GAP }}
                aria-label="最近动态横向列表"
              >
                {activityCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => navigate(`/concept-05/projects/${card.projectId}`)}
                    className={cn(
                      'flex shrink-0 snap-start flex-col rounded-lg border border-[#E4E4E7] bg-white p-3 text-left transition-all duration-150',
                      'hover:border-[#D4D4D8] hover:bg-[#FAFAFA] hover:shadow-[0_1px_2px_rgba(24,24,27,0.04)]',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]/20',
                    )}
                    style={{ width: CARD_W, minWidth: CARD_W, minHeight: 88 }}
                  >
                    <span className={cn('tabular-nums', a04.metaSm)}>{card.meta || '—'}</span>
                    <span className="mt-1.5 line-clamp-2 text-[13px] font-medium leading-5 tracking-[-0.01em] text-[#18181B]">
                      {card.title}
                    </span>
                    <span className={cn('mt-0.5 truncate', a04.meta)}>{card.projectName}</span>
                    {card.stageLabel ? (
                      <span className={cn('mt-0.5 truncate', a04.metaSm)}>{card.stageLabel}</span>
                    ) : null}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* Keep carousel mounted so scroll/hover state survives mode switches. */}
        <div
          className={cn(
            'relative mt-3 min-w-0',
            (mode !== 'milestones' || tingActivityMode) && 'hidden',
          )}
        >
          {!all.length ? (
            <div className={cn('py-6 text-center', a04.meta)}>暂无里程碑</div>
          ) : (
            <>
              <div
                ref={trackRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                className={cn(
                  'flex touch-pan-x overflow-x-auto overflow-y-hidden pb-0.5',
                  'snap-x snap-proximity',
                  'cursor-grab active:cursor-grabbing',
                  '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                )}
                style={{ gap: GAP }}
                aria-label="里程碑横向列表"
              >
                {all.map((m) => {
                  const selected = drawerOpen && selectedMilestoneId === m.id
                  const hoverMatch =
                    !!hoveredRelation &&
                    (hoveredRelation.milestoneId === m.id ||
                      (hoveredRelation.projectId === m.projectId &&
                        !!hoveredRelation.stageId &&
                        hoveredRelation.stageId === m.stageId))

                  return (
                    <button
                      key={m.id}
                      type="button"
                      ref={(node) => {
                        if (node) cardRefs.current.set(m.id, node)
                        else cardRefs.current.delete(m.id)
                      }}
                      data-milestone-id={m.id}
                      onClick={(e) => {
                        if (suppressClick.current) {
                          e.preventDefault()
                          e.stopPropagation()
                          return
                        }
                        setReturnFocus(e.currentTarget)
                        openMilestone(m)
                      }}
                      onMouseEnter={() =>
                        setHoveredRelation({
                          projectId: m.projectId,
                          stageId: m.stageId,
                          milestoneId: m.id,
                        })
                      }
                      onMouseLeave={() => setHoveredRelation(null)}
                      className={cn(
                        'flex shrink-0 snap-start flex-col rounded-lg border border-[#E4E4E7] bg-white p-3 text-left transition-all duration-150',
                        'hover:border-[#D4D4D8] hover:bg-[#FAFAFA] hover:shadow-[0_1px_2px_rgba(24,24,27,0.04)]',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]/20',
                        selected && 'border-[#D4D4D8] bg-[#F4F4F5]',
                        hoverMatch && 'border-[#18181B]/35 bg-[#F4F4F5]',
                      )}
                      style={{ width: CARD_W, minWidth: CARD_W, minHeight: 88 }}
                    >
                      <div className="flex items-center gap-1">
                        <span className={cn('tabular-nums', a04.metaSm)}>{m.label}</span>
                        {m.mine ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="inline-flex text-[#71717A]">
                                <UserRound size={11} aria-hidden />
                                <span className="sr-only">与我的工作相关</span>
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-[11px]">
                              与我的工作相关
                            </TooltipContent>
                          </Tooltip>
                        ) : null}
                      </div>
                      <span className="mt-1.5 line-clamp-2 text-[13px] font-medium leading-5 tracking-[-0.01em] text-[#18181B]">
                        {m.title}
                      </span>
                      <span className={cn('mt-0.5 truncate', a04.meta)}>{m.projectName}</span>
                      {m.stageLabel ? (
                        <span className={cn('mt-0.5 truncate', a04.metaSm)}>{m.stageLabel}</span>
                      ) : null}
                    </button>
                  )
                })}
              </div>

              <div
                aria-hidden
                className={cn(
                  'pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#F7F7F8] to-transparent transition-opacity duration-150',
                  edges.left ? 'opacity-100' : 'opacity-0',
                )}
              />
              <div
                aria-hidden
                className={cn(
                  'pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#F7F7F8] to-transparent transition-opacity duration-150',
                  edges.right ? 'opacity-100' : 'opacity-0',
                )}
              />
            </>
          )}
        </div>

        <div className={cn('mt-3 min-w-0', mode !== 'overview' && 'hidden')}>
          <LayoutADataOverview />
        </div>
      </section>
    </TooltipProvider>
  )
}
