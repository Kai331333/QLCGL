import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { GitBranch, List } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import type { HomePortfolioViewId } from './HomePortfolioViews'

const VIEWS: Array<{
  id: HomePortfolioViewId
  label: string
  Icon: typeof GitBranch
}> = [
  { id: 'lifecycle', label: '项目全景', Icon: GitBranch },
  { id: 'list', label: '项目列表', Icon: List },
]

/** ReUI ButtonGroup — floating Tooltip only (delayed; no layout text). */
export function HomePortfolioViewSwitcher({
  value,
  onChange,
}: {
  value: HomePortfolioViewId
  onChange: (id: HomePortfolioViewId) => void
}) {
  return (
    <TooltipProvider delayDuration={400}>
      <ButtonGroup aria-label="项目视图切换" className="h-8 shadow-none">
        {VIEWS.map(({ id, label, Icon }) => {
          const selected = value === id
          return (
            <Tooltip key={id}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={label}
                  aria-pressed={selected}
                  onClick={() => onChange(id)}
                  className={cn(
                    'h-8 w-8 shrink-0 border-[#E4E4E7] bg-white text-[#A1A1AA] shadow-none',
                    'hover:bg-[#F4F4F5] hover:text-[#71717A]',
                    selected &&
                      'z-[1] bg-[#F4F4F5] text-[#18181B] hover:bg-[#F4F4F5] hover:text-[#18181B]',
                  )}
                >
                  <Icon size={15} aria-hidden />
                </Button>
              </TooltipTrigger>
              <TooltipContent
                side="bottom"
                sideOffset={8}
                className="rounded-md border border-[#E4E4E7] bg-white px-2 py-1 text-[12px] text-[#18181B] shadow-sm"
              >
                {label}
              </TooltipContent>
            </Tooltip>
          )
        })}
      </ButtonGroup>
    </TooltipProvider>
  )
}
