"use client";

/**
 * StatCard — a KPI on a `card`: a label, a value, a change against a previous period, a hint, and
 * room for a small chart.
 * Parts: StatCard (`asChild`), StatCardHeader, StatCardLabel, StatCardIcon, StatCardValue,
 * StatCardDelta (`value`, `format`, `trend`, `tone`, `invert`), StatCardHelper, StatCardChart (any
 * chart, e.g. `chart`'s ChartContainer), StatCardSparkline (`values`: an inline SVG, no dependency).
 * The sparkline and the delta chip are adapted from Myne's dashboard (`viz.tsx`).
 */
import * as React from "react";

import { Card, type CardProps } from "@/registry/base/ui/card";
import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export type StatCardVariant = "default" | "compact" | "featured";

const STAT_CARD_VARIANT_CLASS: Record<StatCardVariant, string> = {
  default: "min-w-0 gap-2 px-5 py-5",
  compact: "min-w-0 gap-1.5 px-4 py-3.5",
  featured: "min-w-0 gap-2.5 border-primary/25 bg-gradient-to-b from-primary/[0.04] to-card px-5 py-5 shadow-raised",
};

export interface StatCardProps extends Omit<CardProps, "variant"> {
  /** Visual emphasis & density (`default` | `compact` | `featured`). */
  variant?: StatCardVariant;
  /** Adds subtle hover lift and pointer affordance. */
  interactive?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function StatCard({ className, variant = "default", interactive = false, effect, ...props }: StatCardProps) {
  return (
    <Card
      data-slot="stat-card"
      data-variant={variant}
      interactive={interactive}
      effect={effect}
      className={cn(
        "transition-[transform,border-color,box-shadow,background-color] duration-base ease-standard",
        STAT_CARD_VARIANT_CLASS[variant],
        className,
      )}
      {...props}
    />
  );
}

function StatCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="stat-card-header"
      className={cn("flex min-w-0 items-center justify-between gap-2", className)}
      {...props}
    />
  );
}

function StatCardLabel({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p data-slot="stat-card-label" className={cn("truncate text-sm text-muted-foreground", className)} {...props} />
  );
}

function StatCardIcon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="stat-card-icon"
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-(--button-radius) bg-muted text-muted-foreground [&_svg]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function StatCardValue({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="stat-card-value"
      className={cn("type-display truncate text-3xl leading-none font-heading tabular-nums", className)}
      {...props}
    />
  );
}

type Trend = "up" | "down" | "flat";
type Tone = "positive" | "negative" | "neutral";

const TONE_CLASS: Record<Tone, string> = {
  positive: "bg-success/10 text-success",
  negative: "bg-destructive/10 text-destructive",
  neutral: "bg-muted text-muted-foreground",
};
const TREND_ICON = { up: TrendingUpIcon, down: TrendingDownIcon, flat: MinusIcon } as const;
const TREND_WORD = { up: "Up", down: "Down", flat: "Unchanged" } as const;

const defaultFormat = (n: number, locale?: string) =>
  `${n > 0 ? "+" : n < 0 ? "−" : ""}${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(Math.abs(n))}%`;

/**
 * The change, as a chip: an arrow, the signed value, coloured by whether it is good news.
 * Up is good unless `invert` (costs, churn, latency); `tone` overrides both.
 */
function StatCardDelta({
  value,
  format,
  locale,
  trend: trendProp,
  tone: toneProp,
  invert = false,
  className,
  children,
  ...props
}: React.ComponentProps<"span"> & {
  /** The change; its sign sets the trend. */
  value?: number;
  format?: (value: number) => string;
  /** Locale of the default format. */
  locale?: string;
  trend?: Trend;
  tone?: Tone;
  /** Down is the good direction. */
  invert?: boolean;
}) {
  const trend: Trend = trendProp ?? (value === undefined || value === 0 ? "flat" : value > 0 ? "up" : "down");
  const tone: Tone = toneProp ?? (trend === "flat" ? "neutral" : (trend === "up") !== invert ? "positive" : "negative");
  const Icon = TREND_ICON[trend];
  const text = children ?? (value === undefined ? null : format ? format(value) : defaultFormat(value, locale));
  return (
    <span
      data-slot="stat-card-delta"
      data-trend={trend}
      data-tone={tone}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-(--badge-radius) px-1.5 py-0.5 text-xs font-medium tabular-nums [&_svg]:size-3.5",
        TONE_CLASS[tone],
        className,
      )}
      {...props}
    >
      <Icon aria-hidden />
      <span className="sr-only">{TREND_WORD[trend]}</span>
      {text}
    </span>
  );
}

function StatCardHelper({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="stat-card-helper"
      className={cn("flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

/** A slot for a chart under the numbers; bleeds to the card's edges with `bleed`. */
function StatCardChart({ className, bleed = false, ...props }: React.ComponentProps<"div"> & { bleed?: boolean }) {
  return (
    <div
      data-slot="stat-card-chart"
      className={cn("mt-2 min-w-0", bleed && "-mx-5 -mb-5 overflow-hidden rounded-b-(--card-radius)", className)}
      {...props}
    />
  );
}

const W = 100;
const H = 32;

/** Points of `values` in the sparkline's box (a top and bottom margin keeps the stroke inside). */
function sparkPoints(values: readonly number[]): [number, number][] {
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const last = Math.max(1, values.length - 1);
  return values.map((v, i) => [(i / last) * W, H - 3 - ((v - min) / span) * (H - 6)]);
}

/**
 * A line with a soft area under it, drawn in `currentColor`: set the ink with a text class
 * (`text-chart-2`, `text-success`). Decorative: say the trend in text next to it.
 */
function StatCardSparkline({
  values,
  area = true,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & { values: readonly number[]; area?: boolean }) {
  const [drawn, setDrawn] = React.useState(false);
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (values.length < 2) return null;
  const pts = sparkPoints(values);
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  const [lx, ly] = pts[pts.length - 1] ?? [W, H / 2];
  return (
    <div
      data-slot="stat-card-sparkline"
      aria-hidden
      className={cn("relative h-10 w-full text-chart-1", className)}
      {...props}
    >
      {/* Drawn left to right by a clip, which keeps the stroke's width fixed as the box stretches. */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible transition-[clip-path] duration-slower ease-enter motion-reduced:transition-none"
        style={{ clipPath: drawn ? "inset(-4px -4px -4px -4px)" : "inset(-4px 100% -4px -4px)" }}
      >
        {area ? <path d={`${line} L${W} ${H} L0 ${H} Z`} fill="currentColor" opacity={0.12} /> : null}
        <path
          d={line}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current"
        style={{ left: `${lx}%`, top: `${(ly / H) * 100}%` }}
      />
    </div>
  );
}

export {
  StatCard,
  StatCardChart,
  StatCardDelta,
  StatCardHeader,
  StatCardHelper,
  StatCardIcon,
  StatCardLabel,
  StatCardSparkline,
  StatCardValue,
};
