import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Slider } from "@/registry/base/ui/slider";
import { NumberRoll } from "@/registry/motion/ui/number-roll";

const MONTHS = { monthly: 1, yearly: 10 } as const;

export default function NumberRollDemo() {
  const [seats, setSeats] = React.useState(12);
  const [term, setTerm] = React.useState<keyof typeof MONTHS>("monthly");
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-8">
      <div className="text-center">
        <NumberRoll
          value={seats * 18 * MONTHS[term]}
          from={0}
          format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          locale="en-US"
          className="text-7xl type-display sm:text-8xl"
        />
        <p className="mt-2 text-sm text-muted-foreground tabular-nums">
          {seats} seats, {term === "yearly" ? "two months offered" : "every month"}
        </p>
      </div>
      <Slider aria-label="Seats" min={1} max={120} value={[seats]} onValueChange={([next = 1]) => setSeats(next)} />
      <SegmentedControl
        label="Billing"
        value={term}
        onValueChange={setTerm}
        options={[
          { value: "monthly", label: "Monthly" },
          { value: "yearly", label: "Yearly" },
        ]}
      />
    </div>
  );
}

function Places() {
  const [value, setValue] = React.useState(999);
  return (
    <div className="flex flex-col items-center gap-5">
      <NumberRoll value={value} locale="en-US" className="text-6xl type-display" />
      <Button variant="outline" onClick={() => setValue((v) => (v === 999 ? 1_000 : 999))}>
        {value === 999 ? "One more" : "One less"}
      </Button>
    </div>
  );
}

export const variants = { "A new place": Places };

export const props = [
  { name: "value", type: "number", description: "The figure to show." },
  { name: "format", type: "Intl.NumberFormatOptions", description: "Currency, percent, compact, decimals…" },
  { name: "locale", type: "string" },
  { name: "prefix / suffix", type: "ReactNode" },
  { name: "from", type: "number", description: "Rolls from it the first time the number is shown." },
  { name: "trigger", type: '"view" | "mount"', default: '"view"' },
  { name: "duration", type: "number", description: "Roll duration, ms. Default: the style's slower duration × 1.4." },
  { name: "direction", type: '"auto" | "up" | "down"', default: '"auto"' },
];

export const layout = "center";
