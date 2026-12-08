import { getStage } from '@/data/stages'
import { ProjectLandscapeCanvas } from '@/components/portfolio/views/ProjectLandscapeCanvas'
import { usePortfolio } from '@/state/portfolio-context'

/**
 * Concept 02 — Project Landscape page shell.
 * Canvas extracted for reuse; this shell must remain visually identical.
 */
export function ConceptLandscape() {
  const { filteredProjects, focusTerritory, setFocusTerritory } = usePortfolio()

  const visible = focusTerritory
    ? filteredProjects.filter((p) => p.currentStageId === focusTerritory)
    : filteredProjects

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="shrink-0 px-6 pt-5 pb-3">
        <div className="text-[11px] text-muted-foreground">Concept 02 · 项目地图</div>
        <h1 className="mt-0.5 text-[18px] font-semibold tracking-tight">业务过程中的项目落点</h1>
        <p className="mt-1 max-w-2xl text-[12px] text-muted-foreground">
          七个阶段构成连续业务领土。项目以对象落在当前阶段领地内。点击领地聚焦，点击对象查看详情。「协议签署」为当前用户责任区。
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-muted-foreground">
          <span>可见项目 {visible.length}</span>
          {focusTerritory ? (
            <>
              <span>·</span>
              <span>聚焦：{getStage(focusTerritory).name}</span>
              <button type="button" className="underline" onClick={() => setFocusTerritory(null)}>
                清除聚焦
              </button>
            </>
          ) : (
            <span>· 点击领地或项目对象开始探索</span>
          )}
        </div>
      </header>

      <ProjectLandscapeCanvas />
    </div>
  )
}
