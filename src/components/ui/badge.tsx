import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-secondary text-foreground',
        ok: 'border-transparent bg-[color-mix(in_srgb,var(--success)_12%,white)] text-success',
        watch: 'border-transparent bg-[color-mix(in_srgb,var(--warning)_12%,white)] text-warning',
        risk: 'border-transparent bg-[color-mix(in_srgb,var(--risk)_10%,white)] text-risk',
        outline: 'border-border text-muted-foreground',
        primary: 'border-transparent bg-[color-mix(in_srgb,var(--primary)_12%,white)] text-primary',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Badge({
  className,
  variant,
  ...props
}: HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
