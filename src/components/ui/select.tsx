import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Lightweight native select for structural filtering (shadcn-compatible API surface). */
function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-8 rounded-md border border-input bg-secondary px-2 text-[13px] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      {...props}
    />
  )
}

export { Select }
