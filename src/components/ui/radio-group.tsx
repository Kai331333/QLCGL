import {
  createContext,
  useCallback,
  useContext,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/utils'

type RadioGroupCtx = {
  name: string
  value: string
  disabled?: boolean
  onValueChange?: (value: string) => void
}

const Ctx = createContext<RadioGroupCtx | null>(null)

function useRadioGroup() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('RadioGroupItem must be used within RadioGroup')
  return ctx
}

/**
 * Lightweight radio group — ReUI / shadcn API surface without @radix-ui/react-radio-group.
 * Sets data-state for Field has-[[data-state=checked]] card styles.
 */
function RadioGroup({
  className,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  disabled,
  name,
  children,
  ...props
}: ComponentProps<'div'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  name?: string
  children?: ReactNode
}) {
  const autoName = useId()
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const controlled = valueProp !== undefined
  const current = controlled ? valueProp : uncontrolled
  const setValue = useCallback(
    (next: string) => {
      onValueChange?.(next)
      if (!controlled) setUncontrolled(next)
    },
    [controlled, onValueChange],
  )

  return (
    <Ctx.Provider
      value={{
        name: name ?? autoName,
        value: current,
        disabled,
        onValueChange: setValue,
      }}
    >
      <div
        role="radiogroup"
        data-slot="radio-group"
        data-disabled={disabled ? 'true' : undefined}
        className={cn('grid gap-2', className)}
        {...props}
      >
        {children}
      </div>
    </Ctx.Provider>
  )
}

function RadioGroupItem({
  className,
  value,
  id,
  disabled: itemDisabled,
  ...props
}: Omit<ComponentProps<'button'>, 'value' | 'type'> & {
  value: string
}) {
  const ctx = useRadioGroup()
  const checked = ctx.value === value
  const disabled = itemDisabled || ctx.disabled

  return (
    <button
      type="button"
      role="radio"
      id={id}
      data-slot="radio-group-item"
      data-state={checked ? 'checked' : 'unchecked'}
      aria-checked={checked}
      disabled={disabled}
      value={value}
      className={cn(
        'aspect-square size-4 shrink-0 rounded-full border border-[#A1A1AA] text-[#18181B] shadow-sm',
        'outline-none transition-[border-color,box-shadow,background-color] duration-150',
        '[transition-timing-function:cubic-bezier(0.23,1,0.32,1)]',
        'focus-visible:ring-2 focus-visible:ring-[#D7DCE2]',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'data-[state=checked]:border-[#18181B]',
        className,
      )}
      onClick={() => {
        if (disabled) return
        ctx.onValueChange?.(value)
      }}
      {...props}
    >
      <span
        className={cn(
          'mx-auto block size-2 rounded-full bg-[#18181B] transition-transform duration-150',
          '[transition-timing-function:cubic-bezier(0.23,1,0.32,1)]',
          checked ? 'scale-100' : 'scale-0',
        )}
        aria-hidden
      />
    </button>
  )
}

export { RadioGroup, RadioGroupItem }
