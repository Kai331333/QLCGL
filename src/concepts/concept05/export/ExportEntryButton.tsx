import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Concept 05 header export entry — button only for now (no configure UI / no download).
 */
export function ExportEntryButton({
  className,
  variant = 'outline',
  size = 'sm',
}: {
  className?: string
  variant?: 'outline' | 'ghost' | 'secondary'
  size?: 'sm' | 'default'
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={cn('shrink-0', className)}
    >
      导出
    </Button>
  )
}
