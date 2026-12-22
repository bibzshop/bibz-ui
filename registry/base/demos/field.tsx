import { Checkbox } from "@/registry/base/ui/checkbox";
import { Combobox } from "@/registry/base/ui/combobox";
import { DatePicker } from "@/registry/base/ui/date-picker";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";

export default function FieldDemo() {
  return (
    <FieldSet className="w-full max-w-sm">
      <FieldLegend>Payment</FieldLegend>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="field-name">Name on card</FieldLabel>
          <Input id="field-name" placeholder="Ada Lovelace" />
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

export const variants = {
  "Side by side": () => {
    const cities = ["Berlin", "Lisbon", "Montréal", "Oslo"].map((label) => ({ value: label, label }));
    return (
      <FieldGroup className="grid w-full max-w-3xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field>
          <FieldLabel htmlFor="trip-name">Trip</FieldLabel>
          <Input id="trip-name" defaultValue="Spring offsite" />
        </Field>
        <Field>
          <FieldLabel htmlFor="trip-city">City</FieldLabel>
          <Combobox id="trip-city" options={cities} defaultValue="Lisbon" />
        </Field>
        <Field>
          <FieldLabel htmlFor="trip-day">Departure</FieldLabel>
          <DatePicker id="trip-day" locale="en-US" defaultValue={new Date(2027, 3, 12)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="trip-class">Class</FieldLabel>
          <Select defaultValue="standard">
            <SelectTrigger id="trip-class" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">Standard</SelectItem>
              <SelectItem value="flex">Flexible</SelectItem>
              <SelectItem value="first">First</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </FieldGroup>
    );
  },
};

export const props = [
  {
    name: "orientation",
    type: '"vertical" | "horizontal" | "responsive"',
    default: '"vertical"',
    description: "On Field.",
  },
];
