import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { ConceptSwitcher } from './ConceptSwitcher'

export function AppShell({
  children,
  nav = 'product',
}: {
  children: ReactNode
  nav?: 'product' | 'concepts'
}) {
  return (
    <div className={nav === 'concepts' ? 'flex h-full min-h-0 min-w-0' : 'flex h-full min-w-[1100px]'}>
      {nav === 'concepts' ? <ConceptSwitcher /> : <Sidebar />}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  )
}
