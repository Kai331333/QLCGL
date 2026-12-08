/**
 * @reui/c-tabs-1 — Basic tabs (default variant).
 * Source: https://reui.io/components/tabs/c-tabs-1
 * Uses existing Tabs primitive (default = muted segmented list).
 */
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function Pattern() {
  return (
    <Tabs defaultValue="account" className="w-full max-w-[400px]">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
      </TabsList>
      <TabsContent value="account">Account panel</TabsContent>
      <TabsContent value="password">Password panel</TabsContent>
    </Tabs>
  )
}
