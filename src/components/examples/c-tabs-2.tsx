/**
 * @reui/c-tabs-2 — Tabs with line variant (registry example).
 * Source: https://reui.io/components/tabs/c-tabs-2
 * Installed target: components/examples/c-tabs-2.tsx
 *
 * Demo panels omitted here; portfolio workspace uses the same
 * Tabs + TabsList variant="line" primitive for navigation only.
 */
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function Pattern() {
  return (
    <Tabs defaultValue="account" className="w-full gap-0">
      <TabsList variant="line" className="w-full justify-start">
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}
