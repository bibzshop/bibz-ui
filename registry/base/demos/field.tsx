import { Checkbox } from "@/registry/base/ui/checkbox";
import { Combobox } from "@/registry/base/ui/combobox";
import { DatePicker } from "@/registry/base/ui/date-picker";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { RadioGroup, RadioGroupItem } from "@/registry/base/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Switch } from "@/registry/base/ui/switch";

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
          <Input
            id="field-number"
            aria-invalid
            aria-describedby="field-number-error"
            defaultValue="4242 4242"
            className="tabular-nums"
          />
          <FieldError id="field-number-error">Eight digits are missing.</FieldError>
        </Field>
        <FieldSeparator />
        <Field orientation="horizontal">
          <Checkbox id="field-save" defaultChecked aria-describedby="field-save-hint" />
          <FieldContent>
            <FieldLabel htmlFor="field-save">Save this card</FieldLabel>
            <FieldDescription id="field-save-hint">We never store the security code.</FieldDescription>
          </FieldContent>
        </Field>
      </FieldGroup>
    </FieldSet>
  );
}

const SHIPPING = [
  { value: "post", title: "Post", hint: "Tuesday to Thursday, free" },
  { value: "courier", title: "Courier", hint: "Tomorrow before noon, $12" },
];

export const variants = {
  "Side by side": () => {
    const cities = ["Berlin", "Lisbon", "Montréal", "Oslo"].map((label) => ({ value: label, label }));
    return (
      <FieldGroup className="grid w-full max-w-3xl grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-4">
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
  "Label as a card": () => (
    <FieldSet className="w-full max-w-sm">
      <FieldLegend variant="label">Shipping</FieldLegend>
      <RadioGroup defaultValue="courier" aria-label="Shipping" className="gap-2">
        {SHIPPING.map((way) => (
          <FieldLabel key={way.value} htmlFor={`ship-${way.value}`}>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldTitle>{way.title}</FieldTitle>
                <FieldDescription>{way.hint}</FieldDescription>
              </FieldContent>
              <RadioGroupItem id={`ship-${way.value}`} value={way.value} />
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
    </FieldSet>
  ),
  Settings: () => (
    <FieldGroup className="w-full max-w-md gap-5">
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor="set-digest">Weekly digest</FieldLabel>
          <FieldDescription>Monday at 8:00, in your time zone.</FieldDescription>
        </FieldContent>
        <Switch id="set-digest" defaultChecked />
      </Field>
      <FieldSeparator>Only you see this</FieldSeparator>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor="set-mentions">Mentions by email</FieldLabel>
          <FieldDescription>When you have been away for ten minutes.</FieldDescription>
        </FieldContent>
        <Switch id="set-mentions" />
      </Field>
    </FieldGroup>
  ),
};

export const props = [
  {
    name: "orientation",
    type: '"vertical" | "horizontal" | "responsive"',
    default: '"vertical"',
    description: "On Field.",
  },
];
