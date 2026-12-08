import { Link, useParams } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { HOSPITAL_ROWS, getProject, getProjectStage } from '@/data/projects'
import { getStage } from '@/data/stages'
import type { StageId } from '@/data/types'
import { formatDeadline } from '@/lib/utils'

/** Structural stage workspace: Portfolio → Project → Stage */
export function StageWorkspacePage() {
  const { projectId = '', stageId = '' } = useParams()
  const project = getProject(projectId)
  const stage = project ? getProjectStage(project, stageId as StageId) : undefined
  const stageMeta = stageId ? getStage(stageId as StageId) : undefined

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
            <span>{stageMeta?.name || '阶段'}</span>
          </div>
          <h1 className="mt-2 text-[16px] font-semibold">阶段工作区 · {stageMeta?.name || stageId}</h1>
          {project && stage ? (
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant="default">{stage.status}</Badge>
              {stage.progressLabel ? <Badge variant="primary">{stage.progressLabel}</Badge> : null}
              <Badge variant="outline">Pending {stage.pendingWith || project.pendingWith}</Badge>
              <Badge variant="outline">
                Deadline {formatDeadline(stage.deadline || project.deadline)}
              </Badge>
            </div>
          ) : null}
        </header>

        <main className="flex-1 overflow-auto px-5 py-4">
          {!project || !stage || !stageMeta ? (
            <p className="text-sm text-muted-foreground">阶段不存在。</p>
          ) : (
            <div className="space-y-4">
              <p className="text-[13px] text-[#3d556c]">
                本页建立 Stage Workspace 路由骨架。终端验证展示医院 work objects；支付阶段展示支付周期对象。
              </p>

              {stageId === 'terminal' && project.id === 'p1' ? (
                <section className="border border-border">
                  <h2 className="border-b border-border bg-secondary px-3 py-2 text-xs font-semibold">医院明细</h2>
                  <div className="overflow-auto">
                    <table className="min-w-[900px] w-full border-collapse text-left text-[12px]">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          {['医院名称', '区域', '邮件发送', '回复状态', '材料完整性', '验证状态', '验证有效期', '当前负责人', '最后更新'].map(
                            (h) => (
                              <th key={h} className="px-3 py-2 font-medium">
                                {h}
                              </th>
                            ),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {HOSPITAL_ROWS.map((row) => (
                          <tr key={row[0]} className="border-b border-border">
                            <td className="px-3 py-2">
                              <Link
                                className="font-medium text-primary hover:underline"
                                to={`/projects/${project.id}/stages/${stageId}/objects/h-${row[0]}`}
                              >
                                {row[0]}
                              </Link>
                            </td>
                            {row.slice(1).map((cell, i) => (
                              <td key={i} className="px-3 py-2 whitespace-nowrap">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : null}

              {stageId === 'payment' && project.workObjects?.length ? (
                <section className="border border-border">
                  <h2 className="border-b border-border bg-secondary px-3 py-2 text-xs font-semibold">支付周期</h2>
                  <ul>
                    {project.workObjects
                      .filter((o) => o.type === 'payment-cycle')
                      .map((obj) => (
                        <li key={obj.id} className="flex items-center justify-between border-b border-border px-3 py-2 last:border-b-0">
                          <span className="text-[13px]">{obj.label}</span>
                          <Button asChild size="sm" variant="secondary">
                            <Link to={`/projects/${project.id}/stages/${stageId}/objects/${obj.id}`}>打开</Link>
                          </Button>
                        </li>
                      ))}
                  </ul>
                </section>
              ) : null}

              {!(stageId === 'terminal' && project.id === 'p1') && stageId !== 'payment' ? (
                <section className="border border-border px-3 py-4 text-[13px] text-muted-foreground">
                  该阶段的 work object 列表将在后续迭代补齐。可先从 Inspector 返回组合继续评估信息架构。
                </section>
              ) : null}

              <div className="flex gap-2">
                <Button asChild variant="outline">
                  <Link to={`/projects/${project.id}`}>返回项目</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/">返回项目组合</Link>
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </AppShell>
  )
}
