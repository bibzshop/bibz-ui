import { NumberTicker } from "@/registry/motion/ui/number-ticker";

import { Replay } from "./shared/replay";

export default function NumberTickerDemo() {
  return (
    <Replay>
      <figure className="text-center">
        <p className="text-7xl type-display sm:text-9xl">
          <NumberTicker value={128_430} locale="en-US" />
        </p>
        <figcaption className="mt-3 text-muted-foreground">loaves left the ovens this year</figcaption>
      </figure>
    </Replay>
  );
}

export const variants = {
  "One figure, three countries": () => (
    <Replay>
      <dl className="grid grid-cols-[auto_auto] items-baseline gap-x-6 gap-y-3">
        {(
          [
            ["en-US", "USD"],
            ["fr-FR", "EUR"],
            ["de-CH", "CHF"],
          ] as const
        ).map(([locale, currency], i) => (
          <div key={locale} className="contents">
            <dt className="text-sm text-muted-foreground">{locale}</dt>
            <dd className="text-end text-3xl type-display">
              <NumberTicker
                value={1234567.89}
                delay={i * 120}
                locale={locale}
                format={{ style: "currency", currency }}
              />
            </dd>
          </div>
        ))}
      </dl>
    </Replay>
  ),
};

export const props = [
  { name: "value", type: "number", description: "Where it counts to. Changing it counts from the shown number." },
  { name: "from", type: "number", default: "0" },
  { name: "locale", type: "string", description: "BCP 47 tag. Default: the browser's." },
  { name: "format", type: "Intl.NumberFormatOptions", description: "Currency, percent, compact, digits…" },
  { name: "duration", type: "number", description: "ms. Default: the style's slower duration × 2.6." },
  { name: "delay", type: "number", default: "0" },
  { name: "trigger", type: '"view" | "mount"', default: '"view"' },
];
