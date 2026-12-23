import * as React from "react";

import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldScrubArea,
} from "@/registry/base/ui/number-field";

export default function NumberFieldDemo() {
  const [value, setValue] = React.useState<number | null>(2);
  return (
    <Field className="w-56">
      <FieldLabel htmlFor="number-field-guests">Guests</FieldLabel>
      <NumberField id="number-field-guests" value={value} onValueChange={setValue} min={1} max={12} />
      <FieldDescription>Twelve at most. Children under two sleep for free.</FieldDescription>
    </Field>
  );
}

export const variants = {
  Currency: () => (
    <Field className="w-48">
      <FieldLabel htmlFor="number-field-price">Price</FieldLabel>
      <NumberField
        id="number-field-price"
        defaultValue={1499.5}
        step={0.5}
        min={0}
        locale="en-US"
        format={{ style: "currency", currency: "USD" }}
      >
        <NumberFieldGroup>
          <NumberFieldInput />
        </NumberFieldGroup>
      </NumberField>
    </Field>
  ),
  Sizes: () => (
    <div className="flex flex-wrap items-center gap-3">
      {(["sm", "default", "lg"] as const).map((size) => (
        <div key={size} className="w-32">
          <NumberField size={size} defaultValue={4} min={0} aria-label={`Copies, ${size}`} />
        </div>
      ))}
    </div>
  ),
  Percent: () => (
    <NumberField
      defaultValue={0.25}
      step={0.01}
      largeStep={0.1}
      min={0}
      max={1}
      locale="en-US"
      format={{ style: "percent" }}
      className="w-40"
    >
      <NumberFieldGroup>
        <NumberFieldDecrement />
        <NumberFieldInput aria-label="Opacity" />
        <NumberFieldIncrement />
      </NumberFieldGroup>
    </NumberField>
  ),
  "Scrub area": () => (
    <NumberField id="number-field-width" defaultValue={320} min={0} max={1280} className="w-40">
      <NumberFieldScrubArea>
        <label htmlFor="number-field-width" className="text-sm font-medium">
          Width
        </label>
      </NumberFieldScrubArea>
      <NumberFieldGroup>
        <NumberFieldInput />
      </NumberFieldGroup>
    </NumberField>
  ),
  Disabled: () => (
    <div className="w-40">
      <NumberField defaultValue={3} disabled aria-label="Quantity" />
    </div>
  ),
};

export const props = [
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  { name: "value / defaultValue", type: "number | null", description: "The value; null when the field is empty." },
  {
    name: "onValueChange",
    type: "(value: number | null) => void",
    description: "Runs as a typed number becomes valid, and on every step.",
  },
  {
    name: "min / max",
    type: "number",
    description: "Bounds, applied when the field is left; Home and End jump to them.",
  },
  { name: "step", type: "number", default: "1", description: "One arrow key or button press." },
  {
    name: "largeStep",
    type: "number",
    default: "10",
    description: "Shift with an arrow or button, Page Up and Page Down.",
  },
  { name: "smallStep", type: "number", default: "0.1", description: "Alt with an arrow key." },
  {
    name: "format",
    type: "Intl.NumberFormatOptions",
    description: "How the value shows; typing reads the same format (percents are fractions).",
  },
  { name: "locale", type: "string", description: "Locale of the format and of what is typed." },
  { name: "wheel", type: "boolean", default: "false", description: "The mouse wheel steps the value while focused." },
  { name: "disabled / readOnly / required", type: "boolean", description: "As on a native input." },
  { name: "name", type: "string", description: "Submits the bare number with a form." },
  { name: "id", type: "string", description: "The input's id, for a label." },
];

export const layout = "center";
