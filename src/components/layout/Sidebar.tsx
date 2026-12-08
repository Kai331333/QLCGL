import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  CheckSquare,
  FileText,
  FolderKanban,
  HelpCircle,
  Home,
  Hospital,
  Settings,
  Stamp,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const PRIMARY = [
  { to: '/', label: '首页', icon: Home, end: true },
  { to: '/projects', label: '项目', icon: FolderKanban },
  { to: '/tasks', label: '我的任务', icon: CheckSquare },
  { to: '/approvals', label: '审批中心', icon: Stamp },
  { to: '/hospitals', label: '医院数据库', icon: Hospital },
  { to: '/docs', label: '文档中心', icon: FileText },
  { to: '/analytics', label: '数据分析', icon: BarChart3 },
]

const FOOTER = [
  { to: '/settings', label: '设置', icon: Settings },
  { to: '/help', label: '帮助', icon: HelpCircle },
]

function NavItem({
  to,
  label,
  icon: Icon,
  end,
}: {
  to: string
  label: string
  icon: typeof Home
  end?: boolean
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-[#3d556c] hover:bg-secondary hover:text-foreground',
          isActive && 'bg-[color-mix(in_srgb,var(--primary)_12%,white)] font-semibold text-[#0f6f7d]',
        )
      }
    >
      <Icon className="h-4 w-4 shrink-0 opacity-90" />
      {label}
    </NavLink>
  )
}

/** Existing sidebar structure preserved structurally (labels + order). */
export function Sidebar() {
  return (
    <aside className="flex w-[196px] shrink-0 flex-col border-r border-border bg-card px-2.5 py-3.5">
      <div className="mb-2.5 flex items-center gap-2.5 border-b border-border px-2 pb-4">
        <div className="grid h-7 w-7 place-items-center rounded-[7px] bg-primary text-[11px] font-bold text-white">
          DM
        </div>
        <div>
          <div className="text-[13px] font-semibold leading-tight">商务项目追踪</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">End-to-End Tracking</div>
        </div>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 overflow-auto">
        {PRIMARY.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
      </nav>
      <div className="mt-2 flex flex-col gap-0.5 border-t border-border pt-2">
        {FOOTER.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
      </div>
    </aside>
  )
}
