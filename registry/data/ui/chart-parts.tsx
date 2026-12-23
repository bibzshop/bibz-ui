"use client";
/**
 * Chart parts — the hairline shell around a `ChartContainer`, composed in parts:
 *
 * - `ChartCard`: a 1px-ring card that is its own container query (`@md:` grows
 *   the padding and the figure), `ChartCardHeader` for the readout and actions.
 * - `ChartReadout` (`ChartReadoutLabel`, `ChartReadoutValue`, `ChartDelta`,
 *   `ChartReadoutCompare`): the header that IS the tooltip — wire it to
 *   `ChartScrub` and it reads the hovered point, the figure rolling (NumberRoll).
 * - `ChartSwitch`: a pill radiogroup whose indicator slides to the choice.
 * - `ChartKey` / `ChartKeyItem`: a legend of line, dashed, dot or bar swatches;
 *   give an item `onPressedChange` and it toggles its series.
 * - `ChartScrub`: a `Tooltip` with no box that reports the active index
 *   (mouse, touch, arrow keys) and draws `ChartCursor`, a hairline that glides.
 * - `ChartEmpty`: stands in for the `ChartContainer` when there is no data; give
 *   it the same size and the card does not move.
 *
 *   <ChartCard>
 *     <ChartCardHeader>
 *       <ChartReadout>
 *         <ChartReadoutLabel>{index == null ? "Revenue" : `Revenue in ${month}`}</ChartReadoutLabel>
 *         <ChartReadoutValue value={shown} format={{ style: "currency", currency: "EUR" }} />
 *       </ChartReadout>
 *     </ChartCardHeader>
 *     <ChartContainer config={config} reveal="wipe">
 *       <AreaChart data={rows}><ChartScrub onIndexChange={setIndex} />…</AreaChart>
 *     </ChartContainer>
 *   </ChartCard>
 */
import * as React from "react";
import * as RechartsPrimitive from "recharts";

import { ArrowUp, Minus } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { CHART_EASE, CHART_TIMING } from "@/registry/data/ui/chart";
import { NumberRoll, type NumberRollProps } from "@/registry/motion/ui/number-roll";

/* ── card ──────────────────────────────────────────────────────────────── */

function ChartCard({
  effect = "inherit",
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { effect?: EffectProp }) {
  return (
    <div
      data-slot="chart-card"
      {...effectProps(effect)}
      className={cn(
        "@container/chart-card min-w-0 rounded-(--card-radius) bg-surface-raised surface-raised text-foreground shadow-[0_0_0_1px_var(--color-line)] transition-[border-color,box-shadow] duration-base ease-standard",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <div
        data-slot="chart-card-body"
        className="flex min-w-0 flex-col gap-3 p-4 @md/chart-card:gap-4 @md/chart-card:p-5"
      >
        {children}
      </div>
    </div>
  );
}

function ChartCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-card-header"
      className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-3", className)}
      {...props}
    />
  );
}

/* ── empty ─────────────────────────────────────────────────────────────── */

/** The plot without its data: four grid lines and a sentence. Same default ratio as `ChartContainer`. */
function ChartEmpty({ className, children = "No data for this period", ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-empty"
      className={cn(
        "relative grid aspect-video place-items-center text-center text-sm text-muted-foreground",
        className,
      )}
      {...props}
    >
      <div aria-hidden className="absolute inset-0 flex flex-col justify-between">
        {["a", "b", "c", "d"].map((line) => (
          <span key={line} className="h-px bg-line-subtle" />
        ))}
      </div>
      <div className="relative max-w-xs bg-surface-raised px-3 py-1 text-pretty">{children}</div>
    </div>
  );
}

/* ── readout ───────────────────────────────────────────────────────────── */

/** Fades and lifts the element in each time `key` changes (not under reduced motion). */
function useSwap<T extends HTMLElement>(key: unknown) {
  const ref = React.useRef<T>(null);
  const { reduced } = useMotionPreset();
  const first = React.useRef(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` is the trigger.
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced || !ref.current?.animate) return;
    ref.current.animate(
      [
        { opacity: 0, transform: "translateY(3px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: CHART_TIMING.cursor, easing: CHART_EASE.out },
    );
  }, [key, reduced]);
  return ref;
}

const swapKey = (children: React.ReactNode) =>
  typeof children === "string" || typeof children === "number" ? children : undefined;

function ChartReadout({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-readout"
      aria-live="polite"
      aria-atomic
      className={cn("flex min-w-0 flex-col gap-1", className)}
      {...props}
    />
  );
}

function ChartReadoutLabel({ className, children, ...props }: React.ComponentProps<"span">) {
  const ref = useSwap<HTMLSpanElement>(swapKey(children));
  return (
    <span
      ref={ref}
      data-slot="chart-readout-label"
      className={cn("truncate text-[12.5px] leading-tight text-muted-foreground", className)}
      {...props}
    >
      {children}
    </span>
  );
}

/** The figure and its delta chip, on one line that wraps when narrow. */
function ChartReadoutFigure({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-readout-figure"
      className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", className)}
      {...props}
    />
  );
}

/** The big figure: a `NumberRoll`, 22px growing to 26px in a wide card. */
function ChartReadoutValue({ className, duration = 700, ...props }: NumberRollProps) {
  return (
    <NumberRoll
      data-slot="chart-readout-value"
      duration={duration}
      className={cn(
        "text-[22px] leading-none font-medium tracking-[-0.03em] text-foreground @md/chart-card:text-[26px]",
        className,
      )}
      {...props}
    />
  );
}

function ChartReadoutCompare({ className, children, ...props }: React.ComponentProps<"span">) {
  const ref = useSwap<HTMLSpanElement>(swapKey(children));
  return (
    <span
      ref={ref}
      data-slot="chart-readout-compare"
      className={cn("text-xs leading-tight text-muted-foreground tabular-nums", className)}
      {...props}
    >
      {children}
    </span>
  );
}

export interface ChartDeltaProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** Signed change in percent (12.4 = +12.4 %). */
  value: number;
  /** A fall is good news (costs, latency). */
  invert?: boolean;
  /** Decimals shown. Default 1. */
  decimals?: number;
  /** Read aloud; default "Up 12.4%". */
  label?: string;
  /** Locale of the figure. Default: the browser's. */
  locale?: string;
}

/** The change pill: success up, destructive down (or the reverse with `invert`); the arrow turns. */
function ChartDelta({ value, invert = false, decimals = 1, label, locale, className, ...props }: ChartDeltaProps) {
  const trend = value > 0 ? "up" : value < 0 ? "down" : "flat";
  const good = invert ? value < 0 : value > 0;
  const magnitude = Math.abs(value);
  const said = `${trend === "up" ? "Up" : trend === "down" ? "Down" : "No change,"} ${magnitude.toFixed(decimals)}%`;
  return (
    <span
      data-slot="chart-delta"
      data-trend={trend}
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-xs leading-none font-medium whitespace-nowrap tabular-nums transition-colors duration-base",
        trend === "flat"
          ? "bg-muted text-muted-foreground"
          : good
            ? "bg-success/10 text-success"
            : "bg-destructive/10 text-destructive",
        className,
      )}
      {...props}
    >
      {trend === "flat" ? (
        <Minus aria-hidden className="size-3" />
      ) : (
        <ArrowUp
          aria-hidden
          className={cn(
            "size-3 transition-transform duration-slow ease-[cubic-bezier(0.34,1.36,0.64,1)]",
            trend === "down" && "rotate-180",
          )}
        />
      )}
      <NumberRoll
        aria-hidden
        value={magnitude}
        locale={locale}
        duration={600}
        format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
        suffix="%"
      />
      <span className="sr-only">{label ?? said}</span>
    </span>
  );
}

/* ── switch ────────────────────────────────────────────────────────────── */

export interface ChartSwitchOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
}

export interface ChartSwitchProps<T extends string = string>
  extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  options: readonly ChartSwitchOption<T>[];
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  size?: "sm" | "md";
}

/**
 * A pill radiogroup: arrows move the choice, the indicator slides to it with a
 * slight overshoot. Use it for the measure, the period, the stacking.
 */
function ChartSwitch<T extends string = string>({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  size = "sm",
  className,
  ...props
}: ChartSwitchProps<T>) {
  const { reduced } = useMotionPreset();
  const [inner, setInner] = React.useState<T | undefined>(defaultValue ?? options[0]?.value);
  const value = valueProp ?? inner;
  const listRef = React.useRef<HTMLDivElement>(null);
  const [box, setBox] = React.useState<{ x: number; w: number } | null>(null);
  const [ready, setReady] = React.useState(false);

  const select = (next: T) => {
    setInner(next);
    if (next !== value) onValueChange?.(next);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: the choice and the options move the indicator.
  React.useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const el = list.querySelector<HTMLElement>('[data-state="on"]');
      if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [value, options.length]);

  React.useEffect(() => {
    if (!box || ready) return;
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [box, ready]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const i = options.findIndex((o) => o.value === value);
    const last = options.length - 1;
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? i >= last
          ? 0
          : i + 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? i <= 0
            ? last
            : i - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next == null) return;
    event.preventDefault();
    const option = options[next];
    if (!option) return;
    select(option.value);
    listRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <div
      ref={listRef}
      role="radiogroup"
      data-slot="chart-switch"
      onKeyDown={onKeyDown}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-pill bg-muted p-0.5",
        size === "sm" ? "h-7 text-xs" : "h-8 text-[13px]",
        className,
      )}
      {...props}
    >
      {box && (
        <span
          aria-hidden
          data-slot="chart-switch-indicator"
          className="absolute inset-y-0.5 left-0 rounded-pill bg-surface-raised surface-raised shadow-[0_0_0_1px_var(--color-line)]"
          style={{
            width: box.w,
            transform: `translateX(${box.x}px)`,
            transition:
              ready && !reduced
                ? `transform ${CHART_TIMING.switch}ms ${CHART_EASE.throw}, width ${CHART_TIMING.switch}ms ${CHART_EASE.throw}`
                : "none",
          }}
        />
      )}
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            data-state={on ? "on" : "off"}
            tabIndex={on ? 0 : -1}
            onClick={() => select(option.value)}
            className={cn(
              "relative z-1 h-full rounded-pill px-2.5 font-medium whitespace-nowrap transition-colors duration-base outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── key (legend) ──────────────────────────────────────────────────────── */

function ChartKey({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-key"
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

export interface ChartKeyItemProps extends Omit<React.ComponentProps<"button">, "color"> {
  /** Any CSS colour, best `var(--color-<key>)`. */
  color: string;
  /** Swatch: a solid line, a dashed line (comparison), a dot or a bar. Default "line". */
  swatch?: "line" | "dashed" | "dot" | "bar";
  /** Shown series; with `onPressedChange` the item becomes a toggle. */
  pressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}

function ChartKeyItem({
  color,
  swatch = "line",
  pressed = true,
  onPressedChange,
  className,
  children,
  ...props
}: ChartKeyItemProps) {
  const toggle = onPressedChange != null;
  const mark =
    swatch === "dot" || swatch === "bar" ? (
      <span
        aria-hidden
        className={cn("shrink-0", swatch === "dot" ? "size-2 rounded-full" : "h-2.5 w-1.5 rounded-[2px]")}
        style={{ background: color }}
      />
    ) : (
      <svg aria-hidden width="14" height="2" className="shrink-0 overflow-visible">
        <line
          x1="1"
          x2="13"
          y1="1"
          y2="1"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray={swatch === "dashed" ? "3 3" : undefined}
          opacity={swatch === "dashed" ? 0.6 : 1}
        />
      </svg>
    );
  const classes = cn(
    "inline-flex items-center gap-1.5 whitespace-nowrap transition-opacity duration-base",
    toggle && "rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
    !pressed && "opacity-45 [&_[aria-hidden]]:grayscale",
    className,
  );
  if (!toggle) {
    return (
      <span data-slot="chart-key-item" className={classes}>
        {mark}
        {children}
      </span>
    );
  }
  return (
    <button
      type="button"
      data-slot="chart-key-item"
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={classes}
      {...props}
    >
      {mark}
      {children}
    </button>
  );
}

/* ── scrub + cursor ────────────────────────────────────────────────────── */

interface CursorGeometry {
  points?: readonly { x: number; y: number }[];
  top?: number;
  height?: number;
  x?: number;
  y?: number;
  width?: number;
}

/**
 * Pass as `cursor` to a Tooltip (`ChartScrub` does it): a 1px hairline on line
 * and area charts, a soft band on bar charts, gliding to the next point.
 */
function ChartCursor(props: CursorGeometry & { className?: string }) {
  const { reduced } = useMotionPreset();
  const transition = reduced ? undefined : `transform ${CHART_TIMING.cursor}ms ${CHART_EASE.throw}`;
  const { points, top = 0, height = 0, x, y, width, className } = props;
  if (points?.[0]) {
    return (
      <g
        data-slot="chart-cursor"
        className={className}
        style={{ transform: `translateX(${points[0].x}px)`, transition }}
        pointerEvents="none"
      >
        <line x1={0} x2={0} y1={top} y2={top + height} className="stroke-line-strong" strokeWidth={1} />
      </g>
    );
  }
  if (x == null || width == null) return null;
  return (
    <rect
      data-slot="chart-cursor"
      x={0}
      y={y ?? top}
      width={width}
      height={props.height ?? height}
      rx={4}
      className={cn("fill-foreground/[0.04]", className)}
      style={{ transform: `translateX(${x}px)`, transition }}
      pointerEvents="none"
    />
  );
}

function ScrubSync({
  active,
  activeIndex,
  onIndexChange,
}: {
  active?: boolean;
  activeIndex?: string | number | null;
  onIndexChange: (index: number | null) => void;
}) {
  const index = active && activeIndex != null && activeIndex !== "" ? Number(activeIndex) : null;
  const report = React.useRef(onIndexChange);
  report.current = onIndexChange;
  React.useEffect(() => {
    report.current(Number.isFinite(index) ? index : null);
  }, [index]);
  return null;
}

export type ChartScrubProps = Omit<React.ComponentProps<typeof RechartsPrimitive.Tooltip>, "content"> & {
  /** The hovered (or keyboard-focused) index, `null` when the pointer leaves. */
  onIndexChange: (index: number | null) => void;
};

/**
 * A `Tooltip` without a box: it draws `ChartCursor` and reports the active
 * index so a `ChartReadout` can read the point. Works with the mouse, touch and
 * the arrow keys (the plot is one tab stop; Escape leaves it).
 */
function ChartScrub({ onIndexChange, cursor, ...props }: ChartScrubProps) {
  return (
    <RechartsPrimitive.Tooltip
      cursor={cursor ?? <ChartCursor />}
      isAnimationActive={false}
      wrapperStyle={{ display: "none" }}
      content={<ScrubSync onIndexChange={onIndexChange} />}
      {...props}
    />
  );
}

export {
  ChartCard,
  ChartCardHeader,
  ChartCursor,
  ChartDelta,
  ChartEmpty,
  ChartKey,
  ChartKeyItem,
  ChartReadout,
  ChartReadoutCompare,
  ChartReadoutFigure,
  ChartReadoutLabel,
  ChartReadoutValue,
  ChartScrub,
  ChartSwitch,
};
