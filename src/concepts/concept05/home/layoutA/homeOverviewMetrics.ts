import { PROJECTS } from '@/data/projects'
import type { Project } from '@/data/types'
import { PROTOTYPE_TODAY } from '@/lib/utils'

export type OverviewMetricId = 'active' | 'followUp' | 'avgDwell' | 'monthNodes'

export type OverviewMetric = {
  id: OverviewMetricId
  label: string
  value: string
  /** True when delta comes from isolated Concept 05 Home demo fixtures. */
  trendIsDemo: boolean
  trendLabel: string
  spark: number[]
}

/** Concept 05 Home–only demo trend fixtures — not real analytics. */
const DEMO_TRENDS: Record<
  OverviewMetricId,
  { trendLabel: string; spark: number[] }
> = {
  active: { trendLabel: '演示趋势 · 较上期 +2', spark: [4, 5, 5, 6, 7, 8, 8] },
  followUp: { trendLabel: '演示趋势 · 较上期 -1', spark: [5, 5, 4, 4, 3, 3, 3] },
  avgDwell: { trendLabel: '演示趋势 · 较上期 -2.1 天', spark: [9, 8.5, 8, 7.5, 7, 6.5, 6] },
  monthNodes: { trendLabel: '演示趋势 · 较上期 +1', spark: [1, 1, 2, 2, 2, 3, 3] },
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function endOfDay(d: Date) {
  const x = new Date(d)
  x.setHours(23, 59, 59, 999)
  return x
}

/** Average project.dwellDays from projects that have a usable value. */
export function averageStageDwell(projects: Project[]): number | null {
  const values = projects.map((p) => p.dwellDays).filter((n) => typeof n === 'number' && n > 0)
  if (!values.length) return null
  return values.reduce((a, b) => a + b, 0) / values.length
}

/**
 * Milestones dated in the current month on/before prototype today.
 * Uses existing milestone dates only — no fabricated completions.
 */
export function completedMilestonesThisMonth(projects: Project[] = PROJECTS): number {
  const start = startOfMonth(PROTOTYPE_TODAY)
  const end = endOfDay(PROTOTYPE_TODAY)
  let count = 0
  for (const p of projects) {
    for (const m of p.milestones) {
      const d = new Date(`${m.date}T00:00:00`)
      if (d >= start && d <= end) count += 1
    }
  }
  return count
}

function followUpCount(projects: Project[]): number {
  return projects.filter((p) => {
    const current = p.stages.find((s) => s.id === p.currentStageId)
    return current != null && ['已退回', '等待反馈', '待审批'].includes(current.status)
  }).length
}

export function buildHomeOverviewMetrics(projects: Project[]): OverviewMetric[] {
  const active = projects.filter((p) => p.status === '进行中').length
  const followUp = followUpCount(projects)
  const avg = averageStageDwell(projects)
  const monthNodes = completedMilestonesThisMonth(projects)

  return [
    {
      id: 'active',
      label: '进行中项目',
      value: String(active),
      trendIsDemo: true,
      ...DEMO_TRENDS.active,
    },
    {
      id: 'followUp',
      label: '待跟进项目',
      value: String(followUp),
      trendIsDemo: true,
      ...DEMO_TRENDS.followUp,
    },
    {
      id: 'avgDwell',
      label: '平均阶段停留时间',
      value: avg == null ? '—' : `${avg.toFixed(1)} 天`,
      trendIsDemo: true,
      ...DEMO_TRENDS.avgDwell,
    },
    {
      id: 'monthNodes',
      label: '本月完成节点',
      value: String(monthNodes),
      trendIsDemo: true,
      ...DEMO_TRENDS.monthNodes,
    },
  ]
}
