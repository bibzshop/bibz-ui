"use client";

/**
 * Dither as a MATERIAL for data: a progress bar fills with the
 * style's trame, a heatmap day is a cell of trame ink. Same trame as every `<Effect>`
 * — the user's override (`data-pattern`), else the style's `--fx-pattern`, else
 * dots — read off the element's own computed style, so a preview tile in another style
 * draws in that style's trame.
 *
 * Unlike an `<Effect>` layer this is data, not decoration: it ignores the Texture dial
 * (a level the user turned down must still read) and paints in role colours only.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { EFFECT_PATTERNS, type EffectPattern } from "@/registry/core/lib/roles";
import { useLanded } from "./motion-bits";

/** The user's trame (`--fx-pattern-user`), else the style's (`--fx-pattern`), else dots. */
function resolvePattern(styles: CSSStyleDeclaration): EffectPattern {
  for (const property of ["--fx-pattern-user", "--fx-pattern"]) {
    const value = styles.getPropertyValue(property).trim();
    if ((EFFECT_PATTERNS as readonly string[]).includes(value)) return value as EffectPattern;
  }
  return "dot";
}

/** The trame `ref`'s element draws in, live across style / trame changes. */
export function useTrame<T extends HTMLElement>(): [React.RefObject<T | null>, EffectPattern] {
  const ref = React.useRef<T | null>(null);
  const [pattern, setPattern] = React.useState<EffectPattern>("dot");
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setPattern(resolvePattern(getComputedStyle(el)));
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-skin", "data-pattern"],
    });
    return () => observer.disconnect();
  }, []);
  return [ref, pattern];
}

/** The ASCII ramp, empty → full (a space would vanish: the low end is a dot). */
const RAMP = ["·", ":", "+", "#", "@"] as const;

/** Bayer 2×2 order — which sub-cells light first as a block cell fills. */
const BAYER_2 = [0, 3, 2, 1] as const;

/** Halftone diameters (% of the cell) per level 0…4 — area, not radius, is density. */
const HALFTONE = [18, 45, 63, 80, 100] as const;

/** LED brightness per level 0…4 — unlit LEDs still show, as on a real panel. */
const LED = ["opacity-15", "opacity-40", "opacity-60", "opacity-80", "opacity-100"];

/**
 * One cell of trame ink at `level` (0…4) — a heatmap day. `ink` is the fill class
 * (the app accent, or a tone). Square, sized by its parent.
 */
export function TrameCell({
  level,
  pattern,
  ink,
  className,
}: {
  readonly level: number;
  readonly pattern: EffectPattern;
  readonly ink: string;
  readonly className?: string | undefined;
}) {
  const l = Math.max(0, Math.min(4, Math.round(level)));
  const box = cn("relative block aspect-square w-full", className);
  switch (pattern) {
    case "block":
      return (
        <span className={cn(box, "grid grid-cols-2 gap-px")}>
          {BAYER_2.map((rank, i) => (
            <span key={i} className={cn(rank < l ? ink : "bg-muted", "rounded-xs")} />
          ))}
        </span>
      );
    case "led":
      return (
        <span className={box}>
          <span className={cn("absolute inset-[12%] rounded-full", ink, LED[l])} />
        </span>
      );
    case "ascii":
      return (
        <span
          className={cn(
            box,
            "flex items-center justify-center font-mono text-[0.7rem] leading-none",
            l === 0 ? "text-subtle-foreground" : "text-[color:var(--dash-accent,var(--primary))]",
          )}
          aria-hidden
        >
          {RAMP[l]}
        </span>
      );
    default: {
      const d = HALFTONE[l];
      return (
        <span className={box}>
          <span
            className={cn(
              "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full",
              l === 0 ? "bg-muted" : ink,
            )}
            style={{ width: `${d}%`, height: `${d}%` }}
          />
        </span>
      );
    }
  }
}

/** One stretch of a split bar: its share of the whole track (0…1) and its ink. */
export interface TramePart {
  readonly ratio: number;
  readonly ink: string;
}

/**
 * A horizontal bar of trame ink filled to `ratio` (0…1+). Over 1 the overflow is
 * clamped — the tone already says "over budget". It grows from empty on arrival, and a
 * highlight sweeps it once as it lands (both off under reduced motion).
 *
 * `parts` splits the fill into consecutive stretches, each in its own ink (a progress
 * item's `segments`: "you" then "the team") — their ratios add up to the fill.
 */
export function TrameBar({
  ratio,
  pattern,
  ink,
  label,
  className,
  parts,
}: {
  readonly ratio: number;
  readonly pattern: EffectPattern;
  readonly ink: string;
  readonly label: string;
  readonly className?: string | undefined;
  readonly parts?: readonly TramePart[] | undefined;
}) {
  const landed = useLanded();
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  const stretches: readonly TramePart[] = parts && parts.length > 0 ? clampParts(parts) : [{ ratio: pct / 100, ink }];
  const aria = {
    role: "progressbar",
    "aria-label": label,
    "aria-valuenow": Math.round(pct),
    "aria-valuemin": 0,
    "aria-valuemax": 100,
  } as const;
  if (pattern === "ascii") {
    const slots = 24;
    let used = 0;
    const runs = stretches.map((p) => {
      const n = Math.min(slots - used, Math.round((landed ? p.ratio : 0) * slots));
      used += n;
      return { n, ink: p.ink };
    });
    return (
      <div
        {...aria}
        className={cn("overflow-hidden font-mono text-xs leading-none tracking-tight whitespace-nowrap", className)}
      >
        <span className="text-subtle-foreground">[</span>
        {runs.map((r, i) => (
          <span
            key={i}
            className={
              r.ink === "bg-[color:var(--dash-accent,var(--primary))]"
                ? "text-[color:var(--dash-accent,var(--primary))]"
                : inkToText(r.ink)
            }
          >
            {"#".repeat(r.n)}
          </span>
        ))}
        <span className="text-subtle-foreground">{"·".repeat(slots - used)}]</span>
      </div>
    );
  }
  let left = 0;
  return (
    <div {...aria} className={cn("relative h-3 w-full overflow-hidden rounded-pill bg-muted", className)}>
      {stretches.map((p, i) => {
        const at = left;
        left += p.ratio;
        return (
          <div
            key={i}
            className="absolute inset-y-0 overflow-hidden transition-[left,width] duration-slower ease-enter"
            style={{ left: `${(landed ? at : 0) * 100}%`, width: `${(landed ? p.ratio : 0) * 100}%` }}
          >
            <div className={cn("absolute inset-0", p.ink, `trame-${pattern}`)} />
          </div>
        );
      })}
      {landed && pct > 0 ? (
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 animate-sweep bg-linear-to-r from-transparent via-background/60 to-transparent"
          style={{ width: `${Math.min(100, left * 100)}%` }}
        />
      ) : null}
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

const inkToText = (ink: string): string =>
  ink.startsWith("bg-") ? ink.replace(/^bg-/, "text-") : "text-[color:var(--dash-accent,var(--primary))]";
