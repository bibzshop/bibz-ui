import { useState } from "react";

import {
  ContextGauge,
  ContextGaugeBar,
  ContextGaugeHeader,
  ContextGaugeLegend,
  ContextGaugeRing,
  ContextGaugeValue,
  TokenMeter,
} from "@/registry/ai/ui/context-gauge";
import { Button } from "@/registry/base/ui/button";

const segments = [
  { id: "system", label: "System prompt", tokens: 8_200 },
  { id: "tools", label: "Tool definitions", tokens: 21_400 },
  { id: "messages", label: "Messages", tokens: 74_900 },
  { id: "results", label: "Tool results", tokens: 18_300 },
];

export default function ContextGaugeDemo() {
  return (
    <div className="flex w-[28rem] max-w-full flex-col gap-4">
      <ContextGauge total={200_000} segments={segments}>
        <ContextGaugeHeader />
        <ContextGaugeBar />
        <ContextGaugeLegend />
      </ContextGauge>
      <TokenMeter input={122_800} output={9_450} cached={98_000} cost={0.4182} className="border-line border-t pt-3" />
    </div>
  );
}

function Levels() {
  const [used, setUsed] = useState(90_000);
  return (
    <div className="flex w-80 max-w-full flex-col gap-3">
      <ContextGauge used={used} total={200_000} />
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setUsed((u) => Math.max(0, u - 30_000))}>
          −30k
        </Button>
        <Button size="sm" variant="outline" onClick={() => setUsed((u) => Math.min(200_000, u + 30_000))}>
          +30k
        </Button>
      </div>
    </div>
  );
}

export const variants = {
  Thresholds: () => (
    <div className="flex w-80 max-w-full flex-col gap-3">
      <ContextGauge used={40_000} total={200_000} />
      <ContextGauge used={140_000} total={200_000} />
      <ContextGauge used={186_000} total={200_000} />
    </div>
  ),
  Interactive: Levels,
  Rings: () => (
    <div className="flex items-center gap-4">
      {[48_000, 128_000, 181_000].map((used) => (
        <ContextGauge key={used} used={used} total={200_000} className="items-center">
          <ContextGaugeRing />
          <ContextGaugeValue className="text-muted-foreground text-xs" />
        </ContextGauge>
      ))}
    </div>
  ),
  Dither: () => (
    <ContextGauge used={124_000} total={200_000} className="w-80 max-w-full">
      <ContextGaugeHeader />
      <ContextGaugeBar dither />
    </ContextGauge>
  ),
  "Token meter": () => <TokenMeter input={2_450_000} output={312_000} cost={18.4} />,
};

export const props = [
  { name: "used", type: "number", description: "Tokens in context; defaults to the sum of the segments." },
  { name: "total", type: "number", description: "The context window." },
  {
    name: "segments",
    type: "{ id, label, tokens, color?, hint? }[]",
    description: "Stacked in the bar, listed by the legend.",
  },
  { name: "warnAt / dangerAt", type: "number", default: "0.6 / 0.85", description: "Ratios where the tone turns." },
  { name: "dither", type: "boolean", default: "false", description: "ContextGaugeBar: drawn with DitherGauge." },
  { name: "size / thickness", type: "number", default: "48 / 4", description: "ContextGaugeRing." },
  { name: "TokenMeter", type: "{ input?, output?, cached?, cost?, currency? }", description: "Compact usage row." },
  { name: "labels", type: "Partial<ContextGaugeLabels>", description: "label, free, unknown." },
];
