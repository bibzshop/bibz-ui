"use client";
/**
 * NumberTicker — counts up (or down) to a value, formatted for the locale
 * (`Intl.NumberFormat`), with tabular figures so the width holds still.
 *
 * Props: `value`, `from` (default 0), `locale`, `format` (Intl options:
 * currency, percent, compact, decimals…), `duration` and `delay` (ms),
 * `trigger` ("view" by default). The final value is in the markup from the
 * first render; changing `value` counts from the current number.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { type Trigger, useAnime } from "@/registry/motion/lib/anime";

export interface NumberTickerProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  value: number;
  from?: number;
  locale?: string;
  format?: Intl.NumberFormatOptions;
  duration?: number;
  delay?: number;
  trigger?: Trigger;
}

export function NumberTicker({
  value,
  from = 0,
  locale,
  format,
  duration,
  delay = 0,
  trigger = "view",
  className,
  ...props
}: NumberTickerProps) {
  const formatKey = JSON.stringify(format ?? {});
  // biome-ignore lint/correctness/useExhaustiveDependencies: `format` is compared by value.
  const formatter = React.useMemo(() => new Intl.NumberFormat(locale, format), [locale, formatKey]);
  const shown = React.useRef(from);

  const ref = useAnime<HTMLSpanElement>(
    (ctx) => {
      const out = ctx.root.querySelector<HTMLElement>("[data-value]");
      if (!out) return;
      const state = { v: shown.current };
      const render = () => {
        out.textContent = formatter.format(state.v);
        shown.current = state.v;
      };
      const tween = ctx.animate(state, {
        v: [shown.current, value],
        duration: duration ?? ctx.roles.duration.slower * 4.5,
        delay,
        ease: "out(4)",
        autoplay: false,
        onRender: render,
      });
      if (!ctx.reduced) render();
      ctx.start(tween, shown.current === from ? trigger : "mount");
      return () => {
        out.textContent = formatter.format(value);
      };
    },
    [value, formatter, duration, delay, trigger],
  );

  return (
    <span ref={ref} data-slot="number-ticker" className={cn("inline-block tabular-nums", className)} {...props}>
      <span className="sr-only">{formatter.format(value)}</span>
      <span key={formatter.format(value)} data-value aria-hidden>
        {formatter.format(value)}
      </span>
    </span>
  );
}
