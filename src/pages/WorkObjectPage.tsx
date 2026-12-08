import { Link, useParams } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { getProject } from '@/data/projects'
import { getStage } from '@/data/stages'
import type { StageId } from '@/data/types'

/** Structural work-object route: Portfolio → Project → Stage → Work Object */
export function WorkObjectPage() {
  const { projectId = '', stageId = '', objectId = '' } = useParams()
  const project = getProject(projectId)
  const stageMeta = stageId ? getStage(stageId as StageId) : undefined
  const known = project?.workObjects?.find((o) => o.id === objectId)
  const label = known?.label || decodeURIComponent(objectId.replace(/^h-/, ''))

  return (
    <AppShell>
      <div className="flex h-full flex-col bg-card">
        <header className="border-b border-border px-5 py-3">
          <div className="text-xs text-muted-foreground">
            <Link to="/" className="text-primary hover:underline">
              项目组合
            </Link>
            <span className="mx-1.5">/</span>
            {project ? (
              <Link to={`/projects/${project.id}`} className="text-primary hover:underline">
                {project.name}
              </Link>
            ) : (
              '项目'
            )}
            <span className="mx-1.5">/</span>
            {project && stageId ? (
              <Link to={`/projects/${project.id}/stages/${stageId}`} className="text-primary hover:underline">
                {stageMeta?.name || stageId}
              </Link>
            ) : (
              '阶段'
            )}
            <span className="mx-1.5">/</span>
            <span>{label}</span>
          </div>
          <h1 className="mt-2 text-[16px] font-semibold">{label}</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Work Object 详情页骨架。用于验证逐层下钻路径是否成立。
          </p>
        </header>
        <main className="flex-1 px-5 py-4">
          <p className="mb-4 text-[13px] text-[#3d556c]">
            示例路径已接通：项目组合 → 项目 → 阶段 → 具体业务对象（医院 / 支付周期等）。对象字段与操作区留待后续迭代。
          </p>
          <div className="flex gap-2">
            {project && stageId ? (
              <Button asChild variant="outline">
                <Link to={`/projects/${project.id}/stages/${stageId}`}>返回阶段</Link>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link to="/">返回项目组合</Link>
            </Button>
          </div>
        </main>
      </div>
    </AppShell>
  )
}
