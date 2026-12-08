import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Check, ChevronDown } from '@/icons/lucide'
import { cn } from '@/lib/utils'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'

/**
 * Combobox aligned to ReUI c-combobox-1 / shadcn Combobox surface.
 * Lightweight controlled implementation for fixed option lists
 * (region / project type) — white trigger, clear chevron, keyboard nav.
 * Full @base-ui/react package could not be installed (registry unreachable).
 */

type ComboboxCtx = {
  open: boolean
  setOpen: (v: boolean) => void
  value: string
  setValue: (v: string) => void
  query: string
  setQuery: (v: string) => void
  items: string[]
  filtered: string[]
  highlighted: number
  setHighlighted: (i: number) => void
  listId: string
  inputId: string
  disabled?: boolean
}

const Ctx = createContext<ComboboxCtx | null>(null)

function useComboboxCtx() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('Combobox components require <Combobox> parent')
  return ctx
}

function Combobox({
  items,
  value,
  onValueChange,
  disabled,
  children,
  className,
}: {
  items: string[]
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
  children: ReactNode
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlighted, setHighlighted] = useState(0)
  const listId = useId()
  const inputId = useId()
  const rootRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || q === value.toLowerCase()) return items
    return items.filter((item) => item.toLowerCase().includes(q))
  }, [items, query, value])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  useEffect(() => {
    if (open) {
      setQuery(value)
      setHighlighted(Math.max(0, filtered.indexOf(value)))
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const setValue = useCallback(
    (v: string) => {
      onValueChange(v)
      setQuery(v)
      setOpen(false)
    },
    [onValueChange],
  )

  return (
    <Ctx.Provider
      value={{
        open,
        setOpen,
        value,
        setValue,
        query,
        setQuery,
        items,
        filtered,
        highlighted,
        setHighlighted,
        listId,
        inputId,
        disabled,
      }}
    >
      <div ref={rootRef} className={cn('relative w-full', className)} data-slot="combobox">
        {children}
      </div>
    </Ctx.Provider>
  )
}

function ComboboxInput({
  placeholder,
  className,
  'aria-label': ariaLabel,
}: {
  placeholder?: string
  className?: string
  'aria-label'?: string
}) {
  const ctx = useComboboxCtx()

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (ctx.disabled) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!ctx.open) ctx.setOpen(true)
      else ctx.setHighlighted(Math.min(ctx.highlighted + 1, ctx.filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      ctx.setHighlighted(Math.max(ctx.highlighted - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = ctx.filtered[ctx.highlighted]
      if (item) ctx.setValue(item)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      ctx.setOpen(false)
      ctx.setQuery(ctx.value)
    }
  }

  return (
    <InputGroup className={cn('w-full bg-white', className)}>
      <InputGroupInput
        id={ctx.inputId}
        role="combobox"
        aria-expanded={ctx.open}
        aria-controls={ctx.listId}
        aria-autocomplete="list"
        aria-label={ariaLabel}
        disabled={ctx.disabled}
        placeholder={placeholder}
        value={ctx.open ? ctx.query : ctx.value}
        onChange={(e) => {
          ctx.setQuery(e.target.value)
          if (!ctx.open) ctx.setOpen(true)
          ctx.setHighlighted(0)
        }}
        onFocus={() => ctx.setOpen(true)}
        onKeyDown={onKeyDown}
        className="bg-transparent text-[13px]"
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          variant="ghost"
          type="button"
          aria-label="打开选项"
          disabled={ctx.disabled}
          onClick={() => ctx.setOpen(!ctx.open)}
        >
          <ChevronDown
            size={14}
            className={cn(
              'text-muted-foreground transition-transform',
              ctx.open && 'rotate-180',
            )}
            aria-hidden
          />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

function ComboboxContent({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const ctx = useComboboxCtx()
  if (!ctx.open) return null
  return (
    <div
      data-slot="combobox-content"
      className={cn(
        'absolute top-[calc(100%+6px)] left-0 z-50 w-full min-w-[var(--anchor-width,100%)] overflow-hidden rounded-md border border-border bg-white text-foreground shadow-md',
        className,
      )}
      role="presentation"
    >
      {children}
    </div>
  )
}

function ComboboxEmpty({
  className,
  children,
}: {
  className?: string
  children?: ReactNode
}) {
  const ctx = useComboboxCtx()
  if (ctx.filtered.length > 0) return null
  return (
    <div
      data-slot="combobox-empty"
      className={cn(
        'px-2 py-2 text-center text-[12px] text-muted-foreground',
        className,
      )}
    >
      {children ?? '无匹配项'}
    </div>
  )
}

function ComboboxList({
  className,
  children,
}: {
  className?: string
  children?: (item: string) => ReactNode
}) {
  const ctx = useComboboxCtx()
  return (
    <ul
      id={ctx.listId}
      role="listbox"
      data-slot="combobox-list"
      className={cn('max-h-56 overflow-y-auto p-1', className)}
    >
      {children
        ? ctx.filtered.map((item, i) => (
            <ComboboxItem key={item} value={item} index={i}>
              {children(item)}
            </ComboboxItem>
          ))
        : null}
    </ul>
  )
}

function ComboboxItem({
  value,
  index = 0,
  children,
  className,
}: {
  value: string
  index?: number
  children?: ReactNode
  className?: string
}) {
  const ctx = useComboboxCtx()
  const selected = ctx.value === value
  const highlighted = ctx.highlighted === index

  return (
    <li
      role="option"
      aria-selected={selected}
      data-slot="combobox-item"
      data-highlighted={highlighted || undefined}
      className={cn(
        'relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-[13px] outline-none select-none',
        highlighted && 'bg-accent text-accent-foreground',
        'hover:bg-accent hover:text-accent-foreground',
        className,
      )}
      onMouseEnter={() => ctx.setHighlighted(index)}
      onMouseDown={(e) => {
        e.preventDefault()
        ctx.setValue(value)
      }}
    >
      {children ?? value}
      {selected ? (
        <Check
          size={14}
          className="absolute right-2 text-foreground"
          aria-hidden
        />
      ) : null}
    </li>
  )
}

export {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
}
