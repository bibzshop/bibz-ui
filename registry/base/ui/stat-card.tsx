"use client";

/**
 * StatCard — a KPI on a `card`: a label, a value, a change against a previous period, a hint, and
 * room for a small chart.
 * Parts: StatCard (`asChild`, `variant`), StatCardHeader, StatCardLabel, StatCardIcon, StatCardValue
 * (a `<small>` in it is the unit), StatCardDelta (`value`, `format`, `trend`, `tone`, `invert`),
 * StatCardHelper, StatCardChart (any chart, e.g. `chart`'s ChartContainer), StatCardSparkline
 * (`values`, `bleed`: drawn with the style's line, curve and render, no dependency).
 *
 *   ┌────────────────────┐
 *   │ Active users    ◔  │
 *   │ 12,480             │
 *   │ ↗ +8.2% vs. May    │
 *   │▁▁▂▂▃▃▄▅▅▆▆▇▇███████│
 *   └────────────────────┘
 *
 * The sparkline and the delta chip are adapted from Myne's dashboard (`viz.tsx`).
 */
import type * as React from "react";

import { Card, type CardProps } from "@/registry/base/ui/card";
import { type RenderId, texture, textureUrl } from "@/registry/core/lib/engine/render";
import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from "@/registry/core/lib/icons";
import { useRender, useThemeRole } from "@/registry/core/lib/live-theme";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export type StatCardVariant = "default" | "compact" | "featured";

/** The card's own air (`--card-px`, `--card-py`), tighter: the sparkline and the chart read it to reach the edges. */
const STAT_CARD_VARIANT_CLASS: Record<StatCardVariant, string> = {
  default: "gap-2.5 [--card-px:--spacing(5)] [--card-py:--spacing(5)]",
  compact: "gap-1.5 [--card-px:--spacing(4)] [--card-py:--spacing(3.5)]",
  featured: "gap-3 [--card-px:--spacing(6)] [--card-py:--spacing(6)]",
};

export interface StatCardProps extends Omit<CardProps, "variant"> {
  /** `compact` for a dense row, `featured` for the one number that matters: larger, a level up. */
  variant?: StatCardVariant;
  /** Lifts under the pointer. */
  interactive?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function StatCard({ className, variant = "default", interactive = false, effect, ...props }: StatCardProps) {
  return (
    <Card
      data-slot="stat-card"
      data-stat={variant}
      variant={variant === "featured" ? "elevated" : "default"}
      interactive={interactive}
      effect={effect}
      className={cn("min-w-0 px-(--card-px) py-(--card-py)", STAT_CARD_VARIANT_CLASS[variant], className)}
      {...props}
    />
  );
}

function StatCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="stat-card-header"
      className={cn("flex min-h-6 min-w-0 items-center justify-between gap-2", className)}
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
        // Taller than the label's line, without pushing the value down.
        "-my-1 flex size-8 shrink-0 items-center justify-center rounded-(--button-radius) bg-muted text-muted-foreground in-data-[stat=featured]:bg-primary in-data-[stat=featured]:text-primary-foreground [&_svg]:size-4",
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
      className={cn(
        "type-display -my-0.5 truncate text-3xl leading-tight font-heading tabular-nums in-data-[stat=compact]:text-2xl in-data-[stat=featured]:text-5xl [&_small]:ml-[0.12em] [&_small]:text-[0.55em] [&_small]:font-normal [&_small]:tracking-normal [&_small]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

type Trend = "up" | "down" | "flat";
type Tone = "positive" | "negative" | "neutral";

const TONE_CLASS: Record<Tone, string> = {
  positive: "bg-success/12 text-success",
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
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-(--badge-radius) border border-(--badge-line) px-1.5 py-px text-xs [font-weight:var(--badge-weight)] tabular-nums [&_svg]:size-3 [&_svg]:shrink-0",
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

/** Down to the card's edges, its last corners nested in the card's. */
const BLEED =
  "-mx-(--card-px,--spacing(5)) w-auto overflow-hidden last:-mb-(--card-py,--spacing(5)) last:rounded-b-[max(0px,calc(var(--card-radius)-1px))]";

/** A slot for a chart under the numbers; reaches the card's edges with `bleed`. */
function StatCardChart({ className, bleed = false, ...props }: React.ComponentProps<"div"> & { bleed?: boolean }) {
  return (
    <div data-slot="stat-card-chart" className={cn("mt-auto min-w-0 pt-1.5", bleed && BLEED, className)} {...props} />
  );
}

type Point = readonly [x: number, y: number];

/** The series in a 0-100 box, oldest at the left, highest at the top. */
function plot(values: readonly number[]): Point[] {
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  return values.map((v, i) => [(i / (values.length - 1)) * 100, span ? 100 - ((v - min) / span) * 100 : 50]);
}

/** The same points along the style's curve (`--chart-curve`). A smooth one never overshoots: no peak that was not measured. */
function along(points: readonly Point[], curve: string): Point[] {
  if (curve === "linear") return [...points];
  if (curve.startsWith("step"))
    return points.flatMap(([x, y], i): Point[] => {
      const next = points[i + 1];
      if (!next) return [[x, y]];
      const half = (x + next[0]) / 2;
      return [
        [x, y],
        [half, y],
        [half, next[1]],
      ];
    });
  const slope = points.slice(1).map(([x, y], i) => (y - (points[i]?.[1] ?? y)) / (x - (points[i]?.[0] ?? 0)));
  const tangent = points.map((_, i) => {
    const before = slope[i - 1];
    const after = slope[i];
    if (before === undefined || after === undefined) return before ?? after ?? 0;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  const STEPS = 6;
  return points.flatMap(([x, y], i): Point[] => {
    const next = points[i + 1];
    if (!next) return [[x, y]];
    const w = next[0] - x;
    const a = (tangent[i] ?? 0) * w;
    const b = (tangent[i + 1] ?? 0) * w;
    return Array.from({ length: STEPS }, (_, s): Point => {
      const t = s / STEPS;
      const t2 = t * t;
      const t3 = t2 * t;
      return [
        x + w * t,
        (2 * t3 - 3 * t2 + 1) * y + (t3 - 2 * t2 + t) * a + (3 * t2 - 2 * t3) * next[1] + (t3 - t2) * b,
      ];
    });
  });
}

/** What fills the area: a wash that fades, or the render's marks thinning out towards the ground. */
function areaStyle(render: RenderId): React.CSSProperties {
  if (render === "plain")
    return {
      opacity: "calc(var(--chart-wash, 0.16) * 1.4)",
      maskImage: "linear-gradient(#000, transparent)",
    };
  const marks = textureUrl(texture(render, { along: "y", length: 48, density: (t) => 0.62 * (1 - t) ** 1.2 }));
  return { opacity: 0.7, maskImage: marks, maskRepeat: "repeat-x" };
}

const at = (n: number) => `${Math.round(n * 100) / 100}`;

/**
 * A line and the ground under it, in `currentColor`: set the ink with a text class
 * (`text-chart-2`, `text-success`). Decorative: say the trend in text next to it.
 */
function StatCardSparkline({
  values,
  area = true,
  bleed = false,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  values: readonly number[];
  area?: boolean;
  /** Run to the card's edges and sit on its bottom one. */
  bleed?: boolean;
}) {
  const render = useRender();
  const curve = useThemeRole("--chart-curve", "monotone");
  if (values.length < 2) return null;
  const points = along(plot(values), curve);
  const end = points[points.length - 1] ?? [100, 50];
  return (
    <div
      data-slot="stat-card-sparkline"
      aria-hidden
      className={cn("mt-auto w-full pt-1.5 text-chart-1", bleed && BLEED, className)}
      {...props}
    >
      {/* Uncovered from the left once, by a clip: the line keeps its width however the box stretches. */}
      <div
        className={cn(
          "relative h-9 transition-[clip-path] duration-slower ease-enter [clip-path:inset(-6px)] in-data-[stat=featured]:h-14 motion-reduced:transition-none starting:[clip-path:inset(-6px_100%_-6px_-6px)]",
          bleed && "h-12",
        )}
      >
        {area ? (
          <div
            className="absolute inset-x-0 top-[3px] bottom-0 bg-current"
            style={{
              ...areaStyle(render),
              // The ground keeps a foot under the lowest point, so a dip never touches the edge.
              clipPath: `polygon(0 100%, ${points.map(([x, y]) => `${at(x)}% ${at(y * 0.76)}%`).join(", ")}, 100% 100%)`,
            }}
          />
        ) : null}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-[3px] h-[calc((100%-3px)*0.76)] w-full overflow-visible"
        >
          <polyline
            points={points.map(([x, y]) => `${at(x)},${at(y)}`).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            style={{
              strokeWidth: "min(var(--chart-line-width, 2px), 2.5px)",
              strokeLinecap: "var(--chart-line-cap, round)" as "round",
            }}
          />
        </svg>
        {bleed ? null : (
          <span
            className="absolute right-0 size-1.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-current"
            style={{ top: `calc(3px + (100% - 3px) * ${at((end[1] / 100) * 0.76)})` }}
          />
        )}
      </div>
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
