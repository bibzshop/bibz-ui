"use client";

/**
 * Data drawn in the page's render: a progress bar fills with its marks, a heatmap
 * day is a cell of them. The same marks as the charts beside it
 * (`lib/engine/render.ts`), flat colour when the page has none.
 */
import type * as React from "react";
import { cn } from "@/registry/core/lib/utils";
import { type FillMark, fillMask } from "@/registry/data/lib/effect-fill";
import { useLanded } from "./motion-bits";

const CELL_DENSITY = [0.16, 0.38, 0.66, 1] as const;
const CELL_OPACITY = ["opacity-25", "opacity-45", "opacity-70", ""] as const;

/** The masks of the four lit levels, set once around a grid of `TrameCell`s. */
export function cellMasks(mode: FillMark, ink: number): React.CSSProperties | undefined {
  if (mode === "default") return undefined;
  return Object.fromEntries(
    CELL_DENSITY.map((density, i) => [`--trame-${i + 1}`, fillMask(mode, { density, ink, cell: true, tint: 0.1 })]),
  ) as React.CSSProperties;
}

/**
 * One cell at `level` (0…4) — a heatmap day. `ink` is the fill class (the app accent,
 * or a tone). Square, sized by its parent; inside an element that wears `cellMasks`.
 */
export function TrameCell({
  level,
  mode,
  ink,
  className,
}: {
  readonly level: number;
  readonly mode: FillMark;
  readonly ink: string;
  readonly className?: string | undefined;
}) {
  const l = Math.max(0, Math.min(4, Math.round(level)));
  return (
    <span
      className={cn(
        "block aspect-square w-full rounded-[min(var(--shape-sm),3px)]",
        l === 0 || mode === "default" ? "bg-muted" : "bg-muted/50",
        className,
      )}
    >
      {l > 0 ? (
        <span
          className={cn("block size-full rounded-[inherit]", ink, mode === "default" && CELL_OPACITY[l - 1])}
          style={mode === "default" ? undefined : { mask: `var(--trame-${l})` }}
        />
      ) : null}
    </span>
  );
}

/** One stretch of a split bar: its share of the whole track (0…1) and its ink. */
export interface TramePart {
  readonly ratio: number;
  readonly ink: string;
}

const BAR_H = 8;

/**
 * A horizontal bar filled to `ratio` (0…1+). Over 1 the overflow is clamped — the tone
 * already says "over budget". It grows from empty on arrival.
 *
 * `parts` splits the fill into consecutive stretches, each in its own ink (a progress
 * item's `segments`: "you" then "the team") — their ratios add up to the fill.
 */
export function TrameBar({
  ratio,
  mode,
  ink,
  label,
  className,
  parts,
}: {
  readonly ratio: number;
  readonly mode: FillMark;
  readonly ink: string;
  readonly label: string;
  readonly className?: string | undefined;
  readonly parts?: readonly TramePart[] | undefined;
}) {
  const landed = useLanded();
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  const stretches: readonly TramePart[] = parts && parts.length > 0 ? clampParts(parts) : [{ ratio: pct / 100, ink }];
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("w-full overflow-hidden rounded-(--progress-radius) bg-muted", className)}
      style={{ height: BAR_H }}
    >
      {/* The fill grows as one piece: its stretches keep their shares while it does. */}
      <div
        className="flex h-full origin-left gap-px overflow-hidden rounded-[inherit] transition-[clip-path] duration-slower ease-enter"
        style={{ clipPath: landed ? "inset(0)" : "inset(0 100% 0 0)" }}
      >
        {stretches.map((p, i) => (
          <div
            key={i}
            className={cn("h-full shrink-0", p.ink, mode === "default" && "last:rounded-r-[inherit]")}
            style={{ width: `${p.ratio * 100}%`, mask: fillMask(mode, { across: BAR_H, cap: "right" }) }}
          />
        ))}
      </div>
    </div>
  );
}

/** Parts laid end to end, never past the track's end. */
const clampParts = (parts: readonly TramePart[]): TramePart[] => {
  let room = 1;
  return parts.map((p) => {
    const r = Math.max(0, Math.min(room, p.ratio));
    room -= r;
    return { ratio: r, ink: p.ink };
  });
};
