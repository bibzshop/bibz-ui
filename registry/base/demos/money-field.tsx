import * as React from "react";

import { Field, FieldDescription, FieldTitle } from "@/registry/base/ui/field";
import { MoneyField } from "@/registry/base/ui/money-field";

export default function MoneyFieldDemo() {
  const [value, setValue] = React.useState(1240);
  return (
    <Field className="w-60">
      <FieldTitle>Monthly budget</FieldTitle>
      <MoneyField label="Monthly budget" value={value} onValueChange={setValue} step={10} locale="en-US" />
      <FieldDescription>We warn you at 80%. Arrow keys step by ten dollars.</FieldDescription>
    </Field>
  );
}

export const variants = {
  "Another currency": () => {
    const [value, setValue] = React.useState(48.9);
    return (
      <Field className="w-60">
        <FieldTitle>Prix de vente</FieldTitle>
        <MoneyField label="Prix de vente" value={value} onValueChange={setValue} currency="EUR" locale="fr-FR" />
      </Field>
    );
  },
  "Zero says something": () => {
    const [value, setValue] = React.useState(0);
    return (
      <Field className="w-60">
        <FieldTitle>Spending cap</FieldTitle>
        <MoneyField label="Spending cap" value={value} onValueChange={setValue} zeroLabel="No cap" locale="en-US" />
        <FieldDescription>Zero lets every payment through.</FieldDescription>
      </Field>
    );
  },
};

export const props = [
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  { name: "label", type: "string", description: "Required accessible name." },
  { name: "value / onValueChange", type: "number / (value: number) => void" },
  { name: "currency", type: "string", default: '"USD"' },
  { name: "locale", type: "string" },
  { name: "step", type: "number", default: "0.01" },
  { name: "min / max", type: "number" },
  { name: "zeroLabel", type: "string" },
];
