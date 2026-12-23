"use client";
/**
 * NumberTicker — counts up (or down) to a value, formatted for the locale
 * (`Intl.NumberFormat`), the width reserved from the start so nothing around it moves.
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
  // On the way, exactly as many decimals as the final value: 128,430 never passes through 63,598.954.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `format` is compared by value.
  const counting = React.useMemo(() => {
    const digits = formatter.formatToParts(value).find((part) => part.type === "fraction")?.value.length ?? 0;
    return new Intl.NumberFormat(locale, { ...format, minimumFractionDigits: digits, maximumFractionDigits: digits });
  }, [formatter, value]);
  const shown = React.useRef(from);

  const ref = useAnime<HTMLSpanElement>(
    (ctx) => {
      const out = ctx.root.querySelector<HTMLElement>("[data-value]");
      if (!out) return;
      const state = { v: shown.current };
      let last = "";
      const render = () => {
        const text = (state.v === value ? formatter : counting).format(state.v);
        shown.current = state.v;
        if (text === last) return;
        last = text;
        out.textContent = text;
      };
      const tween = ctx.animate(state, {
        v: [shown.current, value],
        duration: duration ?? ctx.roles.duration.slower * 2.6,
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
    [value, formatter, counting, duration, delay, trigger],
  );

  return (
    <span ref={ref} data-slot="number-ticker" className={cn("inline-block tabular-nums", className)} {...props}>
      <span className="sr-only">{formatter.format(value)}</span>
      {/* The final value holds the width while the figure on top of it counts. */}
      <span aria-hidden className="inline-grid *:col-start-1 *:row-start-1">
        <span className="invisible">{formatter.format(value)}</span>
        <span key={formatter.format(value)} data-value>
          {formatter.format(value)}
        </span>
      </span>
    </span>
  );
}
