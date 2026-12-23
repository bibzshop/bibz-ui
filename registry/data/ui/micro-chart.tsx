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
 * They are drawn in the page's render (dots, pixels, dither…) like the big charts:
 * an area fades by density, a narrow bar becomes a column of whole marks, a ring a
 * circle of them. `mode="default"` keeps one plain.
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
import { useThemeRole } from "@/registry/core/lib/live-theme";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import {
  type FillMark,
  type FillMode,
  fillMask,
  hasRoom,
  seriesDensity,
  useFillInk,
  useFillMode,
} from "@/registry/data/lib/effect-fill";
import { FinePattern, markColumn, RenderPattern, RingArc, svgId } from "@/registry/data/lib/render-pattern";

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

/** Eight fixed identity colours, the same in every style, for a set too large for the theme's own series. */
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

/**
 * The colour of slice `index` out of `count`. Up to five, the style's own
 * series (`--chart-1…5`), so a monochrome style stays monochrome; past five,
 * its inks would repeat, and the categorical slots take over.
 */
export const sliceColor = (index: number, count: number): string =>
  count <= 5 ? `var(--chart-${index + 1})` : (CATEGORICAL[index % CATEGORICAL.length] as string);

const fmt = (n: number) => n.toLocaleString("en", { maximumFractionDigits: 2 });
const clamp01 = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);

/* ── motion helpers ────────────────────────────────────────────────────── */

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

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

/** `values`, tweened over 420 ms when they change (same length); at once otherwise. */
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
      const t = Math.min(1, (now - t0) / 420);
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

/** The line through the points, in the style's curve (`--chart-curve`). */
function linePath(pts: readonly (readonly [number, number])[], curve: string): string {
  if (curve !== "linear" && curve !== "step") return monotonePath(pts);
  let d = "";
  let last: readonly [number, number] | undefined;
  for (const point of pts) {
    const [x, y] = point;
    if (!last) d = `M${x.toFixed(2)} ${y.toFixed(2)}`;
    else if (curve === "linear") d += ` L${x.toFixed(2)} ${y.toFixed(2)}`;
    else d += ` H${((last[0] + x) / 2).toFixed(2)} V${y.toFixed(2)} H${x.toFixed(2)}`;
    last = point;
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
  /** What the fill is drawn with. Default: the page's render. */
  mode?: FillMode;
  /** Material effect (`dot` / `dither` pick that render). Default `"inherit"`. */
  effect?: EffectProp;
}

/**
 * A thin line in the style's curve drawn in pixel space (crisp at any size), that draws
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
  mode: modeProp,
  effect = "inherit",
  className,
  ...props
}: SparklineProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const fillId = `spark-${svgId(React.useId())}`;
  const mode = useFillMode(modeProp, effect);
  const dim = useFillInk();
  const curve = useThemeRole("--chart-curve", "monotone");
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
  const line = linePath(pts, curve);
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
      data-chart-mode={mode}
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
        {bars && <FinePattern id={fillId} mode={mode} ink={dim} />}
        {bars ? (
          shown.map((v, i) => {
            const top = Math.min(yOf(v), h - 1.5);
            const gap = Math.min(2, slot * 0.28);
            const width = Math.max(0.5, slot - gap);
            const x = slot * i + gap / 2;
            return (
              <MicroBar
                key={i}
                data-slot="sparkline-bar"
                mode={mode}
                x={x}
                foot={h}
                width={width}
                height={h - top}
                fillOpacity={active == null ? (i === shown.length - 1 ? 1 : 0.4) : i === active ? 1 : 0.3}
                risen={drawn}
                still={reduced}
                delay={i * 16}
                paint={`url(#${fillId})`}
              />
            );
          })
        ) : (
          <>
            {variant === "area" && (
              <>
                <defs>
                  {mode === "default" ? (
                    <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0"
                        stopColor="currentColor"
                        style={{ stopOpacity: "calc(var(--chart-wash) * 1.3)" }}
                      />
                      <stop offset="1" stopColor="currentColor" stopOpacity={0} />
                    </linearGradient>
                  ) : (
                    <RenderPattern id={fillId} render={mode} density={0.85 * dim} ramp={{ top: 0, height: h }} />
                  )}
                </defs>
                <path
                  data-slot="sparkline-area"
                  d={`${line} L${pts[pts.length - 1]![0].toFixed(2)} ${h} L${pts[0]![0].toFixed(2)} ${h} Z`}
                  fill={`url(#${fillId})`}
                  style={{ opacity: drawn ? 1 : 0, transition: transition("opacity", 500) }}
                />
              </>
            )}
            <path
              data-slot="sparkline-line"
              d={line}
              fill="none"
              stroke="currentColor"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={drawn ? 0 : 1}
              style={{
                strokeWidth: "calc(var(--chart-line-width) * 0.75)",
                strokeLinecap: "var(--chart-line-cap)" as "round",
                transition: transition("stroke-dashoffset", 700),
              }}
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
          className="pointer-events-none absolute -top-[3px] -left-[3px] size-1.5 rounded-full bg-current ring-[1.5px] ring-card"
          style={{
            transform: `translate(${point[0].toFixed(1)}px, ${point[1].toFixed(1)}px)`,
            opacity: drawn ? 1 : 0,
            transition: reduced
              ? undefined
              : `transform 120ms ${EASE_OUT}, opacity 200ms ${EASE_OUT} ${active == null ? 500 : 0}ms`,
          }}
        />
      )}
      {active != null && point && (
        <span
          aria-hidden
          data-slot="sparkline-readout"
          className="pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 rounded-[min(var(--overlay-radius),0.375rem)] bg-inverse px-1.5 py-0.5 text-2xs leading-tight font-medium whitespace-nowrap text-inverse-foreground tabular-nums"
          style={{ left: Math.max(14, Math.min(w - 14, point[0])) }}
        >
          {labels?.[active] ? <span className="opacity-70">{labels[active]} </span> : null}
          {format(values[active] ?? 0)}
        </span>
      )}
    </span>
  );
}

/* ── spark bars ────────────────────────────────────────────────────────── */

/** One bar on its foot: the style's corner, or a column of whole marks in a render. */
function MicroBar({
  mode,
  x,
  foot,
  width,
  height,
  fillOpacity,
  risen,
  still,
  delay,
  paint,
  ...props
}: {
  "data-slot": string;
  /** The pattern of a render whose marks are too fine for a column. */
  paint?: string;
  mode: FillMark;
  x: number;
  foot: number;
  width: number;
  height: number;
  fillOpacity: number;
  risen: boolean;
  still: boolean;
  delay: number;
}) {
  const marks = markColumn(mode, x, foot, width, height, foot);
  const style: React.CSSProperties = {
    transformBox: "fill-box",
    transformOrigin: "bottom",
    transform: risen ? "none" : "scaleY(0)",
    transition: still ? undefined : `transform 420ms ${EASE_OUT} ${delay}ms, fill-opacity 120ms ${EASE_OUT}`,
  };
  if (marks) return <path {...props} d={marks} fill="currentColor" fillOpacity={fillOpacity} style={style} />;
  return (
    <rect
      {...props}
      x={x}
      y={foot - height}
      width={width}
      height={height}
      fill={paint && hasRoom(mode, width) ? paint : "currentColor"}
      fillOpacity={fillOpacity}
      style={
        {
          ...style,
          rx: `min(var(--chart-bar-radius), ${Math.min(1.5, width / 4).toFixed(2)}px)`,
        } as React.CSSProperties
      }
    />
  );
}

export interface SparkBarsProps extends Omit<React.ComponentProps<"span">, "children"> {
  values: readonly number[];
  tone?: SparkTone;
  /** The bar drawn at full ink; the others are faded. Default "last". */
  highlight?: "last" | "max" | "all" | number;
  /** Fixed top of the scale; default the largest value. */
  max?: number;
  label?: string;
  /** What the bars are drawn with. Default: the page's render. */
  mode?: FillMode;
  /** Material effect (`dot` / `dither` pick that render). Default `"inherit"`. */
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
  mode: modeProp,
  effect = "inherit",
  className,
  ...props
}: SparkBarsProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const mode = useFillMode(modeProp, effect);
  const dim = useFillInk();
  const fillId = `bars-${svgId(React.useId())}`;
  const [boxW, boxH] = useBox(ref, [80, 24]);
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
  const w = boxW / values.length;
  const gap = Math.min(2, w * 0.25);
  return (
    <span
      ref={ref}
      role="img"
      aria-label={label ?? `${values.length} bars, latest ${fmt(values[values.length - 1]!)}`}
      data-slot="spark-bars"
      data-chart-mode={mode}
      className={cn("inline-block h-6 w-20 shrink-0 align-middle", MICRO_TONE[trendTone(values, tone)], className)}
      {...props}
    >
      <svg width={boxW} height={boxH} viewBox={`0 0 ${boxW} ${boxH}`} className="size-full" aria-hidden>
        <FinePattern id={fillId} mode={mode} ink={dim} />
        {values.map((v, i) => (
          <MicroBar
            key={i}
            data-slot="spark-bars-bar"
            mode={mode}
            x={i * w + gap / 2}
            foot={boxH}
            width={Math.max(0.5, w - gap)}
            height={top > 0 ? Math.max(1.5, (Math.max(0, v) / top) * boxH) : 1.5}
            fillOpacity={on(i) ? 1 : 0.35}
            risen={seen || reduced}
            still={reduced}
            delay={i * 16}
            paint={`url(#${fillId})`}
          />
        ))}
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
  /** What the fill is drawn with. Default: the page's render. */
  mode?: FillMode;
  /** Material effect (`dot` / `dither` pick that render). Default `"inherit"`. */
  effect?: EffectProp;
}

const METER_H = { sm: 4, md: 6, lg: 10 } as const;

/** A thin horizontal gauge: the fill says the level, the rail is the same ink, faded. */
function Meter({
  value,
  max = 100,
  tone = "primary",
  thresholds,
  size = "md",
  label,
  mode: modeProp,
  effect = "inherit",
  className,
  ...props
}: MeterProps) {
  const mode = useFillMode(modeProp, effect);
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
      data-chart-mode={mode}
      className={cn(
        "relative block w-full overflow-hidden rounded-(--progress-radius)",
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
          "absolute inset-y-0 left-0 bg-current transition-[width] duration-base ease-enter",
          mode === "default" && "rounded-[inherit]",
        )}
        style={{ width: `${ratio * 100}%`, mask: fillMask(mode, { across: METER_H[size], cap: "right" }) }}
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
  /** What the stroke is drawn with. Default: the page's render. */
  mode?: FillMode;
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
  mode: modeProp,
  className,
  style,
  children,
  ...props
}: ProgressRingProps) {
  const mode = useFillMode(modeProp);
  const ratio = max > 0 ? clamp01(value / max) : 0;
  const r = (size - thickness) / 2;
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
          <RingArc slot="progress-ring-fill" size={size} r={r} thickness={thickness} ratio={ratio} mode={mode} />
        )}
      </svg>
      {children != null && (
        <span
          data-slot="progress-ring-label"
          className="absolute inset-0 flex items-center justify-center text-center text-2xs leading-none font-medium text-foreground tabular-nums"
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
  /** What the strokes are drawn with. Default: the page's render. */
  mode?: FillMode;
}

/** Concentric rings, each filling to its ratio, with any centre (a big number). */
function Rings({
  items,
  size = 72,
  thickness,
  label,
  mode: modeProp,
  className,
  style,
  children,
  ...props
}: RingsProps) {
  const mode = useFillMode(modeProp);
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
              <RingArc size={size} r={r} thickness={stroke} ratio={clamp01(ring.ratio)} mode={mode} />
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
  /** What the slices are drawn with. Default: the page's render. */
  mode?: FillMode;
}

/** A slice of ring between two turns (0-1, from the top, clockwise). */
function slicePath(c: number, outer: number, inner: number, from: number, to: number): string {
  if (to - from >= 0.9999) {
    const ring = (r: number, sweep: 0 | 1) =>
      `M${c} ${c - r}A${r} ${r} 0 1 ${sweep} ${c} ${c + r}A${r} ${r} 0 1 ${sweep} ${c} ${c - r}Z`;
    return ring(outer, 1) + ring(inner, 0);
  }
  const at = (r: number, turn: number) => {
    const a = (turn - 0.25) * 2 * Math.PI;
    return `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
  };
  const large = to - from > 0.5 ? 1 : 0;
  return `M${at(outer, from)}A${outer} ${outer} 0 ${large} 1 ${at(outer, to)}L${at(inner, to)}A${inner} ${inner} 0 ${large} 0 ${at(inner, from)}Z`;
}

/**
 * A donut with a hair of gap so neighbours never merge. The hovered slice steps out;
 * the others fade. In a render the slices also differ by density, inside an outline.
 */
function Donut({
  data,
  size = 72,
  thickness = 0.3,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  label,
  mode: modeProp,
  className,
  style,
  children,
  ...props
}: DonutProps) {
  const id = `donut-${svgId(React.useId())}`;
  const page = useFillMode(modeProp);
  const dim = useFillInk();
  const [inner, setInner] = React.useState<number | null>(defaultActive);
  const active = activeProp !== undefined ? activeProp : inner;
  const setActive = (i: number | null) => {
    setInner(i);
    onActiveChange?.(i);
  };
  const total = data.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  // Drawn in px, so the marks keep the page's lattice. The margin is the hovered slice's.
  const outer = size / 2 - Math.max(1.5, size * 0.02);
  const inside = outer - (size / 2) * thickness;
  const mode = page !== "default" && hasRoom(page, (outer - inside) * 1.5) ? page : "default";
  const gap = data.length > 1 ? 1.5 / (2 * Math.PI * outer) : 0;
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
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 overflow-visible"
        onPointerLeave={() => setActive(null)}
        aria-hidden
      >
        {mode !== "default" && (
          <defs>
            {data.map((s, i) => (
              <RenderPattern
                key={s.label}
                id={`${id}-${i}`}
                render={mode}
                color={s.color ?? sliceColor(i, data.length)}
                density={seriesDensity(i, data.length) * dim}
              />
            ))}
          </defs>
        )}
        {data.map((s, i) => {
          const frac = Math.max(0, s.value) / total;
          const from = acc;
          acc += frac;
          if (frac === 0) return null;
          const on = active === i;
          const color = s.color ?? sliceColor(i, data.length);
          return (
            <path
              key={s.label}
              data-slot="donut-slice"
              data-active={on || undefined}
              d={slicePath(size / 2, outer, inside, from + gap / 2, Math.max(from + gap / 2, from + frac - gap / 2))}
              fill={mode === "default" ? color : `url(#${id}-${i})`}
              stroke={mode === "default" ? undefined : color}
              opacity={active == null || on ? 1 : 0.4}
              className="origin-center transition-[transform,opacity] duration-fast ease-enter data-active:scale-[1.04]"
              onPointerEnter={() => setActive(i)}
            >
              <title>{`${s.label}: ${fmt(s.value)}`}</title>
            </path>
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
  warning: { chip: "bg-warning/15 text-warning", text: "text-warning" },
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
  /** What the cells are drawn with. Default: the page's render. */
  mode?: FillMode;
  /** Material effect (`dot` / `dither` pick that render). Default `"inherit"`. */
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

/** Tones of a heatmap drawn in marks: an eye tells five sizes of dot, not a hundred. */
const HEAT_STEPS = 5;

function HeatmapReadout({
  say,
  rest,
  name,
}: {
  say: React.RefObject<(at: [number, number] | null) => void>;
  rest: string;
  name: (row: number, col: number) => string;
}) {
  const [at, setAt] = React.useState<[number, number] | null>(null);
  React.useEffect(() => {
    say.current = setAt;
  }, [say]);
  return (
    <div
      data-slot="heatmap-readout"
      aria-live="polite"
      className={cn("h-4 text-xs text-muted-foreground tabular-nums", at && "text-foreground")}
    >
      {at ? name(at[0], at[1]) : rest}
    </div>
  );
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
  mode: modeProp,
  effect = "inherit",
  className,
  style,
  ...props
}: HeatmapProps) {
  const mode = useFillMode(modeProp, effect);
  const dim = useFillInk();
  // The hovered cell is read by the line above the grid only: the cells never render for it.
  const say = React.useRef<(at: [number, number] | null) => void>(() => {});
  const cols = Math.max(0, ...values.map((r) => r.length));
  const top = Math.max(0, ...values.flat());
  const peak = peakOf(values);
  const name = (r: number, c: number) => {
    const v = values[r]?.[c] ?? 0;
    return describe ? describe(r, c, v) : `${rowLabels[r] ?? r + 1} ${String(c).padStart(2, "0")}:00 — ${fmt(v)}`;
  };
  const masks: Record<string, string | undefined> = {};
  if (mode !== "default")
    for (let l = 1; l <= HEAT_STEPS; l++)
      masks[`--heat-${l}`] = fillMask(mode, {
        density: (l / HEAT_STEPS) ** 1.4,
        ink: dim,
        cell: true,
        tint: 0.12,
      });
  const colLabels = columnLabels ?? Array.from({ length: cols }, (_, c) => (c % 6 === 0 ? String(c) : null));
  return (
    <div
      data-slot="heatmap"
      className={cn("flex min-w-0 flex-col gap-2", MICRO_TONE[tone], className)}
      style={{ ...masks, ...style } as React.CSSProperties}
      {...props}
    >
      {readout && <HeatmapReadout say={say} rest={peak ? `Peak: ${name(...peak)}` : "No activity"} name={name} />}
      <div
        role="img"
        aria-label={label ?? (peak ? `Heatmap, peak ${name(peak[0], peak[1])}` : "Heatmap, no activity")}
        className="grid w-fit max-w-full gap-0.5"
        style={{ gridTemplateColumns: `auto repeat(${cols}, minmax(0, var(--heatmap-cell, 1rem)))` }}
        onPointerOver={(event) => {
          const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-cell]")?.dataset.cell?.split(",");
          if (cell) say.current([Number(cell[0]), Number(cell[1])]);
        }}
        onPointerLeave={() => say.current(null)}
      >
        {values.map((row, r) => (
          <React.Fragment key={rowLabels[r] ?? r}>
            <span
              data-slot="heatmap-row-label"
              className="pr-1.5 text-2xs leading-none text-muted-foreground self-center"
            >
              {rowLabels[r]}
            </span>
            {Array.from({ length: cols }, (_, c) => {
              const v = row[c] ?? 0;
              const share = v > 0 && top > 0 ? v / top : 0;
              return (
                <span
                  key={c}
                  data-slot="heatmap-cell"
                  data-cell={`${r},${c}`}
                  title={name(r, c)}
                  className={cn(
                    "aspect-square rounded-[min(var(--shape-sm),3px)] ring-foreground/70 hover:ring-[1.5px]",
                    mode === "default" || share === 0 ? "bg-muted" : "bg-muted/50",
                  )}
                >
                  {share > 0 && (
                    <span
                      className="block size-full rounded-[inherit] bg-current"
                      style={
                        mode === "default"
                          ? { opacity: 0.15 + 0.85 * share }
                          : { mask: `var(--heat-${Math.max(1, Math.ceil(share * HEAT_STEPS))})` }
                      }
                    />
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
            className="overflow-visible text-2xs leading-none whitespace-nowrap text-muted-foreground"
          >
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

export { DeltaChip, Donut, Heatmap, Meter, ProgressRing, Rings, SparkBars, Sparkline };
