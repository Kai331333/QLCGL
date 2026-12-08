import type { Project } from '@/data/types'
import { getStage } from '@/data/stages'
import { WORKSPACE_ACTOR } from '@/data/projectWorkspace'
import { HealthBadge } from '@/components/portfolio/HealthBadge'

/** Compact project metadata strip under the slim Layout A header. */
export function ProjectContextBar({ project }: { project: Project }) {
  return (
    <div className="shrink-0 border-b border-[#E3E7EA] bg-white px-8 py-2">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] leading-5 text-[#3F3F46]">
        <span>{project.region}</span>
        <span className="text-[#D4D4D8]" aria-hidden>
          ·
        </span>
        <HealthBadge health={project.health} className="text-[12px]" />
        <span className="text-[#D4D4D8]" aria-hidden>
          ·
        </span>
        <span className="tabular-nums">{project.progress}%</span>
        <span className="text-[#D4D4D8]" aria-hidden>
          ·
        </span>
        <span>负责人 {project.owner}</span>
        <span className="mx-1 text-[#E3E7EA]" aria-hidden>
          |
        </span>
        <span>
          <span className="text-[#71717A]">当前阶段</span>{' '}
          <span className="font-medium text-[#18181B]">{getStage(project.currentStageId).name}</span>
        </span>
        <span className="text-[#D4D4D8]" aria-hidden>
          ·
        </span>
        <span>
          <span className="text-[#71717A]">我的职责</span>{' '}
          <span className="font-medium text-[#18181B]">{WORKSPACE_ACTOR.role}</span>
        </span>
      </div>
    </div>
  )
}
