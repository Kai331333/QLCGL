import { useParams } from 'react-router-dom'
import { PlatformModulePlaceholder, PlatformShell } from '@/components/layout/PlatformShell'

export function PlatformModulePage() {
  const { moduleId = '' } = useParams()
  return (
    <PlatformShell>
      <PlatformModulePlaceholder moduleId={moduleId} />
    </PlatformShell>
  )
}
