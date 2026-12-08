import { PROJECTS } from '@/data/projects'
import { getStage } from '@/data/stages'
import { MY_FOCUS_TODAY, MY_FOCUS_UPCOMING, type WorkItem } from '@/data/workItems'
import type { Project, ProjectStage, StageId, StageStatus } from '@/data/types'
import { daysUntil, PROTOTYPE_TODAY } from '@/lib/utils'

export type Command04LayoutId = 'A' | 'B' | 'C' | 'D'

export type MilestoneMark = {
  id: string
  projectId: string
  projectName: string
  title: string
  stageId?: StageId
  date: Date
  label: string
}

const WORK_PROJECT_IDS = new Set(MY_FOCUS_TODAY.map((w) => w.projectId))

export function scorePulseProject(p: Project) {
  let score = 0
  if (WORK_PROJECT_IDS.has(p.id)) score += 100
  if (p.currentStageId === 'contract') score += 80
  if (p.currentStageId === 'approval') score += 60
  if (p.currentStageId === 'policy' && p.progress >= 40) score += 45
  const current = p.stages.find((s) => s.id === p.currentStageId)
  if (current?.status === '已退回') score += 50
  if (current && ['等待反馈', '待审批'].includes(current.status)) score += 30
  score += Math.max(0, 20 - daysUntil(p.deadline))
  return score
}

export function pickPulseProjects(projects: Project[], limit = 4) {
  return [...projects].sort((a, b) => scorePulseProject(b) - scorePulseProject(a)).slice(0, limit)
}

/** Highest-attention project for Layout C spotlight. */
export function pickPriorityProject(projects: Project[]) {
  return pickPulseProjects(projects, 1)[0] ?? null
}

export type TimelineSegment = {
  stageId: StageId
  short: string
  /** 0–100 left within Nov–Dec window */
  leftPct: number
  /** 0–100 width within Nov–Dec window */
  widthPct: number
  status: StageStatus
  isCurrent: boolean
}

export const TIMELINE_WINDOW_START = new Date('2026-11-01T00:00:00')
export const TIMELINE_WINDOW_END = new Date('2026-12-15T00:00:00')

const STAGE_ORDER: StageId[] = [
  'demand',
  'feasibility',
  'terminal',
  'policy',
  'approval',
  'contract',
  'payment',
]

function stageShort(short: string) {
  if (short === '协议签署') return '协议'
  if (short === '返利支付') return '支付'
  return short
}

function clampDate(d: Date, start = TIMELINE_WINDOW_START, end = TIMELINE_WINDOW_END) {
  if (d < start) return start
  if (d > end) return end
  return d
}

function addDays(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

function pctInWindow(d: Date) {
  const total = TIMELINE_WINDOW_END.getTime() - TIMELINE_WINDOW_START.getTime()
  return ((clampDate(d).getTime() - TIMELINE_WINDOW_START.getTime()) / total) * 100
}

/**
 * Day-based stage bars for Layout B mini Gantt (Nov 1 – Dec 15).
 * Uses dwell / deadline around today; does not alter shared project data.
 */
export function timelineSegments(project: Project): TimelineSegment[] {
  const currentIdx = STAGE_ORDER.indexOf(project.currentStageId)
  const current = project.stages.find((s) => s.id === project.currentStageId)!
  const dwell = Math.min(current.dwellDays ?? 6, 12)
  const deadline = project.deadline
    ? new Date(`${project.deadline}T00:00:00`)
    : addDays(PROTOTYPE_TODAY, 14)

  const curStart = clampDate(addDays(PROTOTYPE_TODAY, -dwell))
  const curEnd = clampDate(deadline < PROTOTYPE_TODAY ? addDays(PROTOTYPE_TODAY, 8) : deadline)

  const spans: Array<{ id: StageId; start: Date; end: Date; status: StageStatus; isCurrent: boolean }> = []

  // One prior completed stage, if any
  if (currentIdx > 0) {
    const prevId = STAGE_ORDER[currentIdx - 1]
    const prevEnd = curStart
    const prevStart = clampDate(addDays(prevEnd, -9))
    if (prevEnd > TIMELINE_WINDOW_START) {
      spans.push({
        id: prevId,
        start: prevStart,
        end: prevEnd,
        status: '已完成',
        isCurrent: false,
      })
    }
  }

  spans.push({
    id: project.currentStageId,
    start: curStart,
    end: curEnd,
    status: current.status,
    isCurrent: true,
  })

  // Up to two upcoming stages
  let cursor = curEnd
  for (let i = 1; i <= 2; i++) {
    const nextId = STAGE_ORDER[currentIdx + i]
    if (!nextId) break
    const nextStart = cursor
    const nextEnd = clampDate(addDays(nextStart, 10))
    if (nextStart >= TIMELINE_WINDOW_END) break
    spans.push({
      id: nextId,
      start: nextStart,
      end: nextEnd,
      status: '未开始',
      isCurrent: false,
    })
    cursor = nextEnd
  }

  return spans
    .map((s) => {
      const left = pctInWindow(s.start)
      const right = pctInWindow(s.end)
      return {
        stageId: s.id,
        short: stageShort(getStage(s.id).short),
        leftPct: left,
        widthPct: Math.max(right - left, 3.5),
        status: s.status,
        isCurrent: s.isCurrent,
      }
    })
    .filter((s) => s.widthPct > 0)
}

export function todayMarkerPct() {
  return pctInWindow(PROTOTYPE_TODAY)
}

export function milestonePct(date: Date) {
  if (date < TIMELINE_WINDOW_START || date > TIMELINE_WINDOW_END) return null
  return pctInWindow(date)
}

/** One short metric for homepage pulse — no long pending copy. */
export function shortStageMetric(project: Project, stage: ProjectStage) {
  if (stage.progressLabel) {
    // Prefer compact fractions like "25/37" or "60%"
    const frac = stage.progressLabel.match(/(\d+\s*\/\s*\d+)/)
    if (frac) return frac[1].replace(/\s+/g, '')
    const pct = stage.progressLabel.match(/(\d+\s*%)/)
    if (pct) return pct[1].replace(/\s+/g, '')
    if (stage.progressLabel.length <= 8) return stage.progressLabel
  }
  if (stage.status === '已退回') return '退回'
  if (['进行中', '等待反馈', '待审批'].includes(stage.status)) {
    return `${project.progress}%`
  }
  return `${project.progress}%`
}

export function nodeTone(status: StageStatus, isCurrent: boolean) {
  if (status === '已退回') return 'blocked'
  if (isCurrent || ['进行中', '等待反馈', '待审批'].includes(status)) return 'current'
  if (status === '已完成') return 'done'
  return 'todo'
}

export function nearestMilestones(limit = 4): MilestoneMark[] {
  const end = new Date(PROTOTYPE_TODAY)
  end.setDate(end.getDate() + 14)
  const marks: MilestoneMark[] = []
  for (const p of PROJECTS) {
    for (const m of p.milestones) {
      const date = new Date(`${m.date}T00:00:00`)
      if (date < PROTOTYPE_TODAY || date > end) continue
      marks.push({
        id: m.id,
        projectId: p.id,
        projectName: p.name,
        title: m.title,
        stageId: m.stageId,
        date,
        label: `${date.getMonth() + 1}/${String(date.getDate()).padStart(2, '0')}`,
      })
    }
  }
  return marks.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, limit)
}

export function prioritizeWorkItems(focusProjectId: string | null): WorkItem[] {
  if (!focusProjectId) return MY_FOCUS_TODAY
  const related = MY_FOCUS_TODAY.filter((w) => w.projectId === focusProjectId)
  const others = MY_FOCUS_TODAY.filter((w) => w.projectId !== focusProjectId)
  return [...related, ...others]
}

/** Projects whose current stage needs follow-up (退回 / 等待反馈 / 待审批). */
export function attentionProjects(projects: Project[]) {
  return projects.filter((p) => {
    const current = p.stages.find((s) => s.id === p.currentStageId)
    return current != null && ['已退回', '等待反馈', '待审批'].includes(current.status)
  })
}

export function enteringMyStageSoon(projects: Project[]) {
  return projects.filter(
    (p) =>
      p.currentStageId === 'approval' ||
      p.currentStageId === 'contract' ||
      (p.currentStageId === 'policy' && p.progress >= 40) ||
      MY_FOCUS_UPCOMING.some((u) => u.projectId === p.id),
  )
}

export { MY_FOCUS_TODAY, MY_FOCUS_UPCOMING }
