/**
 * @reui/c-combobox-1 — Basic combobox.
 * Source: https://reui.io/components/combobox/c-combobox-1
 */
import { useState } from 'react'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxList,
} from '@/components/ui/combobox'
import { Field, FieldLabel } from '@/components/ui/field'

const frameworks = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro']

export function Pattern() {
  const [value, setValue] = useState(frameworks[0]!)
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Framework</FieldLabel>
      <Combobox items={frameworks} value={value} onValueChange={setValue}>
        <ComboboxInput placeholder="Select a framework" aria-label="Framework" />
        <ComboboxContent>
          <ComboboxEmpty>No items found.</ComboboxEmpty>
          <ComboboxList>{(item) => item}</ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  )
}
