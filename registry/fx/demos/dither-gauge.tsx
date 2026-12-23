import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Minus, Plus } from "@/registry/core/lib/icons";
import { DitherGauge } from "@/registry/fx/ui/dither-gauge";

const BUDGET = 5000;

export default function DitherGaugeDemo() {
  const [spent, setSpent] = useState(2150);
  const change = (by: number) => setSpent((v) => Math.min(BUDGET, Math.max(0, v + by)));
  return (
    <div className="w-full max-w-md rounded-(--card-radius) border border-line bg-surface-raised p-6 shadow-(--card-shadow)">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Spent in October</p>
          <p className="mt-1 text-4xl tabular-nums type-display">${spent.toLocaleString("en-US")}</p>
        </div>
        <div className="flex gap-1.5">
          <Button size="icon-sm" variant="outline" aria-label="Spend $700 less" onClick={() => change(-700)}>
            <Minus />
          </Button>
          <Button size="icon-sm" variant="outline" aria-label="Spend $700 more" onClick={() => change(700)}>
            <Plus />
          </Button>
        </div>
      </div>
      <DitherGauge value={spent / BUDGET} label="Monthly budget" className="mt-8" />
      <p className="mt-3 text-sm text-muted-foreground tabular-nums">
        ${(BUDGET - spent).toLocaleString("en-US")} left of ${BUDGET.toLocaleString("en-US")}
      </p>
    </div>
  );
}

export const layout = "center";

export const variants = {
  "From empty to full": () => (
    <div className="flex w-full max-w-md flex-col gap-5">
      {[0.08, 0.35, 0.7, 1].map((v) => (
        <DitherGauge key={v} value={v} label={`${Math.round(v * 100)}%`} frozen />
      ))}
    </div>
  ),
  "Solid dots": () => <DitherGauge value={0.6} label="Solid" dither={false} frozen className="max-w-md" />,
};

export const props = [
  { name: "value", type: "number", description: "0–1." },
  { name: "label", type: "string", description: "What it measures (accessible name)." },
  { name: "valueText", type: "string", default: "the percentage", description: "Spoken value." },
  { name: "dither", type: "boolean", default: "true", description: "Dithered cells or solid ones." },
  { name: "frozen", type: "boolean", default: "false", description: "No glide to a new value." },
];
