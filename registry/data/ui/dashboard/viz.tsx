"use client";

/**
 * Hand-drawn data marks the kinds share: a sparkline, concentric progress
 * rings, a donut and a delta chip. SVG in `currentColor` — the ink is a role class on a
 * wrapper (`text-success`, `text-[color:var(--dash-accent,var(--primary))]`, `text-chart-1`) or a palette variable, so
 * every style recolours them — and dithered where it reads as material: the area under
 * a sparkline and a ring's lit stroke wear the style's trame mask.
 */
import type * as React from "react";
import { ArrowUpIcon, MinusIcon } from "@/registry/core/lib/icons";
import type { EffectPattern } from "@/registry/core/lib/roles";
import { cn } from "@/registry/core/lib/utils";
import { formatDelta, TONE_INK } from "./format";
import { useLanded } from "./motion-bits";
import type { WidgetTone } from "./types";

/** The trame mask class for a pattern; ASCII has no mask (it draws glyphs). */
export const trameMask = (pattern: EffectPattern): string | false => pattern !== "ascii" && `trame-${pattern}`;

/* ── sparkline ─────────────────────────────────────────────────────────── */

const SPARK_W = 100;
const SPARK_H = 32;

/** Points of `values` in the sparkline's viewBox (top margin keeps the stroke inside). */
export function dashSparkPoints(values: readonly number[]): [number, number][] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const last = Math.max(1, values.length - 1);
  return values.map((v, i) => [(i / last) * SPARK_W, SPARK_H - 2 - ((v - min) / span) * (SPARK_H - 6)]);
}

export function DashSparkline({
  values,
  pattern,
  ink = "text-chart-1",
  className,
}: {
  readonly values: readonly number[];
  readonly pattern: EffectPattern;
  readonly ink?: string | undefined;
  readonly className?: string | undefined;
}) {
  const landed = useLanded();
  if (values.length < 2) return null;
  const pts = dashSparkPoints(values);
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  const area = `${line} L${SPARK_W} ${SPARK_H} L0 ${SPARK_H} Z`;
  const [lx, ly] = pts[pts.length - 1]!;
  return (
    <div aria-hidden data-testid="sparkline" className={cn("relative h-8 w-full", ink, className)}>
      <div
        className={cn(
          "absolute inset-0 opacity-45 transition-opacity duration-slower ease-enter",
          trameMask(pattern),
          !landed && "opacity-0",
        )}
      >
        <svg viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" className="size-full">
          <path d={area} fill="currentColor" />
        </svg>
      </div>
      <svg
        viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
      >
        <path
          d={line}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={landed ? 0 : 1}
          className="transition-[stroke-dashoffset] duration-slower ease-enter"
        />
      </svg>
      {/* The latest value, breathing — "this is now". */}
      <span
        className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${lx}%`, top: `${(ly / SPARK_H) * 100}%` }}
      >
        <span className="dash-live absolute inset-0 animate-ping rounded-full bg-current opacity-60" />
        <span className="absolute inset-0 rounded-full bg-current" />
      </span>
    </div>
  );
}

/* ── delta chip ────────────────────────────────────────────────────────── */

/**
 * ▲ / ▼ and the signed change. Up reads `success`, down `destructive`, the other way round with
 * `lowerIsBetter` — unless the item carries its own tone, which then colours both.
 */
export function DashDeltaChip({
  delta,
  tone,
  lowerIsBetter = false,
}: {
  readonly delta: number;
  readonly tone?: WidgetTone | undefined;
  readonly lowerIsBetter?: boolean | undefined;
}) {
  const good = lowerIsBetter ? delta < 0 : delta > 0;
  const t: WidgetTone = tone && tone !== "default" ? tone : delta === 0 ? "default" : good ? "success" : "destructive";
  const tint = {
    default: "bg-muted text-muted-foreground",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    info: "bg-info/10 text-info",
    destructive: "bg-destructive/10 text-destructive",
  }[t];
  return (
    <span
      role="img"
      className={cn(
        "inline-flex animate-pop-in items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-xs leading-none font-medium tabular-nums",
        tint,
      )}
      // Read aloud without the sign — "Up" already says it.
      aria-label={`${delta >= 0 ? "Up" : "Down"} ${formatDelta(Math.abs(delta)).replace(/^[+−]/, "")}`}
    >
      {delta === 0 ? (
        <MinusIcon aria-hidden className="size-3" />
      ) : (
        <ArrowUpIcon
          aria-hidden
          className={cn(
            "size-3 transition-transform duration-slow ease-[cubic-bezier(0.34,1.36,0.64,1)]",
            delta < 0 && "rotate-180",
          )}
        />
      )}
      <span aria-hidden>{formatDelta(delta)}</span>
    </span>
  );
}

/* ── rings ─────────────────────────────────────────────────────────────── */

export interface DashRingItem {
  readonly label: string;
  readonly ratio: number;
  readonly tone?: WidgetTone | undefined;
}

const RING_STROKE = 7;
const RING_GAP = 3;

/**
 * Concentric rings, outermost first, each filling to its ratio (clamped at a full turn;
 * the tone says "over"). The lit stroke wears the trame; the track is a quiet muted ring.
 */
export function DashRings({
  items,
  pattern,
  className,
  children,
}: {
  readonly items: readonly DashRingItem[];
  readonly pattern: EffectPattern;
  readonly className?: string | undefined;
  /** The centre (a big number). */
  readonly children?: React.ReactNode;
}) {
  const landed = useLanded();
  const rings = items.slice(0, 3);
  const radiusOf = (i: number) => 50 - RING_STROKE / 2 - i * (RING_STROKE + RING_GAP);
  return (
    <div className={cn("relative aspect-square", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90 text-muted" aria-hidden>
        {rings.map((_, i) => (
          <circle key={i} cx={50} cy={50} r={radiusOf(i)} fill="none" stroke="currentColor" strokeWidth={RING_STROKE} />
        ))}
      </svg>
      <div className={cn("absolute inset-0", trameMask(pattern))} aria-hidden>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90">
          {rings.map((r, i) => {
            const ratio = Math.max(0, Math.min(1, r.ratio));
            return (
              <circle
                key={i}
                cx={50}
                cy={50}
                r={radiusOf(i)}
                fill="none"
                stroke="currentColor"
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={landed ? 1 - ratio : 1}
                className={cn(
                  "transition-[stroke-dashoffset] duration-slower ease-enter",
                  TONE_INK[r.tone ?? "default"],
                )}
                style={{ transitionDelay: `calc(var(--motion-stagger) * ${i * 2})` }}
              />
            );
          })}
        </svg>
      </div>
      {children ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
      ) : null}
    </div>
  );
}

/* ── donut ─────────────────────────────────────────────────────────────── */

export interface DashDonutSlice {
  readonly label: string;
  readonly value: number;
  /** A palette variable, e.g. `var(--cat-1)`. */
  readonly color: string;
}

/**
 * A donut drawn as dashed circles (one per slice) so each grows round on arrival. The
 * hovered slice — from the ring or its label — thickens and steps out; the centre names
 * it. Direct labels live beside it (the caller's legend), never hover-only.
 */
export function DashDonut({
  slices,
  active,
  onActive,
  className,
  children,
}: {
  readonly slices: readonly DashDonutSlice[];
  readonly active: number | null;
  readonly onActive: (i: number | null) => void;
  readonly className?: string | undefined;
  readonly children?: React.ReactNode;
}) {
  const landed = useLanded();
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  let acc = 0;
  return (
    <div className={cn("relative aspect-square", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" onMouseLeave={() => onActive(null)}>
        {slices.map((s, i) => {
          const frac = Math.max(0, s.value) / total;
          const start = acc;
          acc += frac;
          const on = active === i;
          // A hair of gap between slices, so neighbours never merge into one colour.
          const len = Math.max(0, frac - 0.006);
          return (
            <circle
              key={s.label}
              cx={50}
              cy={50}
              r={on ? 37 : 36}
              fill="none"
              stroke={s.color}
              strokeWidth={on ? 16 : 12}
              pathLength={1}
              strokeDasharray={`${landed ? len : 0} 1`}
              strokeDashoffset={-start}
              opacity={active === null || on ? 1 : 0.45}
              className="cursor-pointer transition-[stroke-dasharray,stroke-width,r,opacity] duration-slow ease-enter"
              style={{ transitionDelay: landed ? undefined : `calc(var(--motion-stagger) * ${i})` }}
              onMouseEnter={() => onActive(i)}
            >
              <title>{s.label}</title>
            </circle>
          );
        })}
      </svg>
      {children ? (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {children}
        </div>
      ) : null}
    </div>
  );
}
