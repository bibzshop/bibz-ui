import * as React from "react";

import { Stepper } from "@/registry/base/ui/stepper";

const GUESTS = [
  { id: "adults", label: "Adults", hint: "13 and over", min: 1, max: 6 },
  { id: "children", label: "Children", hint: "2 to 12", min: 0, max: 4 },
  { id: "pets", label: "Pets", hint: "Dogs and cats", min: 0, max: 2 },
] as const;

export default function StepperDemo() {
  const [guests, setGuests] = React.useState<Record<string, number>>({ adults: 2, children: 1, pets: 0 });
  return (
    <ul className="w-full max-w-sm divide-y divide-line rounded-(--card-radius) border border-line bg-card px-4 shadow-(--card-shadow) surface-card">
      {GUESTS.map(({ id, label, hint, min, max }) => (
        <li key={id} className="flex items-center justify-between gap-4 py-3">
          <div className="grid gap-0.5">
            <span className="text-sm font-medium">{label}</span>
            <span className="text-xs text-muted-foreground">{hint}</span>
          </div>
          <Stepper
            label={label}
            value={guests[id] ?? min}
            onValueChange={(next) => setGuests((all) => ({ ...all, [id]: next }))}
            min={min}
            max={max}
          />
        </li>
      ))}
    </ul>
  );
}

export const variants = {
  "With a unit": () => {
    const [value, setValue] = React.useState(3);
    return (
      <div className="grid w-fit gap-2">
        <span className="text-sm leading-none font-medium">Parallel sessions</span>
        <Stepper label="Parallel sessions" value={value} onValueChange={setValue} min={1} max={8} unit="sessions" />
        <p className="text-sm text-muted-foreground">Between 1 and 8 at once.</p>
      </div>
    );
  },
  "Zero label": () => {
    const [value, setValue] = React.useState(0);
    return <Stepper label="Retries" value={value} onValueChange={setValue} min={0} max={5} zeroLabel="Never" />;
  },
  Decimals: () => {
    const [value, setValue] = React.useState(0.5);
    return <Stepper label="Temperature" value={value} onValueChange={setValue} min={0} max={2} step={0.1} />;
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
  { name: "min / max", type: "number" },
  { name: "step", type: "number", default: "1" },
  { name: "unit", type: "string", description: "Shown after the number." },
  { name: "zeroLabel", type: "string", description: "A word shown instead of 0." },
  { name: "locale", type: "string", description: "Number formatting; the runtime's by default." },
];
