/**
 * @reui/c-radio-group-11 — Radio group with grid layout.
 * Source: https://reui.io (new-york / c-radio-group-11)
 */
import { Field, FieldLabel, FieldTitle } from '@/components/ui/field'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { BarChart3, FileText, CheckSquare, Stamp } from '@/icons/lucide'

const items = [
  {
    title: 'Payments',
    description: 'Receive payments from your customers',
    value: 'payments',
    icon: <Stamp size={16} aria-hidden className="size-4" />,
  },
  {
    title: 'Invoices',
    description: 'Create and send invoices to your customers',
    value: 'invoices',
    icon: <FileText size={16} aria-hidden className="size-4" />,
  },
  {
    title: 'Billing',
    description: 'Manage your billing and subscriptions',
    value: 'billing',
    icon: <CheckSquare size={16} aria-hidden className="size-4" />,
  },
  {
    title: 'Reports',
    description: 'View your reports and analytics',
    value: 'reports',
    icon: <BarChart3 size={16} aria-hidden className="size-4" />,
  },
]

export function Pattern() {
  return (
    <RadioGroup defaultValue="payments" className="grid w-full max-w-xs grid-cols-2 gap-4">
      {items.map((item) => (
        <FieldLabel key={item.value} htmlFor={item.value} className="relative p-0!">
          <Field
            orientation="horizontal"
            className="border-input relative gap-3 rounded-lg border p-4 has-[[data-state=checked]]:border-primary"
          >
            <div className="absolute top-3 right-3">
              <RadioGroupItem value={item.value} id={item.value} />
            </div>
            <FieldTitle className="flex flex-col items-start gap-3">
              <div className="bg-background border-border flex shrink-0 items-center justify-center rounded-2xl border p-2 shadow-xs shadow-black/5">
                {item.icon}
              </div>
              <div className="flex flex-col items-start gap-0.5 pr-6">
                <span className="text-sm font-semibold">{item.title}</span>
                <span className="text-muted-foreground text-xs">{item.description}</span>
              </div>
            </FieldTitle>
          </Field>
        </FieldLabel>
      ))}
    </RadioGroup>
  )
}
