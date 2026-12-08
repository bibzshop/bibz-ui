import { Checkbox } from "@/registry/base/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";

export default function FieldDemo() {
  return (
    <FieldSet className="w-full max-w-sm">
      <FieldLegend>Payment</FieldLegend>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="field-name">Name on card</FieldLabel>
          <Input id="field-name" placeholder="Leo Zerbib" />
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor="field-number">Card number</FieldLabel>
          <Input id="field-number" aria-invalid defaultValue="1234" />
          <FieldError>Enter a 16-digit card number.</FieldError>
        </Field>
        <FieldSeparator />
        <Field orientation="horizontal">
          <Checkbox id="field-save" defaultChecked />
          <FieldLabel htmlFor="field-save">Save this card</FieldLabel>
        </Field>
        <FieldDescription>We never store the security code.</FieldDescription>
      </FieldGroup>
    </FieldSet>
  );
}

export const props = [
  {
    name: "orientation",
    type: '"vertical" | "horizontal" | "responsive"',
    default: '"vertical"',
    description: "On Field.",
  },
];
