import { useLocation, useNavigate } from 'react-router-dom'
import type { HomepageConceptId } from '@/data/types'
import { usePortfolio } from '@/state/portfolio-context'
import { cn } from '@/lib/utils'
import { Concept04LayoutSwitcher } from '@/components/portfolio/concepts/command04/Concept04LayoutSwitcher'
import { Concept04RoleSwitcher } from '@/components/portfolio/concepts/command04/Concept04RoleSwitcher'
import { Concept05RoleSwitcher } from '@/concepts/concept05/roleJourney/Concept05RoleSwitcher'

const CONCEPTS: Array<{ id: HomepageConceptId; index: string; title: string; en: string }> = [
  { id: 'lifecycle', index: '01', title: '项目全景', en: 'Portfolio Lifecycle' },
  { id: 'landscape', index: '02', title: '项目地图', en: 'Project Landscape' },
  { id: 'focus', index: '03', title: '我的工作台', en: 'My Focus' },
  { id: 'command', index: '04', title: '工作总览', en: 'Command Center' },
  { id: 'workspace', index: '05', title: '全流程管理', en: 'Project Workspace' },
]

/** Prototype concept selector. Role/layout chrome is Concept 04–scoped where noted. */
export function ConceptSwitcher() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    homepageConcept,
    setHomepageConcept,
    clearSelection,
    setFocusTerritory,
    setSelectedWorkItemId,
    setCommandZone,
  } = usePortfolio()

  const inConcept05 = location.pathname.startsWith('/concept-05')
  const activeConcept: HomepageConceptId = inConcept05 ? 'workspace' : homepageConcept

  return (
    <aside className="flex w-[220px] shrink-0 flex-col border-r border-border bg-card px-3 py-4">
      <div className="mb-4 border-b border-border px-1 pb-3">
        {inConcept05 ? <Concept05RoleSwitcher /> : <Concept04RoleSwitcher />}
      </div>

      <nav className="flex flex-1 flex-col gap-1" aria-label="首页概念切换">
        {CONCEPTS.map((c) => {
          const active = activeConcept === c.id
          return (
            <div key={c.id}>
              <button
                type="button"
                onClick={() => {
                  setHomepageConcept(c.id)
                  setFocusTerritory(null)
                  setSelectedWorkItemId(null)
                  if (c.id === 'workspace') {
                    navigate('/concept-05')
                    return
                  }
                  if (c.id !== 'lifecycle' && c.id !== 'command') clearSelection()
                  if (c.id === 'command') setCommandZone('home')
                  if (location.pathname !== '/') navigate('/')
                }}
                className={cn(
                  'w-full rounded-md px-2.5 py-3 text-left transition-colors',
                  active ? 'bg-[#202020] text-white' : 'text-foreground hover:bg-secondary',
                )}
              >
                <div className={cn('text-[11px] tabular-nums', active ? 'text-white/70' : 'text-muted-foreground')}>
                  {c.index}
                </div>
                <div className="mt-0.5 text-[13px] font-semibold">{c.title}</div>
                <div className={cn('mt-0.5 text-[11px]', active ? 'text-white/65' : 'text-muted-foreground')}>
                  {c.en}
                </div>
              </button>
              {c.id === 'command' && activeConcept === 'command' ? <Concept04LayoutSwitcher /> : null}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}
