import type { Project, ProjectHealth, ProjectStage, StageId, StageStatus } from '@/data/types'
import { STAGE_IDS } from '@/data/types'

/**
 * DEMO-ONLY synthetic projects for Concept 05 Density View scale testing.
 * Never merged into `@/data/projects` PROJECTS. Must not appear in other views.
 */
export const DENSITY_DEMO_PREFIX = 'density-demo-'

const REGIONS = ['全国', '华北', '华东', '华南'] as const
const OWNERS = ['赵晨', '王笑笑', '李敏', '张倩', '陈浩', '刘洋'] as const
const PENDING = ['中央商务', '区域商务', '法务', '财务', '外部医院'] as const
const HEALTHS: ProjectHealth[] = ['正常']

function hash(n: number) {
  let h = n >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return (h ^ (h >>> 16)) >>> 0
}

/** Skewed dwell so most stays are short; avoids flat 7-day bands. */
function syntheticDwellDays(seed: number) {
  const u = ((seed >>> 8) % 10000) / 9999
  const noise = ((seed >>> 3) % 1000) / 1000
  // Power curve → denser near 0–10 days, sparse toward 28+.
  return Math.round((Math.pow(u, 1.55) * 30 + noise * 2.4) * 10) / 10
}

function stagesFor(
  current: StageId,
  seed: number,
  dwellDays: number,
  deadline: string,
): ProjectStage[] {
  const currentIdx = STAGE_IDS.indexOf(current)
  const returned = seed % 47 === 0 && current === 'approval'
  return STAGE_IDS.map((id, idx) => {
    if (returned && id === 'approval') {
      return { id, status: '已退回' as StageStatus, dwellDays: 3 + (seed % 5) }
    }
    if (idx < currentIdx) return { id, status: '已完成' as StageStatus }
    if (idx === currentIdx) {
      return {
        id,
        status: (seed % 11 === 0 ? '等待反馈' : '进行中') as StageStatus,
        progressLabel: seed % 5 === 0 ? '推进中' : undefined,
        pendingWith: PENDING[seed % PENDING.length],
        // DEMO-only synthetic dwell / deadline — not real backend stage age.
        dwellDays,
        deadline,
      }
    }
    return { id, status: '未开始' as StageStatus }
  })
}

/** Build a fixed pool of DEMO density projects (deterministic). */
export function createDensityDemoProjects(count: number): Project[] {
  const out: Project[] = []
  for (let i = 1; i <= count; i++) {
    const seed = hash(i * 9973 + 17)
    const stageId = STAGE_IDS[seed % STAGE_IDS.length]
    const health = HEALTHS[seed % HEALTHS.length]
    const region = REGIONS[seed % REGIONS.length]
    const owner = OWNERS[seed % OWNERS.length]
    // DEMO-only synthetic duration for Y-axis scale testing.
    const dwellDays = syntheticDwellDays(seed)
    // Spread deadlines across the project year so date-range filtering is meaningful.
    const year = 2026
    const dayOfYear = seed % 365
    const deadlineDate = new Date(year, 0, 1 + dayOfYear)
    const mm = String(deadlineDate.getMonth() + 1).padStart(2, '0')
    const dd = String(deadlineDate.getDate()).padStart(2, '0')
    const deadline = `${year}-${mm}-${dd}`
    out.push({
      id: `${DENSITY_DEMO_PREFIX}${String(i).padStart(4, '0')}`,
      name: `密度示例项目 ${i}`,
      region,
      owner,
      status: '进行中',
      health,
      progress: 8 + (seed % 90),
      currentStageId: stageId,
      pendingWith: PENDING[seed % PENDING.length],
      dwellDays,
      nextStep: stageId === 'contract' ? '推进协议签署' : '继续当前阶段',
      deadline,
      updatedAt: 'DEMO',
      year,
      planStart: 0,
      planEnd: 11,
      stages: stagesFor(stageId, seed, dwellDays, deadline),
      milestones: [],
      recentActivity: [{ title: 'DEMO 示例动态', meta: '密度视图专用' }],
    })
  }
  return out
}

export function isDensityDemoProject(id: string) {
  return id.startsWith(DENSITY_DEMO_PREFIX)
}

/** Prebuilt pool — Density View only. */
export const DENSITY_DEMO_POOL = createDensityDemoProjects(500)
