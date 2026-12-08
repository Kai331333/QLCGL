/**
 * @reui/c-field-2 — Field with input and textarea.
 * Source: https://reui.io/components/field/c-field-2
 */
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

export function Pattern() {
  return (
    <FieldGroup className="max-w-sm">
      <Field>
        <FieldLabel htmlFor="ticket-subject">Subject</FieldLabel>
        <Input id="ticket-subject" placeholder="I need help with…" />
        <FieldDescription>Use a clear and descriptive subject line.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="ticket-message">
          Message
          <span className="text-muted-foreground ml-auto text-xs font-normal">0/500</span>
        </FieldLabel>
        <Textarea
          id="ticket-message"
          placeholder="Tell us more about your problem…"
          className="min-h-[120px]"
        />
        <FieldDescription>
          Include any relevant details to help us resolve your issue.
        </FieldDescription>
      </Field>
    </FieldGroup>
  )
}
