import type { Project, StageId } from '@/data/types'
import {
  axisScaleForMetric,
  metricPlotValue,
  metricValueToY,
  type DensityAxisScale,
  type DensityYMetric,
} from './densityMetrics'

export type DensityStatus = 'normal' | 'attention' | 'risk' | 'blocked'

export type DensityDot = {
  kind: 'dot'
  project: Project
  x: number
  y: number
  status: DensityStatus
  /** Raw Y-metric plot value used for placement. */
  metricValue: number
}

/** @deprecated Prefer axisScaleForMetric — kept for dwell tick compatibility. */
export const DENSITY_Y_MAX_DAYS = 28
export const DENSITY_Y_TICKS = [0, 7, 14, 21, 28] as const

/** Stable FNV-1a hash from project id. */
export function hashProjectId(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function unit01(h: number, salt: number) {
  return ((Math.imul(h ^ salt, 0x9e3779b1) >>> 0) % 10000) / 9999
}

/** Prefer current-stage dwellDays; fall back to project-level field. */
export function stageDwellDays(project: Project): number {
  const stage = project.stages.find((s) => s.id === project.currentStageId)
  const raw = stage?.dwellDays ?? project.dwellDays ?? 0
  return Math.max(0, Number(raw) || 0)
}

export function densityStatusOf(project: Project): DensityStatus {
  const current = project.stages.find((s) => s.id === project.currentStageId)
  if (current?.status === '已退回') return 'blocked'
  return 'normal'
}

/**
 * Map dwell days → pixel Y inside plot band.
 * Longer duration = higher on screen (smaller CSS y).
 */
export function dwellDaysToY(
  days: number,
  plotTop: number,
  plotHeight: number,
  maxDays = DENSITY_Y_MAX_DAYS,
): number {
  const t = Math.min(Math.max(days, 0), maxDays) / maxDays
  return plotTop + (1 - t) * plotHeight
}

/**
 * Shared plot geometry for dots, grid, reference lines, and tick labels.
 * Edge padding keeps first/last ticks (and -translate-y-1/2 labels) fully inside
 * the overflow-clipped chart body.
 */
export function plotBand(height: number) {
  const padTop = 16
  const padBottom = 16
  const plotHeight = Math.max(40, height - padTop - padBottom)
  return { plotTop: padTop, plotHeight, padTop, padBottom }
}

type Placed = {
  project: Project
  x: number
  y: number
  status: DensityStatus
  metricValue: number
}

/** Horizontal-only soft separation — Y stays at the metric value. */
function separateDotsXOnly(
  placed: Placed[],
  width: number,
  padX: number,
) {
  const minDist = 11
  const xMin = padX
  const xMax = Math.max(padX, width - padX)

  for (let iter = 0; iter < 8; iter++) {
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]
        const b = placed[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.hypot(dx, dy) || 0.01
        if (dist >= minDist) continue

        const push = ((minDist - dist) / dist) * 0.5
        const ox =
          (dx === 0 ? (i % 2 === 0 ? -1 : 1) * 4 : dx) * push
        a.x = Math.min(xMax, Math.max(xMin, a.x - ox))
        b.x = Math.min(xMax, Math.max(xMin, b.x + ox))
        // Y unchanged — preserve metric position.
        void dy
      }
    }
  }
}

/**
 * One dot per project. Y = metric value; X = deterministic jitter (+ light X de-overlap).
 */
export function layoutStageDensity(
  _stageId: StageId,
  projects: Project[],
  width: number,
  height: number,
  metric: DensityYMetric = 'dwell',
  scale?: DensityAxisScale,
  now = new Date(),
): DensityDot[] {
  if (width <= 0 || height <= 0 || projects.length === 0) return []

  const axis = scale ?? axisScaleForMetric(metric)
  const { plotTop, plotHeight } = plotBand(height)
  const padX = 8
  const usable = Math.max(16, width - padX * 2)
  const sorted = [...projects].sort((a, b) => a.id.localeCompare(b.id))

  const placed: Placed[] = []
  for (const project of sorted) {
    const value = metricPlotValue(project, metric, now)
    if (value == null) continue
    const h = hashProjectId(project.id)
    const x = padX + usable * (0.06 + unit01(h, 11) * 0.88)
    const y = metricValueToY(value, plotTop, plotHeight, axis)
    placed.push({
      project,
      x,
      y,
      status: densityStatusOf(project),
      metricValue: value,
    })
  }

  separateDotsXOnly(placed, width, padX)

  return placed.map((p) => ({
    kind: 'dot' as const,
    project: p.project,
    x: p.x,
    y: p.y,
    status: p.status,
    metricValue: p.metricValue,
  }))
}
