import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { NumberRoll } from "@/registry/motion/ui/number-roll";

export default function NumberRollDemo() {
  const [value, setValue] = React.useState(48_920);
  return (
    <div className="flex flex-col items-center gap-6">
      <NumberRoll
        value={value}
        from={0}
        format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
        locale="en-US"
        className="text-6xl font-semibold tracking-tight type-display"
      />
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setValue((v) => Math.max(0, v - 1_234))}>
          − 1,234
        </Button>
        <Button variant="outline" size="sm" onClick={() => setValue((v) => v + 987)}>
          + 987
        </Button>
        <Button variant="outline" size="sm" onClick={() => setValue(Math.round(Math.random() * 1_200_000))}>
          Random
        </Button>
      </div>
    </div>
  );
}

function Places() {
  const [value, setValue] = React.useState(999);
  return (
    <div className="flex items-center gap-4">
      <NumberRoll value={value} locale="en-US" className="font-medium text-4xl tracking-tight" />
      <Button variant="outline" size="sm" onClick={() => setValue((v) => (v === 999 ? 1_000 : 999))}>
        Toggle 999 / 1,000
      </Button>
    </div>
  );
}

function Percent() {
  const [value, setValue] = React.useState(0.124);
  return (
    <div className="flex items-center gap-4">
      <NumberRoll
        value={value}
        locale="en-US"
        format={{ style: "percent", maximumFractionDigits: 1 }}
        prefix={value >= 0 ? "+" : ""}
        className="font-medium text-2xl"
      />
      <Button variant="outline" size="sm" onClick={() => setValue(Math.random() * 0.6 - 0.2)}>
        Shuffle
      </Button>
    </div>
  );
}

export const variants = { "New places": Places, Percent };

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
