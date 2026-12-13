"use client";
/**
 * Micro charts — small, dependency-free SVG marks for a table cell, a stat card
 * or a list row: `Sparkline` (line or area), `SparkBars`, `Meter` (a thin gauge
 * with thresholds), `ProgressRing`, `Rings` (concentric), `Donut`, `DeltaChip`
 * and `Heatmap` (rows × columns, e.g. day × hour).
 *
 * Ink is `currentColor`: `tone` picks a theme role (`primary`, `success`,
 * `chart-1`…), or pass `tone="current"` and colour it with a text class. Each
 * chart is an image to assistive tech (`role="img"`) with a `label` that says
 * what it shows; a sensible one is built from the data when none is given.
 *
 * The sparkline draws itself in on first view, tweens when its values change
 * and can be scrubbed (pointer or finger): a dashed hairline, a dot on the
 * point, a micro readout. `tone="auto"` reads the trend (up success, down
 * destructive). Reduced motion shows the final state at once.
 *
 *   <Sparkline values={[4, 6, 5, 9, 12]} tone="auto" variant="area" />
 *   <Meter value={82} thresholds={{ warning: 75, danger: 90 }} />
 *   <ProgressRing value={64}>64%</ProgressRing>
 */
import * as React from "react";
import { ArrowUp, Minus } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";

/* ── tones ─────────────────────────────────────────────────────────────── */

export type MicroTone =
  | "current"
  | "primary"
  | "muted"
  | "success"
  | "warning"
  | "destructive"
  | "info"
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5";

/** Text (= ink) class of a tone. */
export const MICRO_TONE: Record<MicroTone, string> = {
  current: "",
  primary: "text-primary",
  muted: "text-muted-foreground",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  info: "text-info",
  "chart-1": "text-chart-1",
  "chart-2": "text-chart-2",
  "chart-3": "text-chart-3",
  "chart-4": "text-chart-4",
  "chart-5": "text-chart-5",
};

/** Identity colours for categories (donut slices): the theme's categorical slots. */
export const CATEGORICAL = [
  "var(--cat-1)",
  "var(--cat-2)",
  "var(--cat-3)",
  "var(--cat-4)",
  "var(--cat-5)",
  "var(--cat-6)",
  "var(--cat-7)",
  "var(--cat-8)",
] as const;

const fmt = (n: number) => n.toLocaleString("en", { maximumFractionDigits: 2 });
const clamp01 = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);

/* ── motion helpers ────────────────────────────────────────────────────── */

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_THROW = "cubic-bezier(0.34, 1.36, 0.64, 1)";

function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!query) return;
    const read = () => setReduced(query.matches || document.documentElement.getAttribute("data-motion") === "reduced");
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return reduced;
}

/** True once the element has been a quarter in view (at once without IntersectionObserver). */
function useSeen<T extends Element>(ref: React.RefObject<T | null>): boolean {
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          io.disconnect();
          requestAnimationFrame(() => setSeen(true));
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return seen;
}

/** The element's size in px, live; `fallback` until measured. */
function useBox<T extends Element>(ref: React.RefObject<T | null>, fallback: [number, number]): [number, number] {
  const [box, setBox] = React.useState(fallback);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setBox((b) => (b[0] === width && b[1] === height ? b : [width, height]));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

/** `values`, tweened over 640 ms when they change (same length); at once otherwise. */
function useTweened(values: readonly number[], reduced: boolean): readonly number[] {
  const [shown, setShown] = React.useState(values);
  const from = React.useRef(values);
  const key = values.join(",");
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for `values`.
  React.useEffect(() => {
    const start = from.current;
    if (reduced || start.length !== values.length || typeof requestAnimationFrame === "undefined") {
      from.current = values;
      setShown(values);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 640);
      const k = 1 - (1 - t) ** 3;
      const next = values.map((v, i) => (start[i] ?? v) + (v - (start[i] ?? v)) * k);
      from.current = next;
      setShown(next);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, reduced]);
  return shown;
}

/** A monotone cubic through the points (no overshoot past a peak). */
export function monotonePath(pts: readonly (readonly [number, number])[]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n < 3) return pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    dx.push(x1 - x0);
    m.push((y1 - y0) / (x1 - x0 || 1));
  }
  const t: number[] = [m[0]!];
  for (let i = 1; i < n - 1; i++) {
    const a = m[i - 1]!;
    const b = m[i]!;
    t.push(
      a * b <= 0 ? 0 : (3 * (dx[i - 1]! + dx[i]!)) / ((2 * dx[i]! + dx[i - 1]!) / a + (dx[i]! + 2 * dx[i - 1]!) / b),
    );
  }
  t.push(m[n - 2]!);
  let d = `M${pts[0]![0].toFixed(2)} ${pts[0]![1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const h = dx[i]! / 3;
    d += ` C${(x0 + h).toFixed(2)} ${(y0 + h * t[i]!).toFixed(2)} ${(x1 - h).toFixed(2)} ${(y1 - h * t[i + 1]!).toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }
  return d;
}

/** A tone, or `auto`: success when the series ends at or above its start, destructive below. */
export type SparkTone = MicroTone | "auto";

const trendTone = (values: readonly number[], tone: SparkTone): MicroTone =>
  tone !== "auto" ? tone : (values[values.length - 1] ?? 0) >= (values[0] ?? 0) ? "success" : "destructive";

/* ── sparkline ─────────────────────────────────────────────────────────── */

const SPARK_W = 100;
const SPARK_H = 32;

/** Points of `values` in a 100 × 32 box; a margin keeps the stroke inside. */
export function sparkPoints(values: readonly number[], domain?: readonly [number, number]): [number, number][] {
  const min = domain?.[0] ?? Math.min(...values);
  const max = domain?.[1] ?? Math.max(...values);
  const span = max - min || 1;
  const last = Math.max(1, values.length - 1);
  return values.map((v, i) => [(i / last) * SPARK_W, SPARK_H - 3 - ((v - min) / span) * (SPARK_H - 6)]);
}

export interface SparklineProps extends Omit<React.ComponentProps<"span">, "children"> {
  values: readonly number[];
  /** `area` washes the space under the line, `bars` draws columns. Default "line". */
  variant?: "line" | "area" | "bars";
  /** A role, or `auto` (success when up, destructive when down). Default "primary". */
  tone?: SparkTone;
  /** Fixed [min, max]; default the values' own range. */
  domain?: readonly [number, number];
  /** Mark the last point. Default true. */
  showLast?: boolean;
  /** Scrub with the pointer: a dashed hairline, a dot on the point and a micro readout. Default true. */
  scrub?: boolean;
  /** Formats a value in the readout. */
  format?: (value: number) => string;
  /** Names each point in the readout ("Mon"). */
  labels?: readonly string[];
  /** Read aloud; default "Trend from <first> to <last>". */
  label?: string;
  /** Material effect (`dot` / `dither` switch area/bars into dot-matrix or halftone fills). Default `"inherit"`. */
  effect?: EffectProp;
}

/**
 * A 1.35px monotone line drawn in pixel space (crisp at any size), that draws
 * itself in on first view and tweens when the values change. Hover or drag
 * across it to read a point.
 */
function Sparkline({
  values,
  variant = "line",
  tone = "primary",
  domain,
  showLast = true,
  scrub = true,
  format = fmt,
  labels,
  label,
  effect = "inherit",
  className,
  ...props
}: SparklineProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const gradientId = `spark-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const activeEffect = useActiveEffect(effect);
  const patternMode = activeEffect === "dot" ? "dot" : activeEffect === "dither" ? "dither" : "default";
  const reduced = useReducedMotion();
  const seen = useSeen(ref);
  const [w, h] = useBox(ref, [80, 24]);
  const shown = useTweened(values, reduced);
  const [active, setActive] = React.useState<number | null>(null);
  if (values.length < 2) return null;

  const ink = trendTone(values, tone);
  const min = domain?.[0] ?? Math.min(...shown);
  const max = domain?.[1] ?? Math.max(...shown);
  const span = max - min || 1;
  const bars = variant === "bars";
  const padX = bars ? 0 : 2;
  const padY = 2.5;
  const slot = w / shown.length;
  const xOf = (i: number) => (bars ? slot * i + slot / 2 : padX + (i / (shown.length - 1)) * (w - padX * 2));
  const yOf = (v: number) => h - padY - ((v - min) / span) * (h - padY * 2);
  const pts = shown.map((v, i) => [xOf(i), yOf(v)] as const);
  const line = monotonePath(pts);
  const drawn = seen || reduced;
  const transition = (what: string, ms: number, ease = EASE_OUT) => (reduced ? undefined : `${what} ${ms}ms ${ease}`);
  const at = active ?? (showLast && !bars ? shown.length - 1 : null);
  const point = at != null ? pts[at] : undefined;

  const onPointer = (event: React.PointerEvent<HTMLSpanElement>) => {
    if (!scrub) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const i = bars ? Math.floor(x / slot) : Math.round(((x - padX) / Math.max(1, w - padX * 2)) * (shown.length - 1));
    setActive(Math.max(0, Math.min(shown.length - 1, i)));
  };

  return (
    <span
      ref={ref}
      role="img"
      aria-label={label ?? `Trend from ${fmt(values[0]!)} to ${fmt(values[values.length - 1]!)}`}
      data-slot="sparkline"
      data-variant={variant}
      data-tone={ink}
      data-chart-mode={patternMode}
      onPointerMove={onPointer}
      onPointerDown={onPointer}
      onPointerLeave={() => setActive(null)}
      className={cn(
        "relative inline-block h-6 w-20 shrink-0 align-middle",
        scrub && "touch-pan-y",
        MICRO_TONE[ink],
        className,
      )}
      {...props}
    >
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden
      >
        {(variant === "area" || bars) && patternMode !== "default" && (
          <defs>
            {patternMode === "dot" ? (
              <pattern id={`${gradientId}-pat`} width={4} height={4} patternUnits="userSpaceOnUse">
                <circle cx={2} cy={2} r={1} fill="currentColor" />
              </pattern>
            ) : (
              <pattern id={`${gradientId}-pat`} width={4} height={4} patternUnits="userSpaceOnUse">
                <rect
                  x={0}
                  y={0}
                  width={1.5}
                  height={1.5}
                  fill="currentColor"
                  fillOpacity={0.9}
                  shapeRendering="crispEdges"
                />
                <rect
                  x={2}
                  y={2}
                  width={1.5}
                  height={1.5}
                  fill="currentColor"
                  fillOpacity={0.9}
                  shapeRendering="crispEdges"
                />
                <rect
                  x={2}
                  y={0}
                  width={1.5}
                  height={1.5}
                  fill="currentColor"
                  fillOpacity={0.35}
                  shapeRendering="crispEdges"
                />
                <rect
                  x={0}
                  y={2}
                  width={1.5}
                  height={1.5}
                  fill="currentColor"
                  fillOpacity={0.35}
                  shapeRendering="crispEdges"
                />
              </pattern>
            )}
          </defs>
        )}
        {bars ? (
          shown.map((v, i) => {
            const top = yOf(v);
            const gap = Math.min(2, slot * 0.28);
            return (
              <rect
                key={i}
                data-slot="sparkline-bar"
                x={slot * i + gap / 2}
                y={Math.min(top, h - 1.5)}
                width={Math.max(0.5, slot - gap)}
                height={Math.max(1.5, h - top)}
                rx={patternMode === "dither" ? 0 : 1}
                fill={patternMode !== "default" ? `url(#${gradientId}-pat)` : "currentColor"}
                fillOpacity={active == null ? (i === shown.length - 1 ? 1 : 0.4) : i === active ? 1 : 0.3}
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "bottom",
                  transform: drawn ? "none" : "scaleY(0)",
                  transition: reduced
                    ? undefined
                    : `transform 700ms ${EASE_OUT} ${i * 28}ms, fill-opacity 160ms ${EASE_OUT}`,
                }}
              />
            );
          })
        ) : (
          <>
            {variant === "area" && (
              <>
                {patternMode === "default" && (
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="currentColor" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                )}
                <path
                  data-slot="sparkline-area"
                  d={`${line} L${pts[pts.length - 1]![0].toFixed(2)} ${h} L${pts[0]![0].toFixed(2)} ${h} Z`}
                  fill={patternMode !== "default" ? `url(#${gradientId}-pat)` : `url(#${gradientId})`}
                  fillOpacity={patternMode !== "default" ? 0.55 : 1}
                  style={{ opacity: drawn ? 1 : 0, transition: transition("opacity", 900) }}
                />
              </>
            )}
            <path
              data-slot="sparkline-line"
              d={line}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.35}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={drawn ? 0 : 1}
              style={{ transition: transition("stroke-dashoffset", 1200) }}
            />
          </>
        )}
        {active != null && point && (
          <line
            data-slot="sparkline-scrubber"
            x1={point[0]}
            x2={point[0]}
            y1={0}
            y2={h}
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeWidth={1}
            strokeDasharray="2 2"
          />
        )}
      </svg>
      {point && !bars && (
        <span
          aria-hidden
          data-slot="sparkline-dot"
          className="pointer-events-none absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current shadow-[0_0_0_1.5px_var(--color-surface-raised)]"
          style={{
            left: point[0],
            top: point[1],
            opacity: drawn ? 1 : 0,
            transition: reduced
              ? undefined
              : `left 260ms ${EASE_THROW}, top 260ms ${EASE_THROW}, opacity 300ms ${EASE_OUT} ${active == null ? 900 : 0}ms`,
          }}
        />
      )}
      {active != null && point && (
        <span
          aria-hidden
          data-slot="sparkline-readout"
          className="pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 rounded-sm bg-surface-raised surface-raised px-1 py-px text-[10px] leading-tight font-medium whitespace-nowrap text-foreground tabular-nums shadow-[0_0_0_1px_var(--color-line)]"
          style={{ left: Math.max(14, Math.min(w - 14, point[0])) }}
        >
          {labels?.[active] ? <span className="text-muted-foreground">{labels[active]} </span> : null}
          {format(values[active] ?? 0)}
        </span>
      )}
    </span>
  );
}

/* ── spark bars ────────────────────────────────────────────────────────── */

export interface SparkBarsProps extends Omit<React.ComponentProps<"span">, "children"> {
  values: readonly number[];
  tone?: SparkTone;
  /** The bar drawn at full ink; the others are faded. Default "last". */
  highlight?: "last" | "max" | "all" | number;
  /** Fixed top of the scale; default the largest value. */
  max?: number;
  label?: string;
  /** Material effect (`dot` / `dither` apply pattern fills). Default `"inherit"`. */
  effect?: EffectProp;
}

/**
 * A row of bars on a shared baseline. Heights are relative to the window's
 * maximum, so a quiet series still reads at full scale; a zero gets a stub, so
 * it reads as "none" rather than as missing. They rise in on first view.
 */
function SparkBars({
  values,
  tone = "primary",
  highlight = "last",
  max,
  label,
  effect = "inherit",
  className,
  ...props
}: SparkBarsProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const patId = `sbars-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const activeEffect = useActiveEffect(effect);
  const patternMode = activeEffect === "dot" ? "dot" : activeEffect === "dither" ? "dither" : "default";
  const reduced = useReducedMotion();
  const seen = useSeen(ref);
  if (values.length === 0) return null;
  const top = max ?? Math.max(...values, 0);
  const peak = values.indexOf(Math.max(...values));
  const on = (i: number) =>
    highlight === "all" ||
    (highlight === "last" && i === values.length - 1) ||
    (highlight === "max" && i === peak) ||
    highlight === i;
  const w = SPARK_W / values.length;
  const gap = Math.min(2, w * 0.25);
  return (
    <span
      ref={ref}
      role="img"
      aria-label={label ?? `${values.length} bars, latest ${fmt(values[values.length - 1]!)}`}
      data-slot="spark-bars"
      data-chart-mode={patternMode}
      className={cn("inline-block h-6 w-20 shrink-0 align-middle", MICRO_TONE[trendTone(values, tone)], className)}
      {...props}
    >
      <svg viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" className="size-full" aria-hidden>
        {patternMode !== "default" && (
          <defs>
            {patternMode === "dot" ? (
              <pattern id={patId} width={4} height={4} patternUnits="userSpaceOnUse">
                <circle cx={2} cy={2} r={1.1} fill="currentColor" />
              </pattern>
            ) : (
              <pattern id={patId} width={4} height={4} patternUnits="userSpaceOnUse">
                <rect x={0} y={0} width={2} height={2} fill="currentColor" shapeRendering="crispEdges" />
                <rect x={2} y={2} width={2} height={2} fill="currentColor" shapeRendering="crispEdges" />
              </pattern>
            )}
          </defs>
        )}
        {values.map((v, i) => {
          const h = top > 0 ? Math.max(1.5, (Math.max(0, v) / top) * SPARK_H) : 1.5;
          return (
            <rect
              key={i}
              data-slot="spark-bars-bar"
              x={i * w + gap / 2}
              y={SPARK_H - h}
              width={Math.max(0.5, w - gap)}
              height={h}
              rx={patternMode === "dither" ? 0 : 0.75}
              fill={patternMode !== "default" ? `url(#${patId})` : "currentColor"}
              fillOpacity={on(i) ? 1 : 0.35}
              style={{
                transformBox: "fill-box",
                transformOrigin: "bottom",
                transform: seen || reduced ? "none" : "scaleY(0)",
                transition: reduced ? undefined : `transform 700ms ${EASE_OUT} ${i * 28}ms`,
              }}
            />
          );
        })}
      </svg>
    </span>
  );
}

/* ── meter ─────────────────────────────────────────────────────────────── */

export interface MeterThresholds {
  /** At or above: warning ink. */
  warning?: number;
  /** At or above: destructive ink. */
  danger?: number;
}

/** The tone a value earns against thresholds (in the value's own unit). */
export function thresholdTone(value: number, thresholds: MeterThresholds | undefined, base: MicroTone): MicroTone {
  if (thresholds?.danger != null && value >= thresholds.danger) return "destructive";
  if (thresholds?.warning != null && value >= thresholds.warning) return "warning";
  return base;
}

export interface MeterProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: number;
  max?: number;
  tone?: MicroTone;
  /** Switch to warning / destructive ink past these values. */
  thresholds?: MeterThresholds;
  size?: "sm" | "md" | "lg";
  label?: string;
  /** Material effect (`dot` / `dither` apply textured fills). Default `"inherit"`. */
  effect?: EffectProp;
}

/** A thin horizontal gauge: the fill says the level, the rail is the same ink, faded. */
function Meter({
  value,
  max = 100,
  tone = "primary",
  thresholds,
  size = "md",
  label,
  effect = "inherit",
  className,
  ...props
}: MeterProps) {
  const activeEffect = useActiveEffect(effect);
  const ratio = clamp01(value / (max || 1));
  const ink = thresholdTone(value, thresholds, tone);
  return (
    <span
      role="meter"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
      data-slot="meter"
      data-tone={ink}
      data-chart-mode={activeEffect === "dot" ? "dot" : activeEffect === "dither" ? "dither" : "default"}
      className={cn(
        "relative block w-full overflow-hidden rounded-full",
        size === "sm" ? "h-1" : size === "lg" ? "h-2.5" : "h-1.5",
        MICRO_TONE[ink] || "text-primary",
        className,
      )}
      {...props}
    >
      <span aria-hidden data-slot="meter-track" className="absolute inset-0 bg-current opacity-15" />
      <span
        aria-hidden
        data-slot="meter-fill"
        className={cn(
          "absolute inset-y-0 left-0 rounded-full bg-current transition-[width] duration-base ease-enter",
          activeEffect === "dot" &&
            "[mask-image:radial-gradient(circle,currentColor_1px,transparent_1.4px)] [mask-size:4px_4px]",
          activeEffect === "dither" &&
            "rounded-none [mask-image:conic-gradient(currentColor_25%,transparent_0_50%,currentColor_0_75%,transparent_0)] [mask-size:4px_4px]",
        )}
        style={{ width: `${ratio * 100}%` }}
      />
    </span>
  );
}

/* ── progress ring ─────────────────────────────────────────────────────── */

export interface ProgressRingProps extends React.ComponentProps<"span"> {
  value: number;
  max?: number;
  /** Outer diameter in px. Default 36. */
  size?: number;
  /** Stroke width in px. Default 4. */
  thickness?: number;
  tone?: MicroTone;
  thresholds?: MeterThresholds;
  label?: string;
}

/**
 * One ring that fills to value / max. With max 0 it draws only the track: a
 * full sweep at 0/0 would read as "all done" when the truth is "nothing here".
 * Children sit in the middle (a number, an icon).
 */
function ProgressRing({
  value,
  max = 100,
  size = 36,
  thickness = 4,
  tone = "primary",
  thresholds,
  label,
  className,
  style,
  children,
  ...props
}: ProgressRingProps) {
  const ratio = max > 0 ? clamp01(value / max) : 0;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const ink = thresholdTone(value, thresholds, tone);
  return (
    <span
      role="img"
      aria-label={label ?? `${fmt(value)} of ${fmt(max)}`}
      data-slot="progress-ring"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center align-middle",
        MICRO_TONE[ink],
        className,
      )}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle
          data-slot="progress-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.15}
          strokeWidth={thickness}
        />
        {max > 0 && (
          <circle
            data-slot="progress-ring-fill"
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - ratio)}
            className="transition-[stroke-dashoffset] duration-slower ease-enter"
          />
        )}
      </svg>
      {children != null && (
        <span
          data-slot="progress-ring-label"
          className="absolute inset-0 flex items-center justify-center text-center text-[0.65rem] leading-none font-medium text-foreground tabular-nums"
        >
          {children}
        </span>
      )}
    </span>
  );
}

/* ── rings ─────────────────────────────────────────────────────────────── */

export interface RingItem {
  label: string;
  /** 0–1; clamped to a full turn. */
  ratio: number;
  tone?: MicroTone;
}

const RING_TONES: MicroTone[] = ["chart-1", "chart-2", "chart-3"];

export interface RingsProps extends React.ComponentProps<"span"> {
  /** Outermost first; three at most. */
  items: readonly RingItem[];
  size?: number;
  thickness?: number;
  label?: string;
}

/** Concentric rings, each filling to its ratio, with any centre (a big number). */
function Rings({ items, size = 72, thickness, label, className, style, children, ...props }: RingsProps) {
  const rings = items.slice(0, 3);
  const stroke = thickness ?? Math.max(3, size / 12);
  const gap = Math.max(1.5, stroke / 3);
  const radiusOf = (i: number) => size / 2 - stroke / 2 - i * (stroke + gap);
  return (
    <span
      role="img"
      aria-label={label ?? rings.map((r) => `${r.label} ${Math.round(r.ratio * 100)}%`).join(", ")}
      data-slot="rings"
      className={cn("relative inline-flex shrink-0 items-center justify-center align-middle", className)}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        {rings.map((ring, i) => {
          const r = radiusOf(i);
          const c = 2 * Math.PI * r;
          return (
            <g key={ring.label} data-slot="rings-ring" className={MICRO_TONE[ring.tone ?? RING_TONES[i]!]}>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.15}
                strokeWidth={stroke}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * (1 - clamp01(ring.ratio))}
                className="transition-[stroke-dashoffset] duration-slower ease-enter"
              />
            </g>
          );
        })}
      </svg>
      {children != null && (
        <span
          data-slot="rings-label"
          className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none"
        >
          {children}
        </span>
      )}
    </span>
  );
}

/* ── donut ─────────────────────────────────────────────────────────────── */

export interface DonutSlice {
  label: string;
  value: number;
  /** Any CSS colour, best a theme variable; default the categorical slots in order. */
  color?: string;
}

export interface DonutProps extends React.ComponentProps<"span"> {
  data: readonly DonutSlice[];
  size?: number;
  /** Ring width as a share of the radius, 0–1. Default 0.3. */
  thickness?: number;
  /** Hovered slice index (controlled). */
  active?: number | null;
  defaultActive?: number | null;
  onActiveChange?: (index: number | null) => void;
  label?: string;
}

/**
 * A donut drawn as one dashed circle per slice, with a hair of gap so
 * neighbours never merge. The hovered slice thickens; the others fade.
 */
function Donut({
  data,
  size = 72,
  thickness = 0.3,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  label,
  className,
  style,
  children,
  ...props
}: DonutProps) {
  const [inner, setInner] = React.useState<number | null>(defaultActive);
  const active = activeProp !== undefined ? activeProp : inner;
  const setActive = (i: number | null) => {
    setInner(i);
    onActiveChange?.(i);
  };
  const total = data.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  const stroke = 50 * thickness;
  const r = 50 - stroke / 2 - 2;
  let acc = 0;
  return (
    <span
      role="img"
      aria-label={
        label ?? data.map((s) => `${s.label} ${Math.round((Math.max(0, s.value) / total) * 100)}%`).join(", ")
      }
      data-slot="donut"
      className={cn("relative inline-flex shrink-0 items-center justify-center align-middle", className)}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full -rotate-90"
        onMouseLeave={() => setActive(null)}
        aria-hidden
      >
        {data.map((s, i) => {
          const frac = Math.max(0, s.value) / total;
          const start = acc;
          acc += frac;
          const on = active === i;
          return (
            <circle
              key={s.label}
              data-slot="donut-slice"
              data-active={on || undefined}
              cx={50}
              cy={50}
              r={r}
              fill="none"
              stroke={s.color ?? CATEGORICAL[i % CATEGORICAL.length]}
              strokeWidth={on ? stroke + 4 : stroke}
              pathLength={1}
              strokeDasharray={`${Math.max(0, frac - (data.length > 1 ? 0.008 : 0))} 1`}
              strokeDashoffset={-start}
              opacity={active == null || on ? 1 : 0.4}
              className="transition-[stroke-width,opacity] duration-base ease-enter"
              onMouseEnter={() => setActive(i)}
            >
              <title>{`${s.label}: ${fmt(s.value)}`}</title>
            </circle>
          );
        })}
      </svg>
      {children != null && (
        <span
          data-slot="donut-label"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center leading-none"
        >
          {children}
        </span>
      )}
    </span>
  );
}

/* ── delta chip ────────────────────────────────────────────────────────── */

export interface DeltaChipProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** The signed change (e.g. 12.4 for +12.4 %). */
  value: number;
  /** Formats the magnitude; default `<n>%`. */
  format?: (abs: number) => string;
  /** A fall is good news (costs, latency): down reads success, up destructive. */
  invert?: boolean;
  /** Overrides the colour the sign would give. */
  tone?: "success" | "destructive" | "warning" | "info" | "neutral";
  /** "chip" = tinted pill; "text" = coloured text only. Default "chip". */
  variant?: "chip" | "text";
  label?: string;
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

const DELTA_TINT = {
  neutral: { chip: "bg-muted text-muted-foreground", text: "text-muted-foreground" },
  success: { chip: "bg-success/10 text-success", text: "text-success" },
  destructive: { chip: "bg-destructive/10 text-destructive", text: "text-destructive" },
  warning: { chip: "bg-warning/15 text-warning-ink", text: "text-warning-ink" },
  info: { chip: "bg-info/12 text-info", text: "text-info" },
} as const;

/** ▲ / ▼ and the signed change; up is good unless `invert`. */
function DeltaChip({
  value,
  format = (n) => `${fmt(Number(n.toFixed(1)))}%`,
  invert = false,
  tone,
  variant = "chip",
  label,
  effect = "inherit",
  className,
  ...props
}: DeltaChipProps) {
  const good = invert ? value < 0 : value > 0;
  const t = tone ?? (value === 0 ? "neutral" : good ? "success" : "destructive");
  const Icon = value === 0 ? Minus : ArrowUp;
  return (
    <span
      data-slot="delta-chip"
      data-trend={value > 0 ? "up" : value < 0 ? "down" : "flat"}
      {...(variant === "chip" ? effectProps(effect) : {})}
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 text-xs font-medium whitespace-nowrap tabular-nums",
        variant === "chip" && cn("rounded-pill px-1.5 py-0.5", effectClass(effect)),
        DELTA_TINT[t][variant],
        className,
      )}
      {...props}
    >
      <Icon
        aria-hidden
        className={cn(
          "size-3 transition-transform duration-slow ease-[cubic-bezier(0.34,1.36,0.64,1)]",
          value < 0 && "rotate-180",
        )}
      />
      <span aria-hidden>{format(Math.abs(value))}</span>
      <span className="sr-only">
        {label ?? `${value > 0 ? "Up" : value < 0 ? "Down" : "No change,"} ${format(Math.abs(value))}`}
      </span>
    </span>
  );
}

/* ── heatmap ───────────────────────────────────────────────────────────── */

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export interface HeatmapProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** One array per row (e.g. 7 days × 24 hours). */
  values: readonly (readonly number[])[];
  /** Default Mon…Sun. */
  rowLabels?: readonly string[];
  /** Labels under the columns; `null` leaves a column unlabelled. Default every 6th hour. */
  columnLabels?: readonly (string | null)[];
  tone?: MicroTone;
  /** Names a cell in its tooltip and the readout. */
  describe?: (row: number, col: number, value: number) => string;
  /** Show the hovered cell (or the peak) above the grid. Default true. */
  readout?: boolean;
  label?: string;
  /** Material effect (`dot` renders circular cells; `dither` renders crisp pixels). Default `"inherit"`. */
  effect?: EffectProp;
}

/** [row, column] of the largest positive value, or null. */
function peakOf(values: readonly (readonly number[])[]): [number, number] | null {
  let at: [number, number] | null = null;
  let best = 0;
  for (let r = 0; r < values.length; r++) {
    const row = values[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      const v = row[c] ?? 0;
      if (v > best) {
        best = v;
        at = [r, c];
      }
    }
  }
  return at;
}

/**
 * A grid of cells whose ink grows with the value (zero stays the muted
 * ground). Hover reads a cell; at rest the readout names the peak.
 */
function Heatmap({
  values,
  rowLabels = WEEKDAYS,
  columnLabels,
  tone = "primary",
  describe,
  readout = true,
  label,
  effect = "inherit",
  className,
  ...props
}: HeatmapProps) {
  const activeEffect = useActiveEffect(effect);
  const [hover, setHover] = React.useState<[number, number] | null>(null);
  const cols = Math.max(0, ...values.map((r) => r.length));
  const top = Math.max(0, ...values.flat());
  const peak = peakOf(values);
  const name = (r: number, c: number) => {
    const v = values[r]?.[c] ?? 0;
    return describe ? describe(r, c, v) : `${rowLabels[r] ?? r + 1} ${String(c).padStart(2, "0")}:00 — ${fmt(v)}`;
  };
  const shown = hover ?? peak;
  const colLabels = columnLabels ?? Array.from({ length: cols }, (_, c) => (c % 6 === 0 ? String(c) : null));
  return (
    <div data-slot="heatmap" className={cn("flex min-w-0 flex-col gap-1.5", MICRO_TONE[tone], className)} {...props}>
      {readout && (
        <div data-slot="heatmap-readout" aria-live="polite" className="h-4 text-xs text-muted-foreground tabular-nums">
          {shown ? `${hover ? "" : "Peak: "}${name(shown[0], shown[1])}` : "No activity"}
        </div>
      )}
      <div
        role="img"
        aria-label={label ?? (peak ? `Heatmap, peak ${name(peak[0], peak[1])}` : "Heatmap, no activity")}
        className="grid w-fit max-w-full gap-0.5"
        style={{ gridTemplateColumns: `auto repeat(${cols}, minmax(0, var(--heatmap-cell, 1rem)))` }}
        onMouseLeave={() => setHover(null)}
      >
        {values.map((row, r) => (
          <React.Fragment key={rowLabels[r] ?? r}>
            <span
              data-slot="heatmap-row-label"
              className="pr-1.5 text-[0.65rem] leading-none text-muted-foreground self-center"
            >
              {rowLabels[r]}
            </span>
            {Array.from({ length: cols }, (_, c) => {
              const v = row[c] ?? 0;
              const on = hover?.[0] === r && hover[1] === c;
              return (
                <span
                  key={c}
                  data-slot="heatmap-cell"
                  data-active={on || undefined}
                  title={name(r, c)}
                  onMouseEnter={() => setHover([r, c])}
                  className={cn(
                    "relative aspect-square overflow-hidden bg-muted transition-transform duration-fast",
                    activeEffect === "dot"
                      ? "rounded-full"
                      : activeEffect === "dither"
                        ? "rounded-none"
                        : "rounded-[2px]",
                    on && "ring-1 ring-foreground/60",
                  )}
                >
                  {v > 0 && top > 0 && (
                    <span className="absolute inset-0 bg-current" style={{ opacity: 0.15 + 0.85 * (v / top) }} />
                  )}
                </span>
              );
            })}
          </React.Fragment>
        ))}
        <span />
        {colLabels.slice(0, cols).map((l, c) => (
          <span
            key={c}
            data-slot="heatmap-column-label"
            className="overflow-visible text-[0.65rem] leading-none whitespace-nowrap text-muted-foreground"
          >
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

export { DeltaChip, Donut, Heatmap, Meter, ProgressRing, Rings, SparkBars, Sparkline };
