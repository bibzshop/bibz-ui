import { NumberTicker } from "@/registry/motion/ui/number-ticker";

import { Replay } from "./shared/replay";

const stats: { value: number; label: string; format?: Intl.NumberFormatOptions }[] = [
  { value: 128_430, label: "Orders this year" },
  { value: 0.9998, label: "Uptime", format: { style: "percent", minimumFractionDigits: 2 } },
  { value: 42.5, label: "Average basket", format: { style: "currency", currency: "USD" } },
];

export default function NumberTickerDemo() {
  return (
    <Replay>
      <dl className="grid w-full max-w-3xl gap-px overflow-hidden rounded-(--card-radius) border border-line bg-line shadow-(--card-shadow) sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse gap-1 bg-surface-raised p-6">
            <dt className="text-sm text-muted-foreground">{s.label}</dt>
            <dd className="text-4xl font-semibold type-display">
              <NumberTicker value={s.value} locale="en-US" format={s.format} />
            </dd>
          </div>
        ))}
      </dl>
    </Replay>
  );
}

export const variants = {
  Locales: () => (
    <Replay className="grid gap-2 text-2xl text-foreground">
      <NumberTicker value={1234567.89} locale="en-US" format={{ maximumFractionDigits: 2 }} />
      <NumberTicker value={1234567.89} locale="fr-FR" format={{ maximumFractionDigits: 2 }} />
      <NumberTicker value={1234567.89} locale="de-CH" format={{ style: "currency", currency: "CHF" }} />
    </Replay>
  ),
  Countdown: () => (
    <Replay>
      <NumberTicker locale="en-US" from={10} value={0} duration={3000} className="text-6xl font-bold text-foreground" />
    </Replay>
  ),
};

export const props = [
  { name: "value", type: "number", description: "Where it counts to. Changing it counts from the shown number." },
  { name: "from", type: "number", default: "0" },
  { name: "locale", type: "string", description: "BCP 47 tag. Default: the browser's." },
  { name: "format", type: "Intl.NumberFormatOptions", description: "Currency, percent, compact, digits…" },
  { name: "duration", type: "number", description: "ms. Default: the style's slower duration × 4.5." },
  { name: "delay", type: "number", default: "0" },
  { name: "trigger", type: '"view" | "mount"', default: '"view"' },
];
