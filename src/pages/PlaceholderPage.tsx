import { Link, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'

const TITLES: Record<string, string> = {
  '/projects': '项目',
  '/tasks': '我的任务',
  '/approvals': '审批中心',
  '/hospitals': '医院数据库',
  '/docs': '文档中心',
  '/analytics': '数据分析',
  '/settings': '设置',
  '/help': '帮助',
}

export function PlaceholderPage() {
  const { pathname } = useLocation()
  const title = TITLES[pathname] || '页面'

  return (
    <AppShell>
      <div className="grid h-full place-items-center bg-card">
        <div className="max-w-md border border-border px-8 py-7 text-center">
          <h1 className="text-[16px] font-semibold">{title}</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            本迭代仅重组 Portfolio Home 信息架构。该导航项保留用于壳层一致性，内容页尚未展开。
          </p>
          <Button asChild className="mt-4">
            <Link to="/">返回项目组合</Link>
          </Button>
        </div>
      </div>
    </AppShell>
  )
}
