import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Command04LayoutId } from './shared'

interface Command04UiValue {
  layout: Command04LayoutId
  setLayout: (id: Command04LayoutId) => void
}

const Command04UiContext = createContext<Command04UiValue | null>(null)

/** Holds Concept 04 layout choice for sidebar switcher + page. */
export function Command04UiProvider({ children }: { children: ReactNode }) {
  const [layout, setLayout] = useState<Command04LayoutId>('A')
  const value = useMemo(() => ({ layout, setLayout }), [layout])
  return <Command04UiContext.Provider value={value}>{children}</Command04UiContext.Provider>
}

export function useCommand04Ui() {
  const ctx = useContext(Command04UiContext)
  if (!ctx) throw new Error('useCommand04Ui must be used within Command04UiProvider')
  return ctx
}

/** Safe read when provider may be absent outside portfolio home. */
export function useCommand04UiOptional() {
  return useContext(Command04UiContext)
}
