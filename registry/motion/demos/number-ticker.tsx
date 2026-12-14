import { NumberTicker } from "@/registry/motion/ui/number-ticker";

import { Replay } from "./shared/replay";

const stats = [
  { value: 128400, label: "Requests a day", format: { notation: "compact" } as Intl.NumberFormatOptions },
  {
    value: 99.98,
    label: "Uptime",
    format: { style: "percent", maximumFractionDigits: 2 } as Intl.NumberFormatOptions,
    scale: 0.01,
  },
  {
    value: 4210.5,
    label: "Monthly revenue",
    format: { style: "currency", currency: "EUR" } as Intl.NumberFormatOptions,
  },
];

export default function NumberTickerDemo() {
  return (
    <Replay>
      <div className="grid w-full max-w-3xl gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-(--card-radius) border border-line bg-surface-raised p-5">
            <div className="text-sm text-muted-foreground">{s.label}</div>
            <NumberTicker
              value={s.value * (s.scale ?? 1)}
              format={s.format}
              className="mt-2 block text-3xl font-semibold tracking-tight text-foreground tabular-nums"
            />
          </div>
        ))}
      </div>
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
      <NumberTicker from={10} value={0} duration={3000} className="text-6xl font-bold text-foreground" />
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
