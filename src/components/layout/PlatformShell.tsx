import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import brandUrl from '@/assets/dm-brand.png'
import { Concept05RoleSwitcher } from '@/concepts/concept05/roleJourney/Concept05RoleSwitcher'
import { cn } from '@/lib/utils'

const MENUS: Array<{ id: string; label: string; icon: IconName }> = [
  { id: 'todo', label: '待办管理', icon: 'todo' },
  { id: 'handbook', label: '工作手册', icon: 'book' },
  { id: 'files', label: '文件资料', icon: 'file' },
  { id: 'flow', label: '业务流程', icon: 'flow' },
  { id: 'tasks', label: '任务管理', icon: 'task' },
  { id: 'risk', label: '风险预警', icon: 'risk' },
  { id: 'reports', label: '报表管理', icon: 'chart' },
  { id: 'query', label: '业务数据查询', icon: 'search' },
  { id: 'master', label: '主数据管理', icon: 'db' },
]

type IconName = 'todo' | 'book' | 'file' | 'flow' | 'task' | 'risk' | 'chart' | 'search' | 'db' | 'compass'

/** DM 平台外框。准入罗盘与全流程管理为同级独立模块。 */
export function PlatformShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const inWorkspace = location.pathname.startsWith('/concept-05')
  const activeModule = location.pathname.startsWith('/platform/')
    ? location.pathname.split('/')[2]
    : ''

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-[#F4F6F8]">
      <header className="flex h-12 shrink-0 items-stretch bg-[#F2F7FB]">
        <img
          src={brandUrl}
          alt="DM Digital Platform"
          className="h-12 w-auto shrink-0 select-none"
          draggable={false}
        />
        <div className="flex min-w-0 flex-1 items-center justify-end gap-5 pr-5 pl-4">
          <span className="hidden items-center gap-2.5 md:inline-flex">
            <span className="inline-flex items-end gap-[3px]" aria-hidden>
              <i className="h-2.5 w-[3px] rounded-[1px] bg-[#8FCB4A]" />
              <i className="h-4 w-[3px] rounded-[1px] bg-[#3FA322]" />
              <i className="h-2.5 w-[3px] rounded-[1px] bg-[#C6E7A4]" />
            </span>
            <span className="text-[14px] font-bold tracking-tight text-[#1B7A32]">Be FIRST</span>
            <span className="text-[13px] text-[#8E969C]">Fight, Innovate, Race, Scale-up, Think</span>
          </span>
          <Concept05RoleSwitcher variant="welcome" />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-[196px] shrink-0 flex-col border-r border-[#E6E9ED] bg-white py-2">
          <nav className="flex flex-1 flex-col" aria-label="平台菜单">
            {MENUS.map((item) => (
              <MenuButton
                key={item.id}
                icon={item.icon}
                label={item.label}
                active={activeModule === item.id}
                onClick={() => navigate(`/platform/${item.id}`)}
              />
            ))}
            <MenuButton
              icon="compass"
              label="准入罗盘"
              active={activeModule === 'compass'}
              onClick={() => navigate('/platform/compass')}
            />
            <MenuButton
              icon="flow"
              label="全流程管理"
              active={inWorkspace}
              onClick={() => navigate('/concept-05')}
            />
          </nav>
        </aside>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
      </div>
    </div>
  )
}

function MenuButton({
  icon,
  label,
  active,
  onClick,
}: {
  icon: IconName
  label: string
  active?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'relative flex h-11 items-center gap-3 px-4 text-left text-[13px]',
        active
          ? 'bg-[#E6E8EB] font-medium text-[#1E3A5F]'
          : 'text-[#2C445C] hover:bg-[#F7F8FA]',
      )}
    >
      {active ? <span className="absolute top-0 bottom-0 left-0 w-[3px] bg-[#2F6FED]" /> : null}
      <NavIcon name={icon} />
      <span className="flex-1">{label}</span>
    </button>
  )
}

function NavIcon({ name }: { name: IconName }) {
  const common = { width: 18, height: 18, viewBox: '0 0 18 18', fill: 'none', 'aria-hidden': true as const }
  const stroke = {
    stroke: 'currentColor',
    strokeWidth: 1.3,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  return (
    <svg {...common} className="shrink-0 text-[#3E5870]">
      {name === 'todo' ? (
        <path {...stroke} d="M5 2.5h6.2L14.5 6V15.5H5zM11 2.6V6h3.3M7.2 9.2h4.6M7.2 12h3.2" />
      ) : null}
      {name === 'book' ? (
        <path {...stroke} d="M3.5 3.2h7.2A3 3 0 0 1 13.7 6.2V15H6.2A2.7 2.7 0 0 0 3.5 17.7zM3.5 3.2v14.5" />
      ) : null}
      {name === 'file' ? (
        <>
          <path {...stroke} d="M4.5 2.4h6l3.2 3.2V15.6H4.5z" />
          <path {...stroke} d="M10.4 2.6v3.2h3.1M7 8.2h4.2M7 11h3" />
        </>
      ) : null}
      {name === 'flow' ? (
        <>
          <circle {...stroke} cx="9" cy="4.2" r="1.7" />
          <circle {...stroke} cx="4.4" cy="13.2" r="1.7" />
          <circle {...stroke} cx="13.6" cy="13.2" r="1.7" />
          <path {...stroke} d="M8 5.8 5.4 11.4M10 5.8l2.6 5.6M6.2 13.2h5.6" />
        </>
      ) : null}
      {name === 'task' ? (
        <>
          <path {...stroke} d="M5.2 2.6h7.6v13H5.2z" />
          <path {...stroke} d="M7.2 8.2 8.5 9.5 11.2 6.8" />
        </>
      ) : null}
      {name === 'risk' ? <path {...stroke} d="M9.2 2.2 14.6 15H3.6zM9.1 7.2v3.4M9.1 12.6v.5" /> : null}
      {name === 'chart' ? <path {...stroke} d="M3.2 15h11.6M5.4 15V9.2M9 15V5.2M12.6 15V8" /> : null}
      {name === 'search' ? (
        <>
          <circle {...stroke} cx="8" cy="8" r="4.2" />
          <path {...stroke} d="M11.2 11.2 14.6 14.6M6.4 8h3.2M8 6.4v3.2" />
        </>
      ) : null}
      {name === 'db' ? (
        <path
          {...stroke}
          d="M4 5.2c0-1.3 2.2-2.2 5-2.2s5 .9 5 2.2-2.2 2.2-5 2.2-5-.9-5-2.2zM4 5.2v7.6c0 1.3 2.2 2.2 5 2.2s5-.9 5-2.2V5.2M4 9c0 1.3 2.2 2.2 5 2.2s5-.9 5-2.2"
        />
      ) : null}
      {name === 'compass' ? (
        <>
          <path {...stroke} d="M9 16.2s4.6-4.1 4.6-7.2A4.6 4.6 0 0 0 4.4 9c0 3.1 4.6 7.2 4.6 7.2z" />
          <circle {...stroke} cx="9" cy="8.8" r="1.3" />
        </>
      ) : null}
    </svg>
  )
}

const MODULE_TITLES: Record<string, string> = {
  todo: '待办管理',
  handbook: '工作手册',
  files: '文件资料',
  flow: '业务流程',
  tasks: '任务管理',
  risk: '风险预警',
  reports: '报表管理',
  query: '业务数据查询',
  master: '主数据管理',
  compass: '准入罗盘',
}

export function PlatformModulePlaceholder({ moduleId }: { moduleId: string }) {
  const title = MODULE_TITLES[moduleId] || '模块'
  return (
    <div className="flex h-full items-center justify-center bg-[#F7F8FA] p-8">
      <div className="max-w-md rounded-md border border-[#EEF1F4] bg-white px-8 py-7 text-center">
        <h1 className="text-[16px] font-semibold text-[#314155]">{title}</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#7A8B9A]">
          该菜单保留为平台原有入口。商务项目全流程请进入「全流程管理」。
        </p>
      </div>
    </div>
  )
}
