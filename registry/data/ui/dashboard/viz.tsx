"use client";

/**
 * The data marks the kinds share that are not already in `micro-chart`: a delta chip
 * and concentric progress rings. The ink is a role class on a wrapper (`text-success`,
 * `text-[color:var(--dash-accent,var(--primary))]`), so every style recolours them, and
 * the rings are drawn in the page's render like every other chart.
 */
import type * as React from "react";
import { ArrowUpIcon, MinusIcon } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import type { FillMark } from "@/registry/data/lib/effect-fill";
import { RingArc } from "@/registry/data/lib/render-pattern";
import { formatDelta, TONE_INK } from "./format";
import { useLanded } from "./motion-bits";
import type { WidgetTone } from "./types";

/* ── delta chip ────────────────────────────────────────────────────────── */

/**
 * ▲ / ▼ and the change. Up reads `success`, down `destructive`, the other way round with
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
  const amount = formatDelta(Math.abs(delta)).replace(/^[+−-]/, "");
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
        "inline-flex shrink-0 items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-xs leading-none font-medium tabular-nums",
        tint,
      )}
      aria-label={delta === 0 ? "No change" : `${delta > 0 ? "Up" : "Down"} ${amount}`}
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
      {/* The arrow is the sign. */}
      <span aria-hidden>{amount}</span>
    </span>
  );
}

/* ── rings ─────────────────────────────────────────────────────────────── */

export interface DashRingItem {
  readonly label: string;
  readonly ratio: number;
  readonly tone?: WidgetTone | undefined;
}

const RING_SIZE = 128;
const RING_STROKE = 9;
const RING_GAP = 4;

/**
 * Concentric rings, outermost first, each filling to its ratio (clamped at a full turn;
 * the tone says "over") over a faint track of its own ink.
 */
export function DashRings({
  items,
  mode,
  className,
  children,
}: {
  readonly items: readonly DashRingItem[];
  readonly mode: FillMark;
  readonly className?: string | undefined;
  /** The centre (a big number). */
  readonly children?: React.ReactNode;
}) {
  const landed = useLanded();
  return (
    <div className={cn("relative aspect-square", className)}>
      <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} className="absolute inset-0 size-full -rotate-90" aria-hidden>
        {items.slice(0, 3).map((ring, i) => {
          const r = (RING_SIZE - RING_STROKE) / 2 - i * (RING_STROKE + RING_GAP);
          return (
            <g key={i} className={TONE_INK[ring.tone ?? "default"]}>
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={r}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.14}
                strokeWidth={RING_STROKE}
              />
              <RingArc
                size={RING_SIZE}
                r={r}
                thickness={RING_STROKE}
                ratio={landed ? Math.max(0, Math.min(1, ring.ratio)) : 0}
                mode={mode}
              />
            </g>
          );
        })}
      </svg>
      {children ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
      ) : null}
    </div>
  );
}
