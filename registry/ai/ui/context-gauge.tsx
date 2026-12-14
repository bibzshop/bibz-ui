"use client";

import type * as React from "react";
import { createContext, useContext } from "react";
/**
 * Context gauge — how full a model's context window is: a bar or a ring whose tone turns to
 * warning from 60 % and to danger from 85 %, a "12k / 200k" readout, and optional segments by kind
 * (system, tools, messages…) stacked in the bar with a valued legend. Plain by default; `dither`
 * draws the bar with the library's DitherGauge. Also `TokenMeter`: tokens in and out, and the cost,
 * in compact numbers. Copied from Myne (`apps/admin/src/components/ai/usage/context-bar.tsx`, the
 * stacked segments and legend) and Maestro (`session-inspector/sections.tsx` StatsGrid tones,
 * `agents-design/tower/parts.tsx` Meter), detached from their types and i18n.
 *
 *   <ContextGauge used={124_000} total={200_000} segments={[{ id: "system", label: "System", tokens: 9_000 }, …]}>
 *     <ContextGaugeHeader />
 *     <ContextGaugeBar />
 *     <ContextGaugeLegend />
 *   </ContextGauge>
 *
 * Props: `used`, `total`, `segments` ({ id, label, tokens, color? }), `warnAt` (0.6), `dangerAt`
 * (0.85), `label`, `labels`, `effect` (the bar follows the global effect: `dot` draws it as a dotted
 * trame in the segment colours, `dither` with DitherGauge when there are no segments). Without
 * children it renders a header and a bar.
 * Parts: ContextGaugeHeader, ContextGaugeValue, ContextGaugePercent, ContextGaugeBar (`dither`),
 * ContextGaugeRing (`size`, `thickness`), ContextGaugeLegend. Helpers: `formatTokens`, `formatCost`.
 */
import { Slot } from "@/registry/core/lib/slot";

import { type ComponentEffect, cn, type EffectProp, useActiveEffect } from "@/registry/core/lib/utils";
import { DitherGauge } from "@/registry/fx/ui/dither-gauge";

// ── Formatting ────────────────────────────────────────────────────────────────

/** 950 → "950", 12_400 → "12.4k", 200_000 → "200k", 1_000_000 → "1M". */
export function formatTokens(n: number): string {
  const abs = Math.abs(n);
  const short = (v: number, unit: string) => `${Number(v.toFixed(v < 10 ? 1 : 0))}${unit}`;
  if (abs >= 1_000_000_000) return short(n / 1_000_000_000, "B");
  if (abs >= 1_000_000) return short(n / 1_000_000, "M");
  if (abs >= 1_000) return short(n / 1_000, "k");
  return String(Math.round(n));
}

/** A cost in dollars: "$0.0042", "$0.42", "$12.30". */
export function formatCost(dollars: number, currency = "USD"): string {
  const digits = dollars !== 0 && Math.abs(dollars) < 0.1 ? 4 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  }).format(dollars);
}

const percentOf = (n: number, of: number) => (of > 0 ? `${((n / of) * 100).toFixed(n / of < 0.1 ? 1 : 0)}%` : "0%");

// ── Gauge ─────────────────────────────────────────────────────────────────────

export type ContextTone = "ok" | "warning" | "danger";

export interface ContextSegment {
  id: string;
  label: string;
  tokens: number;
  /** Any CSS colour; defaults to the chart colours in order. */
  color?: string;
  /** A longer explanation, shown as the legend row's title. */
  hint?: string;
}

export interface ContextGaugeLabels {
  label: string;
  free: string;
  unknown: string;
}

const defaultLabels: ContextGaugeLabels = {
  label: "Context",
  free: "Free",
  unknown: "Unknown",
};

const TONE_TEXT: Record<ContextTone, string> = {
  ok: "text-foreground",
  warning: "text-warning-ink",
  danger: "text-destructive",
};
const TONE_FILL: Record<ContextTone, string> = {
  ok: "bg-primary",
  warning: "bg-warning",
  danger: "bg-destructive",
};
const TONE_STROKE: Record<ContextTone, string> = {
  ok: "text-primary",
  warning: "text-warning",
  danger: "text-destructive",
};

const segmentColor = (segment: ContextSegment, index: number) => segment.color ?? `var(--chart-${(index % 5) + 1})`;

/** A dotted trame laid over the bar (track and fill) for the `dot` and `dither` effects. */
const DOT_MASK: React.CSSProperties = {
  maskImage: "radial-gradient(circle at center, currentColor 0.95px, transparent 1.25px)",
  maskSize: "3px 3px",
  WebkitMaskImage: "radial-gradient(circle at center, currentColor 0.95px, transparent 1.25px)",
  WebkitMaskSize: "3px 3px",
};

/** The tone for a ratio: warning from `warnAt`, danger from `dangerAt`. */
export function contextTone(ratio: number, warnAt = 0.6, dangerAt = 0.85): ContextTone {
  if (ratio >= dangerAt) return "danger";
  if (ratio >= warnAt) return "warning";
  return "ok";
}

interface ContextGaugeContextValue {
  used: number | undefined;
  total: number | undefined;
  ratio: number | undefined;
  tone: ContextTone;
  segments: readonly ContextSegment[];
  labels: ContextGaugeLabels;
  effect: EffectProp | undefined;
}

const ContextGaugeContext = createContext<ContextGaugeContextValue | null>(null);

function useContextGauge() {
  const ctx = useContext(ContextGaugeContext);
  if (!ctx) throw new Error("ContextGauge parts must be used inside <ContextGauge>.");
  return ctx;
}

export interface ContextGaugeProps extends React.ComponentProps<"div"> {
  /** Tokens in the context; defaults to the sum of `segments`. */
  used?: number;
  /** The context window. */
  total?: number;
  segments?: readonly ContextSegment[];
  warnAt?: number;
  dangerAt?: number;
  labels?: Partial<ContextGaugeLabels>;
  /** How the bar is drawn; inherits the global `data-effect` when omitted. */
  effect?: EffectProp;
  asChild?: boolean;
}

function ContextGauge({
  used: usedProp,
  total,
  segments = [],
  warnAt = 0.6,
  dangerAt = 0.85,
  labels: labelsProp,
  effect,
  asChild = false,
  className,
  children,
  ...props
}: ContextGaugeProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const used = usedProp ?? (segments.length > 0 ? segments.reduce((a, s) => a + s.tokens, 0) : undefined);
  const ratio = used !== undefined && total ? Math.min(1, Math.max(0, used / total)) : undefined;
  const tone = ratio === undefined ? "ok" : contextTone(ratio, warnAt, dangerAt);
  const Comp = asChild ? Slot : "div";
  return (
    <ContextGaugeContext.Provider value={{ used, total, ratio, tone, segments, labels, effect }}>
      <Comp
        data-slot="context-gauge"
        data-tone={tone}
        className={cn("flex min-w-0 flex-col gap-1.5 text-sm", className)}
        {...props}
      >
        {children ?? (
          <>
            <ContextGaugeHeader />
            <ContextGaugeBar />
          </>
        )}
      </Comp>
    </ContextGaugeContext.Provider>
  );
}

/** The label at the left, "12k / 200k · 62%" at the right. */
function ContextGaugeHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const { labels } = useContextGauge();
  return (
    <div
      data-slot="context-gauge-header"
      className={cn("flex min-w-0 items-baseline gap-2 text-muted-foreground text-xs", className)}
      {...props}
    >
      <span className="truncate">{children ?? labels.label}</span>
      <span className="ml-auto flex shrink-0 items-baseline gap-1.5">
        <ContextGaugeValue />
        <ContextGaugePercent />
      </span>
    </div>
  );
}

/** "12k / 200k". */
function ContextGaugeValue({ className, ...props }: React.ComponentProps<"span">) {
  const { used, total, labels } = useContextGauge();
  return (
    <span data-slot="context-gauge-value" className={cn("font-mono tabular-nums", className)} {...props}>
      {used === undefined
        ? labels.unknown
        : total
          ? `${formatTokens(used)} / ${formatTokens(total)}`
          : formatTokens(used)}
    </span>
  );
}

/** "62%", in the tone of the threshold reached. */
function ContextGaugePercent({ className, ...props }: React.ComponentProps<"span">) {
  const { ratio, tone } = useContextGauge();
  if (ratio === undefined) return null;
  return (
    <span
      data-slot="context-gauge-percent"
      className={cn("font-medium tabular-nums", TONE_TEXT[tone], className)}
      {...props}
    >
      {Math.round(ratio * 100)}%
    </span>
  );
}

export interface ContextGaugeBarProps extends React.ComponentProps<"div"> {
  /** Draw it with DitherGauge (one fill, in the accent; segments are not drawn). Defaults to the effect. */
  dither?: boolean;
  /** Overrides the gauge's effect for this bar. */
  effect?: EffectProp;
}

/** The bar: one fill in the tone, or the segments stacked, over the free track. */
function ContextGaugeBar({ dither: ditherProp, effect: effectProp, className, ...props }: ContextGaugeBarProps) {
  const { used, total, ratio, tone, segments, labels, effect } = useContextGauge();
  const fx: ComponentEffect = useActiveEffect(effectProp ?? effect);
  const hasSegments = segments.some((s) => s.tokens > 0);
  const dither = ditherProp ?? (fx === "dither" && !hasSegments);
  const dotted = !dither && (fx === "dot" || fx === "dither");
  const valueText =
    used !== undefined && total
      ? `${formatTokens(used)} / ${formatTokens(total)}`
      : (used?.toString() ?? labels.unknown);
  if (dither) {
    return (
      <div data-slot="context-gauge-bar" data-dither="" className={cn("w-full", className)} {...props}>
        <DitherGauge value={ratio ?? 0} label={labels.label} valueText={valueText} />
      </div>
    );
  }
  const scale = Math.max(total ?? 0, used ?? 0, 1);
  const shown = segments.filter((s) => s.tokens > 0);
  return (
    <div
      role="meter"
      aria-label={labels.label}
      aria-valuemin={0}
      aria-valuemax={total ?? scale}
      aria-valuenow={used ?? 0}
      aria-valuetext={valueText}
      data-slot="context-gauge-bar"
      data-dotted={dotted || undefined}
      className={cn(
        "flex h-2 w-full overflow-hidden rounded-full bg-muted",
        dotted && "h-3 rounded-[2px] bg-foreground/15",
        className,
      )}
      style={dotted ? DOT_MASK : undefined}
      {...props}
    >
      {shown.length > 0 ? (
        <span
          className="flex h-full gap-px transition-[width] duration-base ease-standard motion-reduced:transition-none"
          style={{ width: `${((used ?? 0) / scale) * 100}%` }}
        >
          {shown.map((segment) => (
            <span
              key={segment.id}
              data-slot="context-gauge-segment"
              title={`${segment.label}: ${formatTokens(segment.tokens)}`}
              className="h-full first:rounded-l-full last:rounded-r-full"
              style={{
                flexGrow: segment.tokens,
                flexBasis: 0,
                minWidth: 2,
                background: segmentColor(segment, segments.indexOf(segment)),
              }}
            />
          ))}
        </span>
      ) : (
        <span
          className={cn(
            "h-full rounded-full transition-[width] duration-base ease-standard motion-reduced:transition-none",
            TONE_FILL[tone],
          )}
          style={{ width: `${(ratio ?? 0) * 100}%` }}
        />
      )}
    </div>
  );
}

export interface ContextGaugeRingProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Diameter in px. */
  size?: number;
  thickness?: number;
  /** In the middle; defaults to the percentage. */
  children?: React.ReactNode;
}

/** A ring in the tone, the percentage in its middle. */
function ContextGaugeRing({ size = 48, thickness = 4, className, children, ...props }: ContextGaugeRingProps) {
  const { used, total, ratio, tone, labels } = useContextGauge();
  const r = (size - thickness) / 2;
  const length = 2 * Math.PI * r;
  return (
    <div
      role="meter"
      aria-label={labels.label}
      aria-valuemin={0}
      aria-valuemax={total ?? 1}
      aria-valuenow={used ?? 0}
      aria-valuetext={used !== undefined && total ? `${formatTokens(used)} / ${formatTokens(total)}` : labels.unknown}
      data-slot="context-gauge-ring"
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      {...props}
    >
      <svg aria-hidden width={size} height={size} className="-rotate-90 absolute inset-0">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={thickness} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - (ratio ?? 0))}
          className={cn(
            "transition-[stroke-dashoffset] duration-base ease-standard motion-reduced:transition-none",
            TONE_STROKE[tone],
          )}
        />
      </svg>
      {children !== undefined || size >= 32 ? (
        <span className={cn("relative font-medium text-xs tabular-nums", TONE_TEXT[tone])}>
          {children ?? (ratio === undefined ? "—" : `${Math.round(ratio * 100)}%`)}
        </span>
      ) : null}
    </div>
  );
}

export interface ContextGaugeLegendProps extends React.ComponentProps<"ul"> {
  /** Add the free space as a last row. */
  showFree?: boolean;
}

/** The segments with their tokens and share. */
function ContextGaugeLegend({ showFree = true, className, ...props }: ContextGaugeLegendProps) {
  const { used, total, segments, labels } = useContextGauge();
  const shown = segments.filter((s) => s.tokens > 0);
  if (shown.length === 0) return null;
  const of = total ?? used ?? 0;
  const free = total !== undefined && used !== undefined ? Math.max(0, total - used) : undefined;
  return (
    <ul
      data-slot="context-gauge-legend"
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-x-5 gap-y-1 text-xs tabular-nums",
        className,
      )}
      {...props}
    >
      {shown.map((segment) => (
        <li key={segment.id} className="flex min-w-0 items-center gap-1.5" title={segment.hint}>
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-sm"
            style={{ background: segmentColor(segment, segments.indexOf(segment)) }}
          />
          <span className="truncate">{segment.label}</span>
          <span className="ml-auto shrink-0 text-subtle-foreground">
            {formatTokens(segment.tokens)} · {percentOf(segment.tokens, of)}
          </span>
        </li>
      ))}
      {showFree && free !== undefined ? (
        <li className="flex min-w-0 items-center gap-1.5">
          <span aria-hidden className="size-2 shrink-0 rounded-sm bg-muted ring-1 ring-line ring-inset" />
          <span className="truncate text-muted-foreground">{labels.free}</span>
          <span className="ml-auto shrink-0 text-subtle-foreground">
            {formatTokens(free)} · {percentOf(free, of)}
          </span>
        </li>
      ) : null}
    </ul>
  );
}

// ── Token meter ───────────────────────────────────────────────────────────────

export interface TokenMeterLabels {
  input: string;
  output: string;
  cached: string;
  cost: string;
}

const meterLabels: TokenMeterLabels = { input: "In", output: "Out", cached: "Cached", cost: "Cost" };

const METER_DOT: Record<string, string> = {
  input: "bg-info",
  output: "bg-chart-2",
  cached: "bg-success",
  cost: "bg-warning",
};

export interface TokenMeterProps extends React.ComponentProps<"dl"> {
  input?: number;
  output?: number;
  cached?: number;
  /** In `currency` units. */
  cost?: number;
  currency?: string;
  labels?: Partial<TokenMeterLabels>;
}

/** Tokens in and out, cached, and the cost, as a compact row. */
function TokenMeter({
  input,
  output,
  cached,
  cost,
  currency,
  labels: labelsProp,
  className,
  ...props
}: TokenMeterProps) {
  const labels = { ...meterLabels, ...labelsProp };
  const rows = [
    input !== undefined && { id: "input", label: labels.input, value: formatTokens(input), exact: input },
    output !== undefined && { id: "output", label: labels.output, value: formatTokens(output), exact: output },
    cached !== undefined && { id: "cached", label: labels.cached, value: formatTokens(cached), exact: cached },
    cost !== undefined && { id: "cost", label: labels.cost, value: formatCost(cost, currency), exact: undefined },
  ].filter((row) => row !== false);
  return (
    <dl
      data-slot="token-meter"
      className={cn("m-0 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs", className)}
      {...props}
    >
      {rows.map((row) => (
        <div
          key={row.id}
          data-slot="token-meter-item"
          data-kind={row.id}
          className="flex items-baseline gap-1"
          title={row.exact === undefined ? undefined : row.exact.toLocaleString("en-US")}
        >
          <dt className="flex items-center gap-1 text-muted-foreground">
            <span aria-hidden className={cn("size-1.5 rounded-full", METER_DOT[row.id])} />
            {row.label}
          </dt>
          <dd className="m-0 font-medium font-mono tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export {
  ContextGauge,
  ContextGaugeBar,
  ContextGaugeHeader,
  ContextGaugeLegend,
  ContextGaugePercent,
  ContextGaugeRing,
  ContextGaugeValue,
  TokenMeter,
};
