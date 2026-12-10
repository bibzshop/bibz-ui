"use client";

/**
 * ActionLoader — a small animated glyph that says what an agent is doing, with an optional
 * shimmering label: think, tool, write, search, success, error. Six designs per action.
 *
 *   <ActionLoader action="tool" variant="dither" label="Reading 3 files" />
 *
 * Props: `action`, `variant` (`dots` 5×5 points, `dither` 1-bit canvas, `pixel` 8×8 sprite,
 * `orbit` particles, `bar` thin indeterminate bar, `glyph` animated icon), `size` (`sm` 16 |
 * `default` 20 | `lg` 32 px), `label` (shimmers while the action runs; static for success and
 * error), `tone` (`auto` follows the action: primary while it runs, success, destructive).
 * Each action reads the same in every variant: think breathes, tool turns, write types, search
 * sweeps, success draws a check then holds, error glitches then holds a cross.
 * Loops are CSS and SVG; only the swap between two actions uses `motion`. The glyph is
 * decorative (`aria-hidden`); with a label the loader is a `status`. OS reduced motion: a still
 * frame (the final one for success and error).
 */
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";
import { useEffect, useRef } from "react";

import { Shimmer } from "@/registry/ai/ui/shimmer";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import { bayer4 } from "@/registry/fx/lib/dither-kit/core";

export const LOADER_ACTIONS = ["think", "tool", "write", "search", "success", "error"] as const;
export type LoaderAction = (typeof LOADER_ACTIONS)[number];

export const LOADER_VARIANTS = ["dots", "dither", "pixel", "orbit", "bar", "glyph"] as const;
export type LoaderVariant = (typeof LOADER_VARIANTS)[number];

export type LoaderSize = "sm" | "default" | "lg";

export interface ActionLoaderProps extends Omit<React.ComponentProps<"span">, "children"> {
  action?: LoaderAction;
  variant?: LoaderVariant;
  size?: LoaderSize;
  label?: React.ReactNode;
  tone?: "auto" | "muted" | "primary";
  /** Material effect modifier. Default `"inherit"`. */
  effect?: EffectProp;
}

const PX: Record<LoaderSize, number> = { sm: 16, default: 20, lg: 32 };

/** True once the action is over: its glyph plays once and holds. */
export function isLoaderDone(action: LoaderAction): boolean {
  return action === "success" || action === "error";
}

const TONE: Record<"muted" | "primary" | LoaderAction, string> = {
  muted: "text-muted-foreground",
  primary: "text-primary",
  think: "text-primary",
  tool: "text-primary",
  write: "text-primary",
  search: "text-primary",
  success: "text-success",
  error: "text-destructive",
};

// --- the stylesheet ---------------------------------------------------------------------------
// One sheet for every loader on the page (React hoists and dedupes it by `href`). An element's
// own style is its still frame, so stopping the animations (reduced motion) leaves a sane image.

/** Sprite frames: frame k of n is visible over [k/n, (k+1)/n); the last one holds. */
function frameKeyframes(n: number): string {
  let css = "";
  for (let k = 0; k < n; k++) {
    const a = ((k / n) * 100).toFixed(2);
    const b = (((k + 1) / n) * 100).toFixed(2);
    const last = k === n - 1;
    css += `@keyframes bal-f${n}-${k}{0%{opacity:0}${a}%{opacity:1}${last ? "" : `${b}%{opacity:0}`}100%{opacity:${last ? 1 : 0}}}`;
  }
  return css;
}

const CSS = `
[data-slot=action-loader] svg *{transform-box:fill-box;transform-origin:center}
[data-slot=action-loader] .bal-c{transform-box:view-box;transform-origin:50% 50%}
@keyframes bal-pulse{0%,100%{opacity:.16;transform:scale(.62)}50%{opacity:1;transform:scale(1)}}
@keyframes bal-trail{0%{opacity:1;transform:scale(1)}65%,100%{opacity:.14;transform:scale(.7)}}
@keyframes bal-type{0%,4%{opacity:.14}10%,78%{opacity:1}90%,100%{opacity:.14}}
@keyframes bal-pop{0%{opacity:0;transform:scale(.2)}60%{opacity:1;transform:scale(1.25)}100%{opacity:1;transform:scale(1)}}
@keyframes bal-fade{0%{opacity:1}100%{opacity:.14}}
@keyframes bal-glitch{0%{opacity:1;transform:translate(0,0)}15%{opacity:.3;transform:translate(-1.5px,.5px)}30%{opacity:1;transform:translate(1.5px,-.5px)}45%{opacity:.2;transform:translate(-.75px,0)}60%{opacity:.9;transform:translate(1px,.5px)}100%{opacity:1;transform:translate(0,0)}}
@keyframes bal-noise{0%{opacity:1}20%{opacity:.1}35%{opacity:.85}55%{opacity:0}75%{opacity:.6}100%{opacity:.14}}
@keyframes bal-spin{to{transform:rotate(360deg)}}
@keyframes bal-unspin{to{transform:rotate(-360deg)}}
@keyframes bal-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes bal-write{0%{stroke-dashoffset:1;opacity:1}70%{stroke-dashoffset:0;opacity:1}90%,100%{stroke-dashoffset:0;opacity:0}}
@keyframes bal-blink{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes bal-twinkle{0%,100%{transform:scale(.72) rotate(0)}50%{transform:scale(1) rotate(45deg)}}
@keyframes bal-wander{0%,100%{transform:translate(0,0)}25%{transform:translate(2px,-1.5px)}50%{transform:translate(0,-3px)}75%{transform:translate(-2px,-1.5px)}}
@keyframes bal-stream{0%{opacity:0;transform:translateX(-9px)}25%,75%{opacity:1}100%{opacity:0;transform:translateX(9px)}}
@keyframes bal-burst{0%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(var(--bx),var(--by)) scale(.3)}}
@keyframes bal-breath{0%,100%{opacity:.45;transform:scaleX(.18)}50%{opacity:1;transform:scaleX(.82)}}
@keyframes bal-slide{0%{transform:translateX(-100%) scaleX(.6)}50%{transform:translateX(90%) scaleX(1)}100%{transform:translateX(285%) scaleX(.6)}}
@keyframes bal-grow{0%{transform:scaleX(0);opacity:1}72%{transform:scaleX(1);opacity:1}90%,100%{transform:scaleX(1);opacity:0}}
@keyframes bal-scan{0%,100%{transform:translateX(0)}50%{transform:translateX(300%)}}
@keyframes bal-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
${[2, 4, 6].map(frameKeyframes).join("")}
@media (prefers-reduced-motion:reduce){[data-slot=action-loader] *{animation:none!important}}
[data-motion=reduced] [data-slot=action-loader] *{animation:none!important}
`;

const anim = (
  name: string,
  duration: number,
  o: { delay?: number; ease?: string; once?: boolean; fill?: string } = {},
): React.CSSProperties => ({
  animation: `${name} ${duration}s ${o.ease ?? "ease-in-out"} ${o.delay ?? 0}s ${o.once ? 1 : "infinite"} ${o.fill ?? "none"}`,
});

/** Draws a stroke once (`pathLength` 1): the shape of a success or an error landing. */
const draw = (duration: number, delay = 0) =>
  anim("bal-draw", duration, { once: true, delay, ease: "ease-out", fill: "backwards" });

// --- dots: a 5×5 grid of points -----------------------------------------------------------

const GRID = Array.from({ length: 25 }, (_, n) => ({ i: n % 5, j: Math.floor(n / 5) }));
const CHECK = ["0,3", "1,4", "2,3", "3,2", "4,1"];
const CROSS = ["0,0", "1,1", "2,2", "3,3", "4,4", "4,0", "3,1", "1,3", "0,4"];
/** Clockwise from twelve o'clock, 0…1. */
const turn = (i: number, j: number) => ((Math.atan2(j - 2, i - 2) + Math.PI * 2.5) % (Math.PI * 2)) / (Math.PI * 2);

function dotStyle(action: LoaderAction, i: number, j: number): React.CSSProperties {
  const key = `${i},${j}`;
  const centre = i === 2 && j === 2;
  switch (action) {
    case "think":
      return anim("bal-pulse", 1.6, { delay: Math.hypot(i - 2, j - 2) * 0.2 - 1.6 });
    case "tool":
      if (centre) return {};
      if (i > 0 && j > 0 && i < 4 && j < 4) return { opacity: 0.22 };
      return { opacity: 0.14, ...anim("bal-trail", 1, { ease: "linear", delay: turn(i, j) - 1 }) };
    case "write":
      if (j === 0 || j === 4) return { opacity: 0.14 };
      return { opacity: 0.14, ...anim("bal-type", 2.4, { ease: "linear", delay: ((j - 1) * 5 + i) * 0.1 - 2.4 }) };
    case "search":
      if (centre) return {};
      return { opacity: 0.14, ...anim("bal-trail", 1.5, { ease: "linear", delay: (turn(i, j) - 1) * 1.5 }) };
    case "success": {
      const k = CHECK.indexOf(key);
      if (k < 0) return { opacity: 0.14, ...anim("bal-fade", 0.4, { once: true }) };
      return anim("bal-pop", 0.36, { once: true, delay: k * 0.07, fill: "backwards", ease: "ease-out" });
    }
    case "error": {
      const d = ((i * 7 + j * 13) % 5) * 0.03;
      if (CROSS.includes(key)) return anim("bal-glitch", 0.5, { once: true, delay: d });
      return { opacity: 0.14, ...anim("bal-noise", 0.5, { once: true, delay: d, fill: "backwards" }) };
    }
  }
}

function DotsGlyph({ action }: { action: LoaderAction }) {
  return (
    <svg viewBox="0 0 24 24" className="size-full" fill="currentColor">
      {GRID.map(({ i, j }) => (
        <circle key={`${i}-${j}`} cx={2.4 + i * 4.8} cy={2.4 + j * 4.8} r={1.55} style={dotStyle(action, i, j)} />
      ))}
    </svg>
  );
}

// --- pixel: 8×8 sprites ------------------------------------------------------------------
// `#` lit, `+` half lit, anything else off.

export const LOADER_SPRITES: Record<LoaderAction, { frames: string[][]; duration: number }> = {
  think: {
    duration: 1.6,
    frames: [
      ["........", "........", "........", "...##...", "...##...", "........", "........", "........"],
      ["........", "........", "..####..", "..#..#..", "..#..#..", "..####..", "........", "........"],
      ["........", ".######.", ".#....#.", ".#.##.#.", ".#.##.#.", ".#....#.", ".######.", "........"],
      ["########", "#......#", "#.####.#", "#.#..#.#", "#.#..#.#", "#.####.#", "#......#", "########"],
    ],
  },
  tool: {
    duration: 0.5,
    frames: [
      ["...##...", ".#.##.#.", "..####..", "####.###", "###.####", "..####..", ".#.##.#.", "...##..."],
      ["#..##..#", ".######.", ".##..##.", "##....##", "##....##", ".##..##.", ".######.", "#..##..#"],
    ],
  },
  write: {
    duration: 2.4,
    frames: [
      ["........", "#.......", "#.......", "........", "........", "........", "........", "........"],
      ["........", "###.....", "###.....", "........", "........", "........", "........", "........"],
      ["........", "#####...", "#####...", "........", "........", "........", "........", "........"],
      ["........", "+++++++.", "+++++++.", "........", "#.......", "#.......", "........", "........"],
      ["........", "+++++++.", "+++++++.", "........", "####....", "####....", "........", "........"],
      ["........", "+++++++.", "+++++++.", "........", "++++++..", "++++++..", "........", "#......."],
    ],
  },
  search: {
    duration: 1.6,
    frames: [
      [".###....", "#...#...", "#...#...", "#...#...", ".####...", "....##..", ".....##.", "........"],
      ["..###...", ".#...#..", ".#...#..", ".#...#..", "..####..", ".....##.", "......##", "........"],
      ["...###..", "..#...#.", "..#...#.", "..#...#.", "...####.", "......##", ".......#", "........"],
      ["..###...", ".#...#..", ".#...#..", ".#...#..", "..####..", ".....##.", "......##", "........"],
    ],
  },
  success: {
    duration: 0.48,
    frames: [
      ["........", "........", "........", "........", "#.......", ".#......", "........", "........"],
      ["........", "........", "........", "........", "#.......", ".#......", "..#.....", "........"],
      ["........", "........", "........", ".....#..", "#...#...", ".#.#....", "..#.....", "........"],
      ["........", ".......#", "......##", ".....##.", "##.##...", ".###....", "..#.....", "........"],
    ],
  },
  error: {
    duration: 0.48,
    frames: [
      ["#..+...#", "...#.+..", ".+...#..", "#..#....", "....+..#", ".#....+.", "...#.#..", "+......#"],
      ["....#...", ".#+...#.", "...#.+..", ".+..#...", "#.....+.", "..#+..#.", ".+...#..", "...#...."],
      [".##..##.", ".###.##.", "..####..", "...##...", "..####..", ".##.###.", ".##..##.", "........"],
      ["##....##", "###..###", ".######.", "..####..", "..####..", ".######.", "###..###", "##....##"],
    ],
  },
};

function PixelGlyph({ action }: { action: LoaderAction }) {
  const { frames, duration } = LOADER_SPRITES[action];
  const n = frames.length;
  const once = isLoaderDone(action);
  return (
    <svg viewBox="0 0 8 8" className="size-full" fill="currentColor" shapeRendering="crispEdges">
      {frames.map((rows, k) => (
        <g
          key={k}
          style={{
            // The still frame: the first of a loop, the last of a one-shot.
            opacity: (once ? k === n - 1 : k === 0) ? 1 : 0,
            ...anim(`bal-f${n}-${k}`, duration, { ease: "linear", once, fill: once ? "both" : "none" }),
          }}
        >
          {rows.flatMap((row, y) =>
            [...row].map((c, x) =>
              c === "#" || c === "+" ? (
                <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} opacity={c === "+" ? 0.4 : 1} />
              ) : null,
            ),
          )}
        </g>
      ))}
    </svg>
  );
}

// --- orbit: particles in SVG -------------------------------------------------------------

const around = (k: number, n: number, r: number, offset = 0) => {
  const a = (k / n) * Math.PI * 2 + offset;
  return { cx: 12 + Math.cos(a) * r, cy: 12 + Math.sin(a) * r };
};

const BURST = [0, 1, 2, 3, 4, 5].map((k) => {
  const a = (k / 6) * Math.PI * 2 + 0.3;
  return { ...around(k, 6, 6, 0.3), bx: `${Math.cos(a) * 5}px`, by: `${Math.sin(a) * 5}px` };
});

function OrbitGlyph({ action }: { action: LoaderAction }) {
  switch (action) {
    case "think":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="currentColor">
          <circle cx={12} cy={12} r={3} style={anim("bal-pulse", 2)} />
          <g className="bal-c" style={anim("bal-spin", 2.6, { ease: "linear" })}>
            {[0, 1, 2].map((k) => (
              <circle key={k} {...around(k, 3, 8)} r={1.8} style={anim("bal-pulse", 1.3, { delay: k * 0.43 - 1.3 })} />
            ))}
          </g>
        </svg>
      );
    case "tool":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="currentColor">
          <g className="bal-c" style={anim("bal-spin", 3, { ease: "linear" })}>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <circle key={k} {...around(k, 6, 9)} r={1.5} />
            ))}
          </g>
          <g className="bal-c" style={anim("bal-unspin", 1.5, { ease: "linear" })}>
            {[0, 1, 2].map((k) => (
              <circle key={k} {...around(k, 3, 4.5)} r={1.7} opacity={0.7} />
            ))}
          </g>
        </svg>
      );
    case "write":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="currentColor">
          <rect x={3} y={18.5} width={18} height={1.5} rx={0.75} opacity={0.25} />
          {[7, 11, 15].map((y, k) => (
            <circle
              key={y}
              cx={12}
              cy={y}
              r={1.6}
              style={anim("bal-stream", 1.4, { delay: k * 0.35 - 1.4, ease: "linear" })}
            />
          ))}
          <rect x={19.5} y={5} width={1.5} height={12} rx={0.75} style={anim("bal-blink", 1, { ease: "linear" })} />
        </svg>
      );
    case "search":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="currentColor">
          <circle cx={12} cy={12} r={9} fill="none" stroke="currentColor" strokeWidth={1.2} opacity={0.22} />
          <circle cx={12} cy={12} r={1.6} />
          <g className="bal-c" style={anim("bal-spin", 1.5, { ease: "linear" })}>
            {[0, 1, 2, 3, 4].map((k) => (
              <circle key={k} {...around(0, 1, 9, -Math.PI / 2 - k * 0.32)} r={2 - k * 0.3} opacity={1 - k * 0.2} />
            ))}
          </g>
        </svg>
      );
    case "success":
      return (
        <svg
          viewBox="0 0 24 24"
          className="size-full"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {BURST.map(({ cx, cy, bx, by }, k) => (
            <circle
              key={k}
              cx={cx}
              cy={cy}
              r={1.2}
              fill="currentColor"
              stroke="none"
              opacity={0}
              style={
                {
                  "--bx": bx,
                  "--by": by,
                  ...anim("bal-burst", 0.6, { once: true, delay: 0.3, ease: "ease-out" }),
                } as React.CSSProperties
              }
            />
          ))}
          <circle cx={12} cy={12} r={9} strokeWidth={2} pathLength={1} strokeDasharray={1} style={draw(0.4)} />
          <path d="M7.5 12.5l3 3 6-6.5" strokeWidth={2.2} pathLength={1} strokeDasharray={1} style={draw(0.3, 0.3)} />
        </svg>
      );
    case "error":
      return (
        <svg viewBox="0 0 24 24" className="size-full" fill="none" stroke="currentColor" strokeLinecap="round">
          <g style={anim("bal-glitch", 0.45, { once: true })}>
            <circle cx={12} cy={12} r={9} strokeWidth={2} strokeDasharray="2.6 2.1" />
          </g>
          <path
            d="M8.5 8.5l7 7M15.5 8.5l-7 7"
            strokeWidth={2.2}
            pathLength={1}
            strokeDasharray={1}
            style={draw(0.25, 0.4)}
          />
        </svg>
      );
  }
}

// --- glyph: an animated icon -------------------------------------------------------------

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function IconGlyph({ action }: { action: LoaderAction }) {
  switch (action) {
    case "think":
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...STROKE}>
          <path
            d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"
            fill="currentColor"
            style={anim("bal-twinkle", 2.2)}
          />
          <path d="M19 17.5v3M17.5 19h3" style={anim("bal-pulse", 2.2, { delay: -1.1 })} />
        </svg>
      );
    case "tool":
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...STROKE}>
          <g className="bal-c" style={anim("bal-spin", 4, { ease: "linear" })}>
            <circle cx={12} cy={12} r={7} strokeWidth={3.4} strokeDasharray="2.75 2.75" strokeLinecap="butt" />
            <circle cx={12} cy={12} r={4.6} />
          </g>
          <circle cx={12} cy={12} r={1.4} fill="currentColor" stroke="none" />
        </svg>
      );
    case "write":
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...STROKE}>
          <path d="M4 20h16" opacity={0.25} />
          <path
            d="M4 14c1.5-3 3-3 4 0s2.5 3 4 0 2.5-3 4 0"
            pathLength={1}
            strokeDasharray={1}
            style={anim("bal-write", 1.8, { ease: "linear" })}
          />
          <path d="M19.5 8v9" style={anim("bal-blink", 0.9, { ease: "linear" })} />
        </svg>
      );
    case "search":
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...STROKE}>
          <g style={anim("bal-wander", 2)}>
            <circle cx={10.5} cy={10.5} r={5.5} />
            <path d="M14.5 14.5L19 19" />
          </g>
        </svg>
      );
    case "success":
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...STROKE}>
          <circle cx={12} cy={12} r={9} pathLength={1} strokeDasharray={1} style={draw(0.4)} />
          <path d="M8 12.5l2.8 2.8L16.5 9.5" pathLength={1} strokeDasharray={1} style={draw(0.3, 0.3)} />
        </svg>
      );
    case "error":
      return (
        <svg viewBox="0 0 24 24" className="size-full" {...STROKE}>
          <g style={anim("bal-glitch", 0.4, { once: true })}>
            <circle cx={12} cy={12} r={9} />
          </g>
          <path d="M9 9l6 6M15 9l-6 6" pathLength={1} strokeDasharray={1} style={draw(0.25, 0.35)} />
        </svg>
      );
  }
}

// --- bar: a thin indeterminate bar -------------------------------------------------------

const BAR: Record<LoaderAction, { className: string; style: React.CSSProperties }> = {
  think: { className: "w-full origin-center", style: anim("bal-breath", 1.8) },
  tool: { className: "w-[35%]", style: anim("bal-slide", 1.1, { ease: "cubic-bezier(.65,0,.35,1)" }) },
  write: { className: "w-full origin-left", style: anim("bal-grow", 2.2, { ease: "linear" }) },
  search: { className: "w-1/4", style: anim("bal-scan", 1.6) },
  success: {
    className: "w-full origin-left",
    style: anim("bal-fill", 0.45, { once: true, ease: "ease-out", fill: "backwards" }),
  },
  error: { className: "w-full", style: anim("bal-glitch", 0.45, { once: true }) },
};

function BarGlyph({ action, size }: { action: LoaderAction; size: number }) {
  const s = BAR[action];
  return (
    <span
      className="relative w-full overflow-hidden rounded-full bg-current/15"
      style={{ height: Math.max(2, Math.round(size / 10)) }}
    >
      <span className={cn("absolute inset-y-0 left-0 rounded-full bg-current", s.className)} style={s.style} />
    </span>
  );
}

// --- dither: a 1-bit canvas --------------------------------------------------------------

const TAU = Math.PI * 2;

/** Distance from (x, y) to the segment (ax, ay)–(bx, by). */
function seg(x: number, y: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k);
}

/** Each action's field: (u, v) in [-1, 1], t in seconds → intensity 0…1, thresholded by Bayer. */
export function ditherField(action: LoaderAction, u: number, v: number, t: number): number {
  const r = Math.hypot(u, v);
  if (r > 1.05) return 0;
  switch (action) {
    case "think":
      return (0.5 + 0.5 * Math.cos(r * 7 - t * 3.2)) * (1 - r * 0.75);
    case "tool": {
      const teeth = r > 0.5 && r < 0.95 ? 0.5 + 0.5 * Math.cos(6 * Math.atan2(v, u) + t * 4) : 0;
      return Math.max(teeth, r < 0.28 ? 1 : 0, r > 0.42 && r < 0.56 ? 0.75 : 0);
    }
    case "write": {
      const p = (t * 0.55) % 1.25;
      let f = 0;
      for (let k = 0; k < 3; k++) {
        if (Math.abs(v - (-0.55 + k * 0.55)) > 0.17) continue;
        const reach = (p * 3 - k) * 2 - 1;
        f = Math.max(f, u < reach ? 0.85 : u < reach + 0.25 ? 0.25 : 0.06);
      }
      return f;
    }
    case "search": {
      const behind = (((Math.atan2(v, u) - t * 3.4) % TAU) + TAU) % TAU;
      return Math.max(r < 0.95 ? Math.exp(-behind * 1.3) * (0.3 + 0.7 * r) : 0, r > 0.85 ? 0.35 : 0, r < 0.15 ? 1 : 0);
    }
    case "success": {
      // A disc fills, then a check is carved out of it, stroke by stroke.
      const k = Math.min(1, t / 0.6);
      if (r > 0.95 * Math.min(1, k * 1.6)) return 0;
      const s = Math.max(0, Math.min(1, (k - 0.4) / 0.6));
      const d1 = k > 0.2 ? seg(u, v, -0.5, 0.02, -0.12, 0.4) : 9;
      const d2 = s > 0 ? seg(u, v, -0.12, 0.4, -0.12 + 0.62 * s, 0.4 - 0.82 * s) : 9;
      return Math.min(d1, d2) < 0.16 ? 0 : 1;
    }
    case "error": {
      if (t < 0.45) return ((Math.sin(u * 37 + t * 91) * Math.cos(v * 23 - t * 57) + 1) / 2) * 0.9;
      const d = Math.min(seg(u, v, -0.5, -0.5, 0.5, 0.5), seg(u, v, 0.5, -0.5, -0.5, 0.5));
      return r < 0.95 && d >= 0.17 ? 1 : 0;
    }
  }
}

/** The still frame of a field: a telling instant, or the held end of a one-shot. */
const STILL_T = (action: LoaderAction) => (isLoaderDone(action) ? 9 : 0.6);

function DitherGlyph({ action, size }: { action: LoaderAction; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const n = size >= 32 ? 16 : size >= 20 ? 10 : 8;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const cell = (size * dpr) / n;
    const color = getComputedStyle(canvas).color;
    const once = isLoaderDone(action);
    const paint = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.beginPath();
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const u = ((x + 0.5) / n) * 2 - 1;
          const v = ((y + 0.5) / n) * 2 - 1;
          if (ditherField(action, u, v, t) > bayer4(x, y)) ctx.rect(x * cell, y * cell, cell, cell);
        }
      }
      ctx.fillStyle = color;
      ctx.fill();
    };
    const still =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      canvas.closest("[data-motion=reduced]") !== null;
    if (still) {
      paint(STILL_T(action));
      return;
    }
    let raf = 0;
    let visible = true;
    let last = Number.NEGATIVE_INFINITY;
    const start = performance.now();
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((e) => {
            visible = e[e.length - 1]?.isIntersecting ?? true;
          });
    io?.observe(canvas);
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      if (once && t > 1.2) {
        paint(STILL_T(action));
        return;
      }
      // Twenty frames a second is plenty for a 1-bit glyph; nothing off screen.
      if (visible && now - last >= 50) {
        last = now;
        paint(t);
      }
      raf = requestAnimationFrame(tick);
    };
    paint(0);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, [action, size]);
  return <canvas ref={ref} className="block size-full [image-rendering:pixelated]" />;
}

// --- the loader --------------------------------------------------------------------------

function Glyph({ action, variant, size }: { action: LoaderAction; variant: LoaderVariant; size: number }) {
  switch (variant) {
    case "dots":
      return <DotsGlyph action={action} />;
    case "dither":
      return <DitherGlyph action={action} size={size} />;
    case "pixel":
      return <PixelGlyph action={action} />;
    case "orbit":
      return <OrbitGlyph action={action} />;
    case "bar":
      return <BarGlyph action={action} size={size} />;
    case "glyph":
      return <IconGlyph action={action} />;
  }
}

export function ActionLoader({
  action = "think",
  variant = "dots",
  size = "default",
  label,
  tone = "auto",
  effect = "inherit",
  className,
  ...props
}: ActionLoaderProps) {
  const m = useMotionPreset();
  const px = PX[size];
  const done = isLoaderDone(action);
  const hidden = { opacity: 0, scale: 0.5, filter: "blur(2px)" };
  return (
    <span
      data-slot="action-loader"
      data-action={action}
      data-variant={variant}
      data-size={size}
      data-tone={tone}
      {...effectProps(effect)}
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-2",
        size === "lg" ? "text-base" : "text-sm",
        effectClass(effect),
        className,
      )}
      {...(label ? { role: "status" } : {})}
      {...props}
    >
      <style href="bibz-action-loader" precedence="default">
        {CSS}
      </style>
      <span
        aria-hidden
        data-slot="action-loader-glyph"
        className={cn(
          "inline-grid place-items-center transition-colors duration-base",
          // A bar gives way in a narrow container; the square glyphs never do.
          variant === "bar" ? "min-w-0 max-w-full" : "shrink-0",
          TONE[tone === "auto" ? action : tone],
        )}
        style={{ height: px, width: variant === "bar" ? px * 2.5 : px }}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={`${variant}:${action}`}
            className="col-start-1 row-start-1 flex size-full items-center justify-center"
            initial={hidden}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ ...hidden, transition: m.transition.exit }}
            transition={done ? m.spring.snappy : m.transition.enter}
          >
            <Glyph action={action} variant={variant} size={px} />
          </motion.span>
        </AnimatePresence>
      </span>
      {label ? (
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={done ? action : "running"}
            data-slot="action-loader-label"
            className={cn("min-w-0 truncate", done ? "text-foreground" : "text-muted-foreground")}
            initial={{ opacity: 0, y: m.distance / 2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -m.distance / 2, transition: m.transition.exit }}
            transition={m.transition.enter}
          >
            {!done && typeof label === "string" ? <Shimmer as="span">{label}</Shimmer> : label}
          </motion.span>
        </AnimatePresence>
      ) : null}
    </span>
  );
}
