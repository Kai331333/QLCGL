import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { GitBranch, ScatterDots, GanttChart } from '@/icons/lucide'

/**
 * ReUI c-button-group-6 — Button group using icons for visual actions.
 * Source: https://reui.io/r/new-york/c-button-group-6.json
 * (IconPlaceholder → project @/icons/lucide; registry install blocked by npm DNS.)
 */
export function Pattern() {
  return (
    <ButtonGroup>
      <Button variant="outline" size="icon" aria-label="Flip horizontal">
        <GitBranch size={16} aria-hidden="true" />
      </Button>
      <Button variant="outline" size="icon" aria-label="Flip vertical">
        <ScatterDots size={16} aria-hidden="true" />
      </Button>
      <Button variant="outline" size="icon" aria-label="Rotate">
        <GanttChart size={16} aria-hidden="true" />
      </Button>
    </ButtonGroup>
  )
}
