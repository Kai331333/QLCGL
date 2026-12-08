import type { Project, StageId } from '@/data/types'

/**
 * DEMO-ONLY stage expected / planned durations (days).
 * Mock assumptions for Concept 05 Density Map — not business SLA.
 * Replace when real planned durations are available.
 */
export const EXPECTED_DURATION_BY_STAGE: Record<StageId, number> = {
  demand: 7,
  feasibility: 10,
  terminal: 21,
  policy: 14,
  approval: 7,
  contract: 14,
  payment: 10,
}

export type DensityYMetric = 'dwell' | 'variance' | 'deadline'

export const DENSITY_Y_METRIC_OPTIONS: Array<{
  id: DensityYMetric
  label: string
}> = [
  { id: 'dwell', label: '阶段停留时间' },
  { id: 'variance', label: '超出计划天数' },
]

export type DensityAxisScale = {
  min: number
  max: number
  ticks: number[]
  /** Optional display label per tick value (falls back to String(tick)). */
  tickLabel?: (tick: number) => string
  footerHint: string
  gutterTitle: string
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function parseISODateOnly(value: string): Date | null {
  if (!ISO_DATE.test(value)) return null
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return Number.isNaN(dt.getTime()) ? null : dt
}

function startOfLocalDay(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function daysBetween(a: Date, b: Date) {
  const ms = startOfLocalDay(b).getTime() - startOfLocalDay(a).getTime()
  return Math.round(ms / 86_400_000)
}

export function expectedDurationForStage(stageId: StageId) {
  return EXPECTED_DURATION_BY_STAGE[stageId]
}

/** Elapsed days in current stage — null when no usable duration. */
export function readElapsedDays(project: Project): number | null {
  const stage = project.stages.find((s) => s.id === project.currentStageId)
  if (stage?.dwellDays != null && Number.isFinite(stage.dwellDays)) {
    return Math.max(0, Number(stage.dwellDays))
  }
  if (project.dwellDays != null && Number.isFinite(project.dwellDays)) {
    return Math.max(0, Number(project.dwellDays))
  }
  return null
}

/** Planned allowance for current stage (demo expected-duration table). */
export function readPlannedDurationDays(project: Project): number | null {
  const planned = EXPECTED_DURATION_BY_STAGE[project.currentStageId]
  return planned != null && Number.isFinite(planned) ? planned : null
}

/**
 * Stage / project deadline as ISO date.
 * Real projects: only existing deadline fields.
 * Density demos: synthetic deadline already on the project.
 */
export function readStageDeadlineISO(project: Project): string | null {
  const stage = project.stages.find((s) => s.id === project.currentStageId)
  if (stage?.deadline && ISO_DATE.test(stage.deadline)) return stage.deadline
  if (project.deadline && ISO_DATE.test(project.deadline)) return project.deadline
  return null
}

/** daysRemaining = deadline − today (positive = future). */
export function readDaysRemaining(project: Project, now = new Date()): number | null {
  const iso = readStageDeadlineISO(project)
  if (!iso) return null
  const deadline = parseISODateOnly(iso)
  if (!deadline) return null
  return daysBetween(startOfLocalDay(now), deadline)
}

/** Plot value: higher = more overdue / urgent. */
export function urgencyDaysFromRemaining(daysRemaining: number) {
  return -daysRemaining
}

export function formatDeadlineLabel(daysRemaining: number): string {
  if (daysRemaining > 0) return `剩余 ${daysRemaining} 天`
  if (daysRemaining < 0) return `逾期 ${Math.abs(daysRemaining)} 天`
  return '今天截止'
}

export function formatDays(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

/**
 * Y-plot value for the selected metric, or null if data is missing.
 * dwell: elapsed days
 * variance: elapsed − planned (may be negative)
 * deadline: urgencyDays = −daysRemaining
 */
export function metricPlotValue(
  project: Project,
  metric: DensityYMetric,
  now = new Date(),
): number | null {
  if (metric === 'dwell') {
    return readElapsedDays(project)
  }
  if (metric === 'variance') {
    const elapsed = readElapsedDays(project)
    const planned = readPlannedDurationDays(project)
    if (elapsed == null || planned == null) return null
    return elapsed - planned
  }
  const remaining = readDaysRemaining(project, now)
  if (remaining == null) return null
  return urgencyDaysFromRemaining(remaining)
}

export function projectHasMetricData(
  project: Project,
  metric: DensityYMetric,
  now = new Date(),
): boolean {
  return metricPlotValue(project, metric, now) != null
}

export function axisScaleForMetric(metric: DensityYMetric): DensityAxisScale {
  if (metric === 'variance') {
    return {
      min: -14,
      max: 14,
      ticks: [-14, -7, 0, 7, 14],
      tickLabel: (t) => (t > 0 ? `+${t}` : String(t)),
      footerHint: '纵轴：超出计划为正，未超为负 · 0 = 等于预期',
      gutterTitle: '超出计划（天）',
    }
  }
  if (metric === 'deadline') {
    return {
      min: -21,
      max: 14,
      ticks: [-21, -14, -7, 0, 7, 14],
      tickLabel: (t) => {
        if (t === 0) return '今天截止'
        if (t > 0) return `逾期 ${t}`
        return `剩余 ${Math.abs(t)}`
      },
      footerHint: '纵轴：越靠上越紧急（逾期更高）',
      gutterTitle: '距离截止日期',
    }
  }
  return {
    min: 0,
    max: 28,
    ticks: [0, 7, 14, 21, 28],
    tickLabel: (t) => (t >= 28 ? '28+' : String(t)),
    footerHint: '纵轴：阶段停留越久越高',
    gutterTitle: '阶段停留（天）',
  }
}

/** Map metric value → pixel Y. Higher metric value → higher on screen. */
export function metricValueToY(
  value: number,
  plotTop: number,
  plotHeight: number,
  scale: DensityAxisScale,
): number {
  const clamped = Math.min(Math.max(value, scale.min), scale.max)
  const t = (clamped - scale.min) / Math.max(1e-6, scale.max - scale.min)
  return plotTop + (1 - t) * plotHeight
}

