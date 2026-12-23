import * as React from "react";

import { MoneyField } from "@/registry/base/ui/money-field";

export default function MoneyFieldDemo() {
  const [value, setValue] = React.useState(12.5);
  return (
    <div className="grid w-full max-w-xs gap-2">
      <span className="text-sm leading-none font-medium">Monthly budget</span>
      <MoneyField label="Monthly budget" value={value} onValueChange={setValue} locale="en-US" />
      <p className="text-sm text-muted-foreground">Arrow keys step by one cent.</p>
    </div>
  );
}

export const variants = {
  Euros: () => {
    const [value, setValue] = React.useState(0.1);
    return <MoneyField label="Price" value={value} onValueChange={setValue} currency="EUR" locale="fr-FR" />;
  },
  "Zero label": () => {
    const [value, setValue] = React.useState(0);
    return <MoneyField label="Spending cap" value={value} onValueChange={setValue} zeroLabel="No cap" locale="en-US" />;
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
