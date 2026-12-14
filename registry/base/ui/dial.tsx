/**
 * Dial — a radial menu of cogwheels. A round button; tap it and rings fan out
 * around it, one ring per setting; press and hold it and another set opens
 * (hold again to switch back: the rings fold in and the others fan out).
 * Every ring turns (drag or fling it, scroll on it as far as you like, arrow
 * keys, or tap a name to move one notch) and the name under the lens is picked
 * live, at every notch; once let go it lands on the nearest notch.
 *
 * Parts: Dial (root and stage), DialTrigger (the round button), DialHotspot
 * (instead of a button, or beside it: the corner or a strip of the side that
 * opens the rings on a `gesture`: tap, double-tap, hold or swipe in), DialLayer
 * (`on="tap"` or `on="hold"`: the rings that open on a tap or a hold),
 * DialRing (one ring of names: `items` with an optional `icon`, `color`, and
 * `content`, a block shown in the free corner while that name is picked;
 * `value` / `defaultValue`, `onValueChange` live, `onValueCommit` once settled,
 * `label`, `thickness`, `itemSize`), DialSlider (one ring you drag a number
 * along: `min`, `max`, `step`, `format`, the same value props).
 * Dial props:
 * - `variant`: corner (a quarter hugging a corner), edge (half a wheel along a
 *   side), fullscreen (over a dimmed page, the pick named in the middle),
 *   floating (a button you drag anywhere; near an edge it opens away from it);
 * - `shape`: arc (round rings), oval (stretched along the screen, every ring
 *   the same thickness all round), line (straight rows, like rulers);
 * - `appearance`: segments (a tile per name), track (a bezel under a lens),
 *   glass (the same, frosted), minimal (names on a rail);
 * - `size` (sm, md, lg), `thickness` and `gap` (px), `itemSize` (px a name
 *   takes along its ring), `span` (degrees the rings cover; px for a line),
 *   `rotate` (degrees to turn the whole fan), `squash` (an oval's flatness);
 * - `backdrop`: scrim (a halo behind the rings), veil (the page fades out from
 *   them, like a dialog's), none;
 * - `anchor` (corner or side), `strategy` (fixed or absolute), `holdDelay` (ms);
 * - `open` / `onOpenChange` (controlled) or `handle` (`open(layer, at)`,
 *   `close()`, `toggle()`): open it from any event of your own; a floating
 *   dial opens where the event happened.
 * Every name takes the same room on every ring (`itemSize`); a short list loops.
 */
"use client";

import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  usePresence,
  useTransform,
} from "motion/react";
import * as React from "react";
import { Cog, X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

export interface DialItem {
  readonly value: string;
  readonly label: string;
  /** Drawn above the name. */
  readonly icon?: React.ReactNode;
  /** A swatch before the name: any CSS colour or gradient. */
  readonly color?: string;
  /** A block shown while this name is picked (text, a preview, anything). */
  readonly content?: React.ReactNode;
}

export type DialVariant = "corner" | "edge" | "fullscreen" | "floating";
export type DialShape = "arc" | "oval" | "line";
export type DialAppearance = "segments" | "track" | "glass" | "minimal";
export type DialSize = "sm" | "md" | "lg";
export type DialBackdrop = "scrim" | "veil" | "none";
export type DialAnchor =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "top"
  | "right"
  | "bottom"
  | "left";
type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";
type Side = "top" | "right" | "bottom" | "left";
type Layer = "tap" | "hold";
interface Point {
  readonly x: number;
  readonly y: number;
}
interface Band {
  readonly inner: number;
  readonly outer: number;
}

const TRIGGER = 56;
const INSET = 16;
const GAP = 6;
/** How long the open rings take to fold in before another layer fans out, ms. */
const SWAP = 220;
const BAND: Record<DialSize, number> = { sm: 46, md: 58, lg: 74 };
const ITEM: Record<DialSize, number> = { sm: 0.86, md: 1, lg: 1.18 };
const TEXT: Record<DialSize, string> = { sm: "text-[11px]", md: "text-xs", lg: "text-sm" };
/** Screen angles (degrees, clockwise from the right) where each corner's quarter starts. */
const CORNER_START: Record<Corner, number> = {
  "bottom-right": 180,
  "bottom-left": 270,
  "top-left": 0,
  "top-right": 90,
};
const SIDE_START: Record<Side, number> = { right: 90, bottom: 180, left: 270, top: 0 };

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const wrap = (i: number, n: number) => ((i % n) + n) % n;
const norm180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const isSide = (a: DialAnchor): a is Side => a in SIDE_START;
const sideOf = (a: DialAnchor): Side => (isSide(a) ? a : a.endsWith("right") ? "right" : "left");
const cornerOf = (a: DialAnchor): Corner =>
  isSide(a)
    ? ({ right: "bottom-right", left: "bottom-left", top: "top-right", bottom: "bottom-right" } as const)[a]
    : a;

function triggerPoint(variant: DialVariant, anchor: DialAnchor, w: number, h: number): Point {
  const c = INSET + TRIGGER / 2;
  if (variant === "edge") {
    const side = sideOf(anchor);
    if (side === "right") return { x: w - c, y: h / 2 };
    if (side === "left") return { x: c, y: h / 2 };
    return { x: w / 2, y: side === "top" ? c : h - c };
  }
  const corner = cornerOf(anchor);
  return { x: corner.endsWith("right") ? w - c : c, y: corner.startsWith("bottom") ? h - c : c };
}

/**
 * Where the rings run. A position on a ring is `u` along it (degrees round an arc or an
 * oval, px along a line) and `r` across it (the radius, or the distance from the line's
 * origin). The visible window runs from `start`, `span` long; the lens sits at `pointer`.
 */
interface Geometry {
  readonly variant: DialVariant;
  readonly shape: DialShape;
  /** The centre of an arc or an oval; the origin of a line. */
  readonly cx: number;
  readonly cy: number;
  /** An oval's stretch on each axis (1 and 1 for an arc). */
  readonly ax: number;
  readonly ay: number;
  /** An oval: the ellipse its rings run round at `r = base`; past it they keep their thickness. */
  readonly oval: Oval | null;
  readonly base: number;
  /** A line: the unit vectors along it and across it (away from the button). */
  readonly dx: number;
  readonly dy: number;
  readonly nx: number;
  readonly ny: number;
  readonly start: number;
  readonly span: number;
  readonly pointer: number;
  /** A whole ring, all the way round. */
  readonly full: boolean;
  readonly bands: readonly Band[];
}

/**
 * An oval's rings are parallel curves of one ellipse (semi-axes `a`, `b`), so every ring
 * keeps its thickness all the way round, and `u` runs at an even pace along them: two tables,
 * sampled every half degree, turn `u` into the ellipse's own angle `t` (radians) and back.
 */
interface Oval {
  readonly a: number;
  readonly b: number;
  readonly tOfU: Float64Array;
  readonly uOfT: Float64Array;
}
const SAMPLES = 720;

function ovalPoint(a: number, b: number, t: number, d: number): Point {
  const c = Math.cos(t);
  const s = Math.sin(t);
  const len = Math.hypot(a * s, b * c) || 1;
  return { x: a * c + (d * b * c) / len, y: b * s + (d * a * s) / len };
}

/** `ref`: the offset (px past the ellipse) whose pace `u` follows. */
function makeOval(a: number, b: number, ref: number): Oval {
  const uOfT = new Float64Array(SAMPLES + 1);
  let prev = ovalPoint(a, b, 0, ref);
  for (let i = 1; i <= SAMPLES; i++) {
    const p = ovalPoint(a, b, (i / SAMPLES) * 2 * Math.PI, ref);
    uOfT[i] = (uOfT[i - 1] ?? 0) + Math.hypot(p.x - prev.x, p.y - prev.y);
    prev = p;
  }
  const total = uOfT[SAMPLES] || 1;
  for (let i = 0; i <= SAMPLES; i++) uOfT[i] = ((uOfT[i] ?? 0) / total) * 360;
  const tOfU = new Float64Array(SAMPLES + 1);
  let i = 0;
  for (let j = 0; j <= SAMPLES; j++) {
    const target = (j / SAMPLES) * 360;
    while (i < SAMPLES - 1 && (uOfT[i + 1] ?? 360) < target) i++;
    const lo = uOfT[i] ?? 0;
    const hi = uOfT[i + 1] ?? 360;
    tOfU[j] = ((i + (hi > lo ? (target - lo) / (hi - lo) : 0)) / SAMPLES) * 2 * Math.PI;
  }
  return { a, b, tOfU, uOfT };
}

/** Reads a table sampled over one turn (`turn` units) at `v`, whole turns carried over. */
function lookup(table: Float64Array, v: number, turn: number, out: number): number {
  const turns = Math.floor(v / turn);
  const x = ((v - turns * turn) / turn) * SAMPLES;
  const i = Math.min(SAMPLES - 1, Math.floor(x));
  const lo = table[i] ?? 0;
  const hi = table[i + 1] ?? out;
  return turns * out + lo + (hi - lo) * (x - i);
}

function at(g: Geometry, u: number, r: number): Point {
  if (g.shape === "line") return { x: g.cx + u * g.dx + r * g.nx, y: g.cy + u * g.dy + r * g.ny };
  if (g.oval) {
    const p = ovalPoint(g.oval.a, g.oval.b, lookup(g.oval.tOfU, u, 360, 2 * Math.PI), r - g.base);
    return { x: g.cx + p.x, y: g.cy + p.y };
  }
  const a = rad(u);
  return { x: g.cx + r * Math.cos(a), y: g.cy + r * Math.sin(a) };
}

/** The ring coordinates of a point of the stage. */
function locate(g: Geometry, x: number, y: number): { u: number; r: number } {
  const px = x - g.cx;
  const py = y - g.cy;
  if (g.shape === "line") return { u: px * g.dx + py * g.dy, r: px * g.nx + py * g.ny };
  if (!g.oval) return { u: deg(Math.atan2(py, px)), r: Math.hypot(px, py) };
  // The foot of the point on the ellipse (a few Newton steps), then how far past it.
  const { a, b } = g.oval;
  let t = Math.atan2(py * a, px * b);
  for (let i = 0; i < 6; i++) {
    const c = Math.cos(t);
    const s = Math.sin(t);
    const ex = px - a * c;
    const ey = py - b * s;
    const f = ex * -a * s + ey * b * c;
    const df = -(a * a * s * s + b * b * c * c) - (ex * a * c + ey * b * s);
    if (Math.abs(df) < 1e-9) break;
    t -= f / df;
  }
  const c = Math.cos(t);
  const s = Math.sin(t);
  const len = Math.hypot(a * s, b * c) || 1;
  const d = ((px - a * c) * b * c + (py - b * s) * a * s) / len;
  const turn = 2 * Math.PI;
  const tt = ((t % turn) + turn) % turn;
  return { u: norm180(lookup(g.oval.uOfT, tt, turn, 360)), r: g.base + d };
}

/** How many px one unit of `u` covers at `u`, `r`. */
function pxPerU(g: Geometry, u: number, r: number): number {
  if (g.shape === "line") return 1;
  if (g.oval) {
    const p = at(g, u - 0.25, r);
    const q = at(g, u + 0.25, r);
    return Math.max(0.01, Math.hypot(q.x - p.x, q.y - p.y) * 2);
  }
  return rad(1) * Math.max(1, r);
}

/** The half-widths of the curve `r` runs along (a circle's radius, twice). */
function reachOf(g: Geometry, r: number): Point {
  if (g.oval) return { x: g.oval.a + r - g.base, y: g.oval.b + r - g.base };
  return { x: r, y: r };
}

/** The ring coordinates of a point, the lens's side of the seam. */
function along(g: Geometry, u: number): number {
  return g.shape === "line" ? u - g.pointer : norm180(u - g.pointer);
}

/** A piece of a band between `u0` and `u1`, its corners rounded by `round` px. */
function bandPath(g: Geometry, b: Band, u0: number, u1: number, round = 0): string {
  const f = (p: Point) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  const curved = g.shape !== "line";
  const edge = (r: number, from: number, to: number) => {
    const n = curved ? Math.max(1, Math.ceil(Math.abs(to - from) / 3)) : 1;
    const pts: string[] = [];
    for (let i = 1; i <= n; i++) pts.push(f(at(g, from + ((to - from) * i) / n, r)));
    return pts.join("L");
  };
  if (curved && u1 - u0 >= 359.9) {
    return `M${f(at(g, u0, b.outer))}L${edge(b.outer, u0, u0 + 360)}Z M${f(at(g, u0, b.inner))}L${edge(b.inner, u0, u0 + 360)}Z`;
  }
  const mid = (u0 + u1) / 2;
  const rr = Math.max(0, Math.min(round, (b.outer - b.inner) / 2, ((u1 - u0) * pxPerU(g, mid, b.inner)) / 2));
  if (rr < 0.5) {
    return `M${f(at(g, u0, b.outer))}L${edge(b.outer, u0, u1)}L${f(at(g, u1, b.inner))}L${edge(b.inner, u1, u0)}Z`;
  }
  const dO = rr / pxPerU(g, mid, b.outer);
  const dI = rr / pxPerU(g, mid, b.inner);
  return [
    `M${f(at(g, u0 + dO, b.outer))}`,
    `L${edge(b.outer, u0 + dO, u1 - dO)}`,
    `Q${f(at(g, u1, b.outer))} ${f(at(g, u1, b.outer - rr))}`,
    `L${f(at(g, u1, b.inner + rr))}`,
    `Q${f(at(g, u1, b.inner))} ${f(at(g, u1 - dI, b.inner))}`,
    `L${edge(b.inner, u1 - dI, u0 + dI)}`,
    `Q${f(at(g, u0, b.inner))} ${f(at(g, u0, b.inner + rr))}`,
    `L${f(at(g, u0, b.outer - rr))}`,
    `Q${f(at(g, u0, b.outer))} ${f(at(g, u0 + dO, b.outer))}Z`,
  ].join("");
}

interface LayoutOptions {
  readonly variant: DialVariant;
  readonly anchor: DialAnchor;
  readonly shape: DialShape;
  readonly size: DialSize;
  readonly w: number;
  readonly h: number;
  readonly at: Point;
  readonly span: number | undefined;
  readonly rotate: number;
  readonly thickness: number | undefined;
  readonly gap: number;
  readonly squash: number;
  /** One entry per ring: its own thickness, if it asks for one. */
  readonly rings: readonly (number | undefined)[];
  /** A round button sits at `at`: the rings keep clear of it. */
  readonly button: boolean;
}

/** Lays the rings out from `r0` within `room`: each takes its own thickness, or a share of the room. */
function stack(o: LayoutOptions, r0: number, room: number, band: number): Band[] {
  const n = Math.max(1, o.rings.length);
  const auto = Math.max(32, Math.min(band, (room - r0) / n - o.gap));
  let r = r0;
  return o.rings.map((own) => {
    const thick = own ?? o.thickness ?? auto;
    const b = { inner: r, outer: r + thick };
    r += thick + o.gap;
    return b;
  });
}

const BASE = {
  variant: "corner" as DialVariant,
  shape: "arc" as DialShape,
  ax: 1,
  ay: 1,
  oval: null,
  base: 0,
  dx: 0,
  dy: 0,
  nx: 0,
  ny: 0,
};

/** Where the wheels turn and how thick each ring is: corner and edge wheels turn about the
 *  stage's own corner or side, so their rings meet the edges; the others turn about a point. */
function layout(o: LayoutOptions): Geometry {
  if (o.shape === "line") return lineLayout(o);
  const { variant, anchor, w, h, at: p } = o;
  const clear = o.button ? TRIGGER / 2 + 12 : 12;
  const side = variant === "edge" ? sideOf(anchor) : null;
  let ax = 1;
  let ay = 1;
  if (o.shape === "oval") {
    // The oval stretches the way there is more room: across a side's half, a corner's whole.
    const k = Math.sqrt(clamp(o.squash, 0.3, 1));
    const ex = side === "top" || side === "bottom" ? w / 2 : w;
    const ey = side === "left" || side === "right" ? h / 2 : h;
    ax = ex >= ey ? 1 / k : k;
    ay = ex >= ey ? k : 1 / k;
  }
  const dist = (x: number, y: number) => Math.hypot(x / ax, y / ay);
  const across = clear / Math.min(ax, ay);
  // The outermost `r` that still fits `ex` by `ey` px: past the ellipse, rings grow by px.
  const roomFor = (r0: number, ex: number, ey: number, margin: number) =>
    r0 + Math.min(ex - r0 * ax, ey - r0 * ay) - margin;
  let band = BAND[o.size];
  let cx = p.x;
  let cy = p.y;
  let start = 90;
  let span = 360;
  let r0 = across;
  let room: number;
  if (variant === "corner") {
    const corner = cornerOf(anchor);
    cx = corner.endsWith("right") ? w : 0;
    cy = corner.startsWith("bottom") ? h : 0;
    start = CORNER_START[corner];
    span = 90;
    r0 = dist(p.x - cx, p.y - cy) + across;
    room = roomFor(r0, w, h, 8);
  } else if (side) {
    if (side === "left" || side === "right") cx = side === "right" ? w : 0;
    else cy = side === "bottom" ? h : 0;
    start = SIDE_START[side];
    span = 180;
    r0 = dist(p.x - cx, p.y - cy) + across;
    room = side === "left" || side === "right" ? roomFor(r0, w, h / 2, 8) : roomFor(r0, w / 2, h, 8);
    band *= 1.25;
  } else if (variant === "fullscreen") {
    cx = w / 2;
    cy = h / 2;
    r0 = Math.max(across + 16, Math.min(w / ax, h / ay) * 0.15);
    room = roomFor(r0, w / 2, h / 2, 12);
    band *= 1.3;
  } else {
    // Floating: near an edge the wheel turns its back to it, half a wheel, a quarter in a corner.
    const reach = r0 + o.rings.length * (band + o.gap) + 8;
    const nearX = p.x < reach * ax ? -1 : p.x > w - reach * ax ? 1 : 0;
    const nearY = p.y < reach * ay ? -1 : p.y > h - reach * ay ? 1 : 0;
    room = roomFor(r0, w / 2, h / 2, 0);
    if (nearX || nearY) {
      const away = deg(Math.atan2(-nearY, -nearX));
      span = nearX && nearY ? 90 : 180;
      start = away - span / 2;
      room = nearX && nearY ? roomFor(r0, w, h, 8) : nearX ? roomFor(r0, w, h / 2, 0) : roomFor(r0, w / 2, h, 0);
    }
  }
  // Without a button in the middle the first ring still needs room for its names.
  r0 = Math.max(r0, 52);
  const pointer = start + span / 2 + o.rotate;
  const shown = o.span === undefined ? span : clamp(o.span, 20, 360);
  const bands = stack(o, r0, room, band);
  const outer = bands.at(-1)?.outer ?? r0;
  return {
    ...BASE,
    variant,
    shape: o.shape,
    cx,
    cy,
    ax,
    ay,
    oval: o.shape === "oval" ? makeOval(r0 * ax, r0 * ay, (outer - r0) / 2) : null,
    base: r0,
    start: pointer - shown / 2,
    span: shown,
    pointer,
    full: shown >= 359.9,
    bands,
  };
}

/** Straight rows (or columns on a side), stacked away from the button. */
function lineLayout(o: LayoutOptions): Geometry {
  const { variant, anchor, w, h, at: p } = o;
  const clear = o.button ? TRIGGER / 2 + 12 : 12;
  const band = BAND[o.size];
  let nx = 0;
  let ny = -1;
  let ox = w / 2;
  let oy = h;
  let length = Math.min(w - 2 * INSET, 560);
  let r0 = clear;
  if (variant === "edge") {
    const side = sideOf(anchor);
    if (side === "left" || side === "right") {
      nx = side === "right" ? -1 : 1;
      ny = 0;
      ox = side === "right" ? w : 0;
      oy = h / 2;
      length = Math.min(h - 2 * INSET, 640);
      r0 = Math.abs(p.x - ox) + clear;
    } else {
      ny = side === "bottom" ? -1 : 1;
      oy = side === "bottom" ? h : 0;
      length = Math.min(w - 2 * INSET, 720);
      r0 = Math.abs(p.y - oy) + clear;
    }
  } else if (variant === "corner") {
    const corner = cornerOf(anchor);
    ny = corner.startsWith("bottom") ? -1 : 1;
    oy = ny < 0 ? h : 0;
    ox = corner.endsWith("right") ? w - INSET - length / 2 : INSET + length / 2;
    r0 = Math.abs(p.y - oy) + clear;
  } else if (variant === "fullscreen") {
    length = Math.min(w - 2 * INSET, 720);
    const thick = o.thickness ?? band * 1.3;
    const total = o.rings.reduce<number>((t, own) => t + (own ?? thick) + o.gap, -o.gap);
    oy = h / 2 + total / 2;
    r0 = 0;
  } else {
    ny = p.y > h / 2 ? -1 : 1;
    length = Math.min(w - 2 * INSET, 520);
    ox = clamp(p.x, INSET + length / 2, w - INSET - length / 2);
    oy = p.y;
  }
  if (o.span !== undefined) length = clamp(o.span, 80, Math.max(80, (nx ? h : w) - 2 * INSET));
  const room = nx < 0 ? ox : nx > 0 ? w - ox : ny < 0 ? oy : h - oy;
  return {
    ...BASE,
    variant,
    shape: "line",
    cx: ox,
    cy: oy,
    dx: -ny,
    dy: nx,
    nx,
    ny,
    start: -length / 2,
    span: length,
    pointer: 0,
    full: false,
    bands: stack(o, r0, room - 8, variant === "fullscreen" ? band * 1.3 : band),
  };
}

interface DialContextValue {
  readonly variant: DialVariant;
  readonly shape: DialShape;
  readonly appearance: DialAppearance;
  readonly size: DialSize;
  readonly anchor: DialAnchor;
  readonly span: number | undefined;
  readonly rotate: number;
  readonly thickness: number | undefined;
  readonly gap: number;
  readonly itemSize: number | undefined;
  readonly squash: number;
  readonly box: { readonly w: number; readonly h: number };
  readonly at: Point;
  readonly layer: Layer | null;
  readonly setLayer: (next: Layer | null) => void;
  readonly hasHold: boolean;
  readonly hasTrigger: boolean;
  readonly holdDelay: number;
  readonly stage: React.RefObject<HTMLDivElement | null>;
  readonly moveTo: (p: Point) => void;
  readonly backdrop: DialBackdrop;
  readonly shown: Shown;
  readonly show: (label: string | undefined, value: string | undefined, content?: React.ReactNode) => void;
}

interface Shown {
  readonly label?: string;
  readonly value?: string;
  readonly content?: React.ReactNode;
}

const DialContext = React.createContext<DialContextValue | null>(null);
const GeometryContext = React.createContext<Geometry | null>(null);
const RingIndex = React.createContext({ index: 0, count: 1 });

function useDial() {
  const ctx = React.useContext(DialContext);
  if (!ctx) throw new Error("Dial parts must sit inside <Dial>.");
  return ctx;
}

export interface DialProps extends Omit<React.ComponentProps<"div">, "children"> {
  variant?: DialVariant;
  shape?: DialShape;
  appearance?: DialAppearance;
  size?: DialSize;
  /** A corner for corner, fullscreen and floating (where the button sits); a side for edge. */
  anchor?: DialAnchor;
  /** Degrees of turn the rings cover (px for a line). Default: the variant's own. */
  span?: number;
  /** Degrees to turn the whole fan, the lens with it. */
  rotate?: number;
  /** Every ring's thickness, px. Default: from `size` and the room. */
  thickness?: number;
  /** Space between two rings, px. */
  gap?: number;
  /** Room a name takes along its ring, px. */
  itemSize?: number;
  /** An oval's height over its width (0.3 to 1). */
  squash?: number;
  /** Behind the open rings: a soft halo (scrim), the whole page veiled like a dialog (veil), or nothing. */
  backdrop?: DialBackdrop;
  /** `fixed`: over the window. `absolute`: over the nearest positioned parent. */
  strategy?: "fixed" | "absolute";
  /** How long a press must last to open the hold layer, ms. Default 450. */
  holdDelay?: number;
  /** Which layer is open (controlled). */
  open?: Layer | null;
  onOpenChange?: (open: Layer | null) => void;
  /** Open or close it from any event of your own: a shortcut, a gesture, a double click. */
  handle?: React.Ref<DialHandle>;
  children?: React.ReactNode;
}

export interface DialHandle {
  /** Opens a layer (default the tap one); a floating dial opens at `at`, a point of the window. */
  open: (layer?: Layer, at?: Point) => void;
  close: () => void;
  /** Opens the layer, or closes the dial when that layer is already open. */
  toggle: (layer?: Layer, at?: Point) => void;
}

function Dial({
  variant = "corner",
  shape = "arc",
  appearance = "segments",
  size = "md",
  anchor = "bottom-right",
  span,
  rotate = 0,
  thickness,
  gap = GAP,
  itemSize,
  squash = 0.62,
  backdrop = "scrim",
  strategy = "fixed",
  holdDelay = 450,
  open,
  onOpenChange,
  handle,
  className,
  children,
  ...props
}: DialProps) {
  const stage = React.useRef<HTMLDivElement>(null);
  const [inner, setInner] = React.useState<Layer | null>(null);
  const layer = open === undefined ? inner : open;
  const current = React.useRef(layer);
  current.current = layer;
  const swap = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const [box, setBox] = React.useState({ w: 0, h: 0 });
  const [moved, setMoved] = React.useState<Point | null>(null);
  const [shown, setShown] = React.useState<Shown>({});

  React.useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  React.useEffect(() => () => clearTimeout(swap.current), []);

  const setLayer = React.useCallback(
    (next: Layer | null) => {
      clearTimeout(swap.current);
      const apply = (l: Layer | null) => {
        setInner(l);
        if (!l) setShown({});
        onOpenChange?.(l);
      };
      // From one layer to the other: the open rings fold in, then the others fan out.
      if (current.current && next && current.current !== next) {
        apply(null);
        swap.current = setTimeout(() => apply(next), SWAP);
      } else apply(next);
    },
    [onOpenChange],
  );

  React.useEffect(() => {
    if (!layer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setLayer(null);
      stage.current?.querySelector<HTMLElement>('[data-slot="dial-trigger"], [data-slot="dial-hotspot"]')?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [layer, setLayer]);

  const parts = React.Children.toArray(children);
  const hasHold = parts.some(
    (c) => React.isValidElement<DialLayerProps>(c) && c.type === DialLayer && c.props.on === "hold",
  );
  const hasTrigger = parts.some((c) => React.isValidElement(c) && c.type === DialTrigger);

  React.useImperativeHandle(handle, () => {
    const open = (l: Layer = "tap", p?: Point) => {
      const r = stage.current?.getBoundingClientRect();
      if (p && r && variant === "floating") setMoved({ x: p.x - r.left, y: p.y - r.top });
      setLayer(l);
    };
    return {
      open,
      close: () => setLayer(null),
      toggle: (l: Layer = "tap", p?: Point) => (current.current === l ? setLayer(null) : open(l, p)),
    };
  }, [setLayer, variant]);
  const at =
    variant === "floating" && moved
      ? { x: clamp(moved.x, TRIGGER / 2, box.w - TRIGGER / 2), y: clamp(moved.y, TRIGGER / 2, box.h - TRIGGER / 2) }
      : triggerPoint(variant, anchor, box.w, box.h);
  const show = React.useCallback(
    (label?: string, value?: string, content?: React.ReactNode) => setShown({ label, value, content }),
    [],
  );

  const ctx: DialContextValue = {
    variant,
    shape,
    appearance,
    size,
    anchor,
    span,
    rotate,
    thickness,
    gap,
    itemSize,
    squash,
    backdrop,
    box,
    at,
    layer,
    setLayer,
    hasHold,
    hasTrigger,
    holdDelay,
    stage,
    moveTo: setMoved,
    shown,
    show,
  };

  return (
    <DialContext.Provider value={ctx}>
      <div
        ref={stage}
        data-slot="dial"
        data-variant={variant}
        data-shape={shape}
        data-appearance={appearance}
        data-open={layer ?? undefined}
        className={cn("pointer-events-none inset-0 z-50", strategy === "fixed" ? "fixed" : "absolute", className)}
        {...props}
      >
        {children}
      </div>
    </DialContext.Provider>
  );
}

/** The round button: tap to open or close, hold to open the hold layer (or swap layers), drag it when floating. */
function DialTrigger({ className, children, style, ...props }: React.ComponentProps<"button">) {
  const ctx = useDial();
  const m = useMotionPreset();
  const press = React.useRef<{ x: number; y: number; from: Point; held: boolean; drag: boolean } | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const [holding, setHolding] = React.useState(false);
  const open = ctx.layer !== null;

  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  React.useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      data-slot="dial-trigger"
      data-state={open ? "open" : "closed"}
      aria-haspopup="true"
      aria-expanded={open}
      aria-label="Open the dial"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        press.current = { x: e.clientX, y: e.clientY, from: ctx.at, held: false, drag: false };
        if (!ctx.hasHold) return;
        setHolding(true);
        timer.current = setTimeout(() => {
          if (!press.current) return;
          press.current.held = true;
          setHolding(false);
          ctx.setLayer(ctx.layer === "hold" ? "tap" : "hold");
          if (typeof navigator !== "undefined") navigator.vibrate?.(8);
        }, ctx.holdDelay);
      }}
      onPointerMove={(e) => {
        const p = press.current;
        if (!p || p.held || ctx.variant !== "floating") return;
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (!p.drag && Math.hypot(dx, dy) < 6) return;
        if (!p.drag) stop();
        p.drag = true;
        ctx.moveTo({ x: p.from.x + dx, y: p.from.y + dy });
      }}
      onPointerUp={() => {
        const p = press.current;
        press.current = null;
        stop();
        if (p && !p.held && !p.drag) ctx.setLayer(open ? null : "tap");
      }}
      onPointerCancel={() => {
        press.current = null;
        stop();
      }}
      onClick={(e) => {
        // Keyboard only (pointer presses are handled above): Enter opens the tap layer, Shift+Enter the hold one.
        if (e.detail !== 0) return;
        ctx.setLayer(open && !e.shiftKey ? null : e.shiftKey && ctx.hasHold ? "hold" : "tap");
      }}
      className={cn(
        "pointer-events-auto absolute z-20 grid size-14 -translate-1/2 touch-none place-items-center rounded-full shadow-lg outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-6",
        "transition-transform duration-fast active:scale-95",
        ctx.appearance === "glass"
          ? "border border-line bg-popover/60 text-foreground backdrop-blur-xl"
          : "bg-primary text-primary-foreground",
        ctx.variant === "floating" && "cursor-grab active:cursor-grabbing",
        className,
      )}
      style={{ left: ctx.at.x, top: ctx.at.y, ...style }}
      {...props}
    >
      <svg aria-hidden viewBox="0 0 64 64" className="pointer-events-none absolute -inset-1 size-16! -rotate-90">
        <motion.circle
          cx="32"
          cy="32"
          r="30"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          className="stroke-primary"
          initial={false}
          animate={{ pathLength: holding ? 1 : 0, opacity: holding ? 1 : 0 }}
          transition={holding ? { duration: ctx.holdDelay / 1000, ease: "linear" } : { duration: 0.12 }}
        />
      </svg>
      <motion.span
        className="col-start-1 row-start-1 grid place-items-center"
        initial={false}
        animate={{ rotate: open ? 120 : 0, opacity: open ? 0 : 1, scale: open ? 0.6 : 1 }}
        transition={m.spring.snappy}
      >
        {children ?? <Cog />}
      </motion.span>
      <motion.span
        aria-hidden
        className="col-start-1 row-start-1 grid place-items-center"
        initial={false}
        animate={{ rotate: open ? 0 : -120, opacity: open ? 1 : 0, scale: open ? 1 : 0.6 }}
        transition={m.spring.snappy}
      >
        <X />
      </motion.span>
    </button>
  );
}

export type DialGesture = "tap" | "double-tap" | "hold" | "swipe";

export interface DialHotspotProps extends React.ComponentProps<"div"> {
  /** What opens the dial here: a tap, two quick taps, a press held, or a swipe in from the edge. */
  gesture?: DialGesture;
  /** The layer it opens. Default `tap`. */
  layer?: Layer;
  /** How far the zone reaches in from the corner or the side, px. Default 56. */
  reach?: number;
}

/**
 * An invisible zone in place of the button (or beside it): the dial's corner, or a strip along
 * its side, that opens the rings on a gesture. A small mark shows where it is; pass children
 * to draw your own (or `null` for none).
 */
function DialHotspot({
  gesture = "tap",
  layer = "tap",
  reach = 56,
  className,
  style,
  children,
  ...props
}: DialHotspotProps) {
  const ctx = useDial();
  const press = React.useRef<{ x: number; y: number; done: boolean } | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastTap = React.useRef(0);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const edge = ctx.variant === "edge";
  const side = sideOf(ctx.anchor);
  const corner = cornerOf(ctx.anchor);
  // Which way is "in", away from the edge or the corner.
  const inX = edge ? (side === "left" ? 1 : side === "right" ? -1 : 0) : corner.endsWith("right") ? -1 : 1;
  const inY = edge ? (side === "top" ? 1 : side === "bottom" ? -1 : 0) : corner.startsWith("bottom") ? -1 : 1;
  const place: React.CSSProperties = edge
    ? side === "left" || side === "right"
      ? { [side]: 0, top: "20%", height: "60%", width: reach }
      : { [side]: 0, left: "20%", width: "60%", height: reach }
    : {
        [corner.endsWith("right") ? "right" : "left"]: 0,
        [corner.startsWith("bottom") ? "bottom" : "top"]: 0,
        width: reach,
        height: reach,
      };
  const fire = () => {
    if (press.current) press.current.done = true;
    clearTimeout(timer.current);
    if (typeof navigator !== "undefined") navigator.vibrate?.(8);
    ctx.setLayer(ctx.layer === layer ? null : layer);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Open the dial"
      aria-expanded={ctx.layer === layer}
      data-slot="dial-hotspot"
      data-gesture={gesture}
      className={cn(
        "group/hotspot pointer-events-auto absolute outline-none select-none focus-visible:bg-ring/20",
        !ctx.layer && "z-10",
        gesture === "tap" || gesture === "double-tap" ? "touch-manipulation" : "touch-none",
        className,
      )}
      style={{ ...place, ...style }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        press.current = { x: e.clientX, y: e.clientY, done: false };
        if (gesture === "hold") timer.current = setTimeout(fire, ctx.holdDelay);
      }}
      onPointerMove={(e) => {
        const p = press.current;
        if (!p || p.done) return;
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (gesture === "swipe" && dx * inX + dy * inY > 36) fire();
        else if (gesture === "hold" && Math.hypot(dx, dy) > 10) clearTimeout(timer.current);
      }}
      onPointerUp={() => {
        const p = press.current;
        press.current = null;
        clearTimeout(timer.current);
        if (!p || p.done) return;
        if (gesture === "tap") fire();
        else if (gesture === "double-tap") {
          const now = performance.now();
          if (now - lastTap.current < 320) {
            lastTap.current = 0;
            fire();
          } else lastTap.current = now;
        }
      }}
      onPointerCancel={() => {
        press.current = null;
        clearTimeout(timer.current);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        ctx.setLayer(ctx.layer === layer ? null : layer);
      }}
      {...props}
    >
      {children === undefined ? (
        <span
          aria-hidden
          className={cn(
            "absolute rounded-full bg-foreground/20 transition-[background-color,scale] duration-fast group-hover/hotspot:bg-foreground/40 group-active/hotspot:scale-125",
            edge
              ? side === "left" || side === "right"
                ? "top-1/2 h-10 w-1 -translate-y-1/2"
                : "left-1/2 h-1 w-10 -translate-x-1/2"
              : "size-2.5",
          )}
          style={
            edge
              ? { [side]: 6 }
              : {
                  [corner.endsWith("right") ? "right" : "left"]: 10,
                  [corner.startsWith("bottom") ? "bottom" : "top"]: 10,
                }
          }
        />
      ) : (
        children
      )}
    </div>
  );
}

export interface DialLayerProps {
  /** Opens on a tap of the button (default) or on a press and hold. */
  on?: Layer;
  className?: string;
  /** DialRing and DialSlider elements, innermost first. */
  children?: React.ReactNode;
}

function DialLayer({ on = "tap", className, children }: DialLayerProps) {
  const ctx = useDial();
  const m = useMotionPreset();
  const rings = React.Children.toArray(children).filter(React.isValidElement<{ thickness?: number }>);
  const geo = layout({
    variant: ctx.variant,
    anchor: ctx.anchor,
    shape: ctx.shape,
    size: ctx.size,
    w: ctx.box.w,
    h: ctx.box.h,
    at: ctx.at,
    span: ctx.span,
    rotate: ctx.rotate,
    thickness: ctx.thickness,
    gap: ctx.gap,
    squash: ctx.squash,
    rings: rings.map((r) => r.props.thickness),
    button: ctx.hasTrigger,
  });
  const full = ctx.variant === "fullscreen";
  const first = geo.bands[0] ?? { inner: 60, outer: 110 };
  const outer = geo.bands.at(-1)?.outer ?? 120;
  const box = React.useRef<HTMLDivElement>(null);
  const shown = ctx.layer === on;
  const { stage } = ctx;

  // A wheel or a swipe over the rings turns them, never the page behind; past the rings the
  // page still scrolls. Native listeners: React's wheel and touch handlers are passive.
  React.useEffect(() => {
    const el = stage.current;
    if (!shown || !el) return;
    const over = (x: number, y: number) => {
      const rect = el.getBoundingClientRect();
      const p = locate(geo, x - rect.left, y - rect.top);
      if (geo.shape === "line")
        return p.r >= first.inner - 12 && p.r <= outer + 12 && Math.abs(p.u) <= geo.span / 2 + 12;
      return p.r <= outer + GAP * 2;
    };
    let held = false;
    const onWheel = (e: WheelEvent) => {
      if (over(e.clientX, e.clientY)) e.preventDefault();
    };
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      held = !!t && over(t.clientX, t.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (held && e.cancelable) e.preventDefault();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, [shown, stage, geo, first.inner, outer]);

  // Opened from the keyboard: hand focus to the first ring.
  React.useEffect(() => {
    if (!shown) return;
    const from = document.activeElement;
    const slot = from?.getAttribute("data-slot");
    if ((slot !== "dial-trigger" && slot !== "dial-hotspot") || !from?.matches(":focus-visible")) return;
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[role="slider"]')?.focus());
  }, [shown]);

  const fade = ctx.appearance === "minimal" ? 90 : 55;
  const veil = ctx.backdrop === "veil" || full;
  let hub: Point;
  let scrim: string | undefined;
  if (geo.shape === "line") {
    hub = at(geo, 0, (first.inner + outer) / 2);
    const along = geo.span / 2 + 72;
    const across = (outer - first.inner) / 2 + 72;
    const [rx, ry] = geo.nx ? [across, along] : [along, across];
    scrim = `${rx}px ${ry}px at ${hub.x}px ${hub.y}px`;
  } else {
    hub = { x: geo.cx, y: geo.cy };
    const r = reachOf(geo, outer);
    scrim = `${r.x * 1.35}px ${r.y * 1.35}px at ${geo.cx}px ${geo.cy}px`;
  }
  const background =
    ctx.backdrop === "none" || full
      ? undefined
      : veil
        ? // A dialog's veil, lighter by the rings, so the page fades out from them.
          `radial-gradient(${scrim}, color-mix(in oklab, var(--background) 62%, transparent), color-mix(in oklab, var(--background) 92%, transparent))`
        : `radial-gradient(${scrim}, color-mix(in oklab, var(--background) ${geo.shape === "line" ? fade + 10 : fade}%, transparent) ${ctx.appearance === "minimal" ? 74 : 52}%, transparent)`;

  return (
    <AnimatePresence>
      {shown ? (
        <motion.div
          ref={box}
          key={on}
          data-slot="dial-layer"
          data-layer={on}
          className={cn("pointer-events-none absolute inset-0", className)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { delay: SWAP / 2000, duration: m.duration.fast } }}
          transition={m.transition.fast}
        >
          <div
            data-slot="dial-scrim"
            data-backdrop={full ? "veil" : ctx.backdrop}
            className={cn(
              "pointer-events-auto absolute inset-0",
              full && "bg-background/75 backdrop-blur-md",
              veil && !full && "backdrop-blur-[3px]",
            )}
            style={background ? { background } : undefined}
            onPointerDown={() => ctx.setLayer(null)}
          />
          <GeometryContext.Provider value={geo}>
            {rings.map((ring, i) => (
              <RingIndex.Provider key={ring.key ?? i} value={{ index: i, count: rings.length }}>
                {ring}
              </RingIndex.Provider>
            ))}
            {full && geo.shape !== "line" ? <DialHub geo={geo} /> : null}
            {ctx.shown.content ? (
              <DialContent hub={hub} />
            ) : full && geo.shape !== "line" ? null : (
              <DialReadout geo={geo} outer={outer} hub={hub} />
            )}
          </GeometryContext.Provider>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** Fullscreen: the middle of the wheels names what you are turning. */
function DialHub({ geo }: { geo: Geometry }) {
  const { shown } = useDial();
  const m = useMotionPreset();
  const r = reachOf(geo, (geo.bands[0]?.inner ?? 60) - GAP * 2);
  return (
    <motion.div
      data-slot="dial-hub"
      className="pointer-events-none absolute flex -translate-1/2 flex-col items-center justify-center gap-0.5 rounded-[50%] border border-line bg-surface-floating text-center shadow-floating surface-floating"
      style={{ left: geo.cx, top: geo.cy, width: r.x * 2, height: r.y * 2 }}
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.6, opacity: 0 }}
      transition={m.spring.soft}
    >
      <span className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{shown.label}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={shown.value}
          className="max-w-[80%] truncate text-xl font-semibold text-foreground sm:text-2xl"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={m.transition.fast}
        >
          {shown.value}
        </motion.span>
      </AnimatePresence>
    </motion.div>
  );
}

/** Where a block fits: the corner or side of the stage farthest from the rings. */
const SPOTS = [
  { x: 0, y: 0, style: { left: INSET, top: INSET } },
  { x: 1, y: 0, style: { right: INSET, top: INSET } },
  { x: 0, y: 1, style: { left: INSET, bottom: INSET } },
  { x: 1, y: 1, style: { right: INSET, bottom: INSET } },
] as const;

function freeSpot(box: { w: number; h: number }, hub: Point) {
  const far = (s: (typeof SPOTS)[number]) => Math.hypot(s.x * box.w - hub.x, s.y * box.h - hub.y);
  return SPOTS.reduce((best, s) => (far(s) > far(best) ? s : best));
}

/** The picked name's block, in the free corner, swapped as the ring turns. */
function DialContent({ hub }: { hub: Point }) {
  const { shown, box } = useDial();
  const m = useMotionPreset();
  const width = Math.min(300, box.w - 2 * INSET);
  const spot = freeSpot(box, hub);
  return (
    <motion.div
      data-slot="dial-content"
      className="pointer-events-auto absolute overflow-hidden rounded-(--card-radius) border border-line bg-surface-floating p-4 text-sm text-foreground shadow-floating surface-floating"
      style={{ ...spot.style, width, maxHeight: box.h / 2 - INSET }}
      initial={{ opacity: 0, y: spot.y ? 12 : -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={m.spring.soft}
    >
      <p className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{shown.label}</p>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={shown.value}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={m.transition.fast}
        >
          <p className="mb-1.5 text-base font-semibold">{shown.value}</p>
          <div className="text-muted-foreground">{shown.content}</div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

/** A chip past the rings, on the lens's line, naming the pick; in the free corner when the
 *  rings fill the stage that way. */
function DialReadout({ geo, outer, hub }: { geo: Geometry; outer: number; hub: Point }) {
  const { shown, box } = useDial();
  const m = useMotionPreset();
  let p: Point;
  if (geo.shape === "line") {
    const q = at(geo, 0, outer);
    p = { x: q.x + geo.nx * 26, y: q.y + geo.ny * 26 };
  } else {
    const q = at(geo, geo.pointer, outer);
    const len = Math.hypot(q.x - geo.cx, q.y - geo.cy) || 1;
    p = { x: q.x + ((q.x - geo.cx) / len) * 44, y: q.y + ((q.y - geo.cy) / len) * 44 };
  }
  const inside = p.x >= 72 && p.x <= box.w - 72 && p.y >= 20 && p.y <= box.h - 20;
  const spot = freeSpot(box, hub);
  return (
    <AnimatePresence>
      {shown.value ? (
        <motion.div
          data-slot="dial-readout"
          className={cn(
            "pointer-events-none absolute flex items-baseline gap-1.5 rounded-full border border-line bg-surface-floating px-3 py-1.5 whitespace-nowrap shadow-floating surface-floating",
            inside && "-translate-1/2",
          )}
          style={inside ? { left: p.x, top: p.y } : spot.style}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={m.spring.snappy}
        >
          <span className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            {shown.label}
          </span>
          <span className="text-sm font-semibold text-foreground tabular-nums">{shown.value}</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** What every ring shares: its geometry and band, and `sweep`, which fans it out from the
 *  lens as its layer opens and folds it back, outermost first, as the layer closes. */
function useRing(thickness?: number) {
  const ctx = useDial();
  const geo = React.useContext(GeometryContext);
  const { index, count } = React.useContext(RingIndex);
  const m = useMotionPreset();
  const sweep = useMotionValue(0);
  const [present, safeToRemove] = usePresence();
  const band = geo?.bands[index] ?? { inner: 60, outer: 60 + (thickness ?? 50) };

  // biome-ignore lint/correctness/useExhaustiveDependencies: on presence only.
  React.useEffect(() => {
    if (present) {
      const run = animate(sweep, 1, { ...m.spring.soft, delay: m.delay(index) });
      return () => run.stop();
    }
    const run = animate(sweep, 0, {
      duration: m.reduced ? 0 : SWAP / 1000 - 0.06,
      ease: [0.4, 0, 1, 1],
      delay: m.reduced ? 0 : (count - 1 - index) * 0.03,
    });
    run.then(() => safeToRemove?.());
    return () => run.stop();
  }, [present]);

  return { ctx, geo, band, sweep, index, m };
}

/** The band under a ring's names, drawn the way the appearance asks, swept open with the ring. */
function RingBody({
  geo,
  band,
  sweep,
  look,
}: {
  geo: Geometry;
  band: Band;
  sweep: MotionValue<number>;
  look: DialAppearance;
}) {
  const win = (s: number) => {
    const half = (geo.span / 2) * clamp(s, 0.001, 1);
    return [geo.pointer - half, geo.pointer + half] as const;
  };
  const round = geo.full ? 0 : geo.shape === "line" ? 14 : 10;
  const body = useTransform(sweep, (s) => bandPath(geo, band, ...win(s), round));
  const rail = useTransform(sweep, (s) => bandPath(geo, { inner: band.inner + 2, outer: band.inner + 3 }, ...win(s)));
  // A backdrop filter ignores a path clip-path (it blurs the clip's bounding box), so a frosted
  // ring is masked to its band instead: the band drawn as an SVG image, or a strip on a line.
  const { box } = useDial();
  const mask = useTransform(sweep, (s) => {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${box.w}' height='${box.h}'><path fill-rule='evenodd' d='${bandPath(geo, band, ...win(s), round)}'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  });
  const grow = useTransform(sweep, (s) => clamp(s, 0, 1));

  if (look === "minimal") {
    return (
      <svg aria-hidden data-slot="dial-ring-track" className="absolute inset-0 size-full overflow-visible">
        <motion.path d={rail} className="fill-line-strong" />
      </svg>
    );
  }
  if (look === "glass" && geo.shape === "line") {
    const c = at(geo, 0, (band.inner + band.outer) / 2);
    const thick = band.outer - band.inner;
    const upright = geo.nx !== 0;
    return (
      <motion.div
        aria-hidden
        data-slot="dial-ring-track"
        className="absolute -translate-1/2 rounded-2xl border border-line bg-popover/45 backdrop-blur-xl backdrop-saturate-150"
        style={{
          left: c.x,
          top: c.y,
          width: upright ? thick : geo.span,
          height: upright ? geo.span : thick,
          ...(upright ? { scaleY: grow } : { scaleX: grow }),
        }}
      />
    );
  }
  if (look === "glass") {
    return (
      <motion.div
        aria-hidden
        data-slot="dial-ring-track"
        className="absolute inset-0 bg-popover/45 backdrop-blur-xl backdrop-saturate-150"
        style={{
          maskImage: mask,
          WebkitMaskImage: mask,
          maskSize: "100% 100%",
          WebkitMaskSize: "100% 100%",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
        }}
      />
    );
  }
  return (
    <svg aria-hidden data-slot="dial-ring-track" className="absolute inset-0 size-full overflow-visible">
      <motion.path
        d={body}
        fillRule="evenodd"
        className={look === "track" ? "fill-popover drop-shadow-sm" : "fill-foreground/5"}
      />
    </svg>
  );
}

/** The ring's hit area: drag along it, tap it, scroll on it. */
function RingHit({
  geo,
  band,
  sweep,
  focused,
  look,
  onStart,
  onMove,
  onEnd,
  onCancel,
  onWheel,
}: {
  geo: Geometry;
  band: Band;
  sweep: MotionValue<number>;
  focused: boolean;
  look: DialAppearance;
  onStart: (u: number) => void;
  onMove: (u: number) => void;
  onEnd: (u: number) => void;
  onCancel: () => void;
  /** Every wheel or trackpad move, in px (positive: onwards). */
  onWheel: (px: number) => void;
}) {
  const { stage } = useDial();
  const hit = React.useRef<SVGPathElement>(null);
  const live = React.useRef(onWheel);
  live.current = onWheel;
  const d = useTransform(sweep, (s) => {
    const half = (geo.span / 2) * clamp(s, 0.001, 1);
    return bandPath(geo, band, geo.pointer - half, geo.pointer + half, geo.full ? 0 : 10);
  });
  const uAt = (x: number, y: number) => {
    const r = stage.current?.getBoundingClientRect();
    return r ? locate(geo, x - r.left, y - r.top).u : 0;
  };

  React.useEffect(() => {
    const el = hit.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      live.current((e.deltaY + e.deltaX) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  return (
    <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
      <motion.path
        ref={hit}
        d={d}
        fillRule="evenodd"
        className={cn(
          "pointer-events-auto cursor-grab touch-none fill-transparent active:cursor-grabbing",
          look === "track" || look === "glass" ? "stroke-line" : "stroke-transparent",
          focused && "stroke-ring stroke-2",
        )}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          onStart(uAt(e.clientX, e.clientY));
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) onMove(uAt(e.clientX, e.clientY));
        }}
        onPointerUp={(e) => onEnd(uAt(e.clientX, e.clientY))}
        onPointerCancel={onCancel}
      />
    </svg>
  );
}

/** The items' window: what lies past the swept band is cut off. */
function useWindow(geo: Geometry, band: Band, sweep: MotionValue<number>) {
  return useTransform(sweep, (s) => {
    const half = (geo.span / 2) * clamp(s, 0.001, 1);
    return `path(evenodd, "${bandPath(geo, { inner: band.inner - 2, outer: band.outer + 8 }, geo.pointer - half, geo.pointer + half)}")`;
  });
}

export interface DialRingProps {
  items: readonly DialItem[];
  value?: string;
  defaultValue?: string;
  /** Fires at every notch while the ring turns. */
  onValueChange?: (value: string) => void;
  /** Fires once the ring settles (release, key, tap). */
  onValueCommit?: (value: string) => void;
  /** What the ring picks: shown with the pick, read by assistive tech. */
  label?: string;
  /** This ring's thickness, px. */
  thickness?: number;
  /** Room a name takes along this ring, px. */
  itemSize?: number;
  className?: string;
}

function DialRing({
  items,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  label,
  thickness,
  itemSize,
  className,
}: DialRingProps) {
  const { ctx, geo, band, sweep, index: ringIndex, m } = useRing(thickness);
  const mid = (band.inner + band.outer) / 2;
  const n = items.length;
  const span = geo?.span ?? 360;
  const hasIcons = items.some((it) => it.icon);
  const unit = geo ? pxPerU(geo, geo.pointer, mid) : 1;
  // Every name takes the same px on every ring, whatever the ring's radius or length: a short
  // list loops round instead of stretching.
  const step = Math.max(
    geo?.shape === "line" ? 24 : 4,
    ((itemSize ?? ctx.itemSize ?? (hasIcons ? 76 : 88)) * ITEM[ctx.size]) / unit,
  );

  const [inner, setInner] = React.useState(defaultValue ?? items[0]?.value);
  const current = value ?? inner;
  const index = Math.max(
    0,
    items.findIndex((it) => it.value === current),
  );
  const rotation = useMotionValue(-index * step);
  const bump = useMotionValue(1);
  const pop = useTransform(sweep, [0, 1], [0.6, 1]);
  const [center, setCenter] = React.useState(index);
  const [focused, setFocused] = React.useState(false);
  const drag = React.useRef<{ last: number; moved: number; trail: { r: number; t: number }[] } | null>(null);
  const live = React.useRef(index);
  live.current = index;
  const at0 = React.useRef(index);
  /** The ring moves by hand (a drag, a wheel, a fling, a settle): each notch it passes is picked. */
  const driving = React.useRef(false);
  const run = React.useRef<{ stop: () => void } | null>(null);
  const wheelEnd = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(wheelEnd.current), []);
  const { show } = ctx;
  const windowClip = useWindow(
    geo ?? ({ ...BASE, cx: 0, cy: 0, start: 0, span: 360, pointer: 0, full: true, bands: [] } as Geometry),
    band,
    sweep,
  );

  const pick = React.useCallback(
    (k: number) => {
      const it = items[wrap(k, n)];
      if (!it) return;
      at0.current = k;
      setCenter(k);
      show(label, it.label, it.content);
      if (it.value === items[live.current]?.value) return;
      setInner(it.value);
      onValueChange?.(it.value);
      animate(bump, [1.08, 1], { duration: 0.24 });
      if (typeof navigator !== "undefined") navigator.vibrate?.(4);
    },
    [items, n, label, onValueChange, show, bump],
  );

  const settle = React.useCallback(
    (k: number) => {
      clearTimeout(wheelEnd.current);
      run.current?.stop();
      driving.current = true;
      const done = () => {
        driving.current = false;
        pick(k);
        const it = items[wrap(k, n)];
        if (it) onValueCommit?.(it.value);
      };
      const a = animate(rotation, -k * step, m.spring.snappy);
      run.current = a;
      a.then(done);
    },
    [pick, rotation, step, m, items, n, onValueCommit],
  );

  // A fling coasts on, slows down and lands on a notch, like a weighted wheel.
  const fling = React.useCallback(
    (velocity: number) => {
      run.current?.stop();
      driving.current = true;
      const a = animate(rotation, rotation.get(), {
        type: "inertia",
        velocity,
        power: 0.45,
        timeConstant: 320,
        restDelta: 0.02,
        modifyTarget: (t) => Math.round(t / step) * step,
      });
      run.current = a;
      a.then(() => {
        const k = Math.round(-rotation.get() / step);
        driving.current = false;
        pick(k);
        const it = items[wrap(k, n)];
        if (it) onValueCommit?.(it.value);
      });
    },
    [rotation, step, pick, items, n, onValueCommit],
  );

  useMotionValueEvent(rotation, "change", (r) => {
    if (!driving.current) return;
    const k = Math.round(-r / step);
    if (k !== at0.current) pick(k);
  });

  // The innermost ring names its pick as the layer opens.
  // biome-ignore lint/correctness/useExhaustiveDependencies: on open only.
  React.useEffect(() => {
    if (ringIndex === 0) show(label, items[index]?.label, items[index]?.content);
  }, []);

  // The stage resized and the notches moved: put the pick back under the lens.
  // biome-ignore lint/correctness/useExhaustiveDependencies: on a new step only.
  React.useEffect(() => {
    if (!drag.current) rotation.set(-center * step);
  }, [step]);

  // A value set from outside turns the ring the short way round.
  React.useEffect(() => {
    if (drag.current || driving.current || n === 0 || wrap(center, n) === index) return;
    let best = center;
    for (let d = 1; d <= n; d++) {
      if (wrap(center + d, n) === index) {
        best = center + d;
        break;
      }
      if (wrap(center - d, n) === index) {
        best = center - d;
        break;
      }
    }
    at0.current = best;
    setCenter(best);
    run.current?.stop();
    run.current = animate(rotation, -best * step, m.spring.snappy);
  }, [index, center, n, step, rotation, m]);

  if (!geo || n === 0) return null;
  const curved = geo.shape !== "line";

  const onKeyDown = (e: React.KeyboardEvent) => {
    const k = Math.round(-rotation.get() / step);
    const moves: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    if (e.key in moves) settle(k + (moves[e.key] ?? 0));
    else if (e.key === "Home") settle(k - index);
    else if (e.key === "End") settle(k + (n - 1 - index));
    else return;
    e.preventDefault();
  };

  const look = ctx.appearance;
  const reach = Math.floor((geo.full ? 179.9 : span / 2 + step) / step);
  const slots: number[] = [];
  for (let k = center - reach; k <= center + reach; k++) slots.push(k);
  // Upright names: the room across a tile is its length where the ring runs across the
  // screen, its thickness where the ring runs up and down.
  const tangent = curved ? Math.abs(Math.sin(rad(geo.pointer))) : Math.abs(geo.dx);
  const width = Math.max(44, tangent * (step * unit - 10) + (1 - tangent) * (band.outer - band.inner - 6));
  const text = TEXT[geo.variant === "fullscreen" ? "lg" : ctx.size];
  const gu = (px: number) => px / unit;

  return (
    <div
      data-slot="dial-ring"
      data-appearance={look}
      data-focused={focused ? "" : undefined}
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      <RingBody geo={geo} band={band} sweep={sweep} look={look} />
      {look === "segments" ? null : (
        <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
          <motion.path
            data-slot="dial-ring-lens"
            d={
              look === "minimal"
                ? bandPath(
                    geo,
                    { inner: band.inner + 1, outer: band.inner + 4 },
                    geo.pointer - step / 4,
                    geo.pointer + step / 4,
                    2,
                  )
                : bandPath(
                    geo,
                    { inner: band.inner + 4, outer: band.outer - 4 },
                    geo.pointer - step / 2 + gu(4),
                    geo.pointer + step / 2 - gu(4),
                    10,
                  )
            }
            style={{ scale: bump, opacity: sweep, transformBox: "fill-box", transformOrigin: "center" }}
            className={cn(
              look === "minimal" && "fill-primary",
              look === "track" && "fill-primary/12 stroke-primary/45 stroke-[1.5]",
              look === "glass" && "fill-background/80 stroke-line drop-shadow-md",
            )}
          />
        </svg>
      )}
      <motion.div aria-hidden className="absolute inset-0" style={{ clipPath: windowClip }}>
        {slots.map((k) => {
          const item = items[wrap(k, n)];
          return item ? (
            <Slot
              key={k}
              geo={geo}
              offset={k * step}
              band={band}
              mid={mid}
              step={step}
              width={width}
              rotation={rotation}
              pop={pop}
              bump={bump}
              item={item}
              active={k === center}
              label={label}
              look={look}
              text={text}
            />
          ) : null;
        })}
      </motion.div>
      <RingHit
        geo={geo}
        band={band}
        sweep={sweep}
        focused={focused}
        look={look}
        onStart={(u) => {
          run.current?.stop();
          clearTimeout(wheelEnd.current);
          driving.current = true;
          drag.current = { last: u, moved: 0, trail: [{ r: rotation.get(), t: performance.now() }] };
        }}
        onMove={(u) => {
          const d = drag.current;
          if (!d) return;
          const delta = curved ? norm180(u - d.last) : u - d.last;
          d.last = u;
          d.moved += Math.abs(delta) * unit;
          rotation.set(rotation.get() + delta);
          const now = performance.now();
          d.trail.push({ r: rotation.get(), t: now });
          while (d.trail.length > 2 && now - (d.trail[0]?.t ?? now) > 90) d.trail.shift();
        }}
        onEnd={(u) => {
          const d = drag.current;
          drag.current = null;
          if (!d) return;
          const base = -rotation.get() / step;
          if (d.moved <= 4) {
            // A tap: one notch to the name under the finger.
            settle(Math.round(base + along(geo, u) / step));
            return;
          }
          const first = d.trail[0];
          const last = d.trail.at(-1);
          const dt = first && last ? (last.t - first.t) / 1000 : 0;
          const velocity = first && last && dt > 0 && performance.now() - last.t < 80 ? (last.r - first.r) / dt : 0;
          if (!m.reduced && Math.abs(velocity * unit) > 260) fling(velocity);
          else settle(Math.round(base));
        }}
        onCancel={() => {
          drag.current = null;
          settle(Math.round(-rotation.get() / step));
        }}
        onWheel={(px) => {
          // The wheel turns the ring freely, as far as you scroll; it lands on a notch once you stop.
          run.current?.stop();
          driving.current = true;
          rotation.set(rotation.get() - px / unit);
          clearTimeout(wheelEnd.current);
          wheelEnd.current = setTimeout(() => settle(Math.round(-rotation.get() / step)), 140);
        }}
      />
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={n - 1}
        aria-valuenow={index}
        aria-valuetext={items[index]?.label}
        onKeyDown={onKeyDown}
        onFocus={() => {
          setFocused(true);
          show(label, items[index]?.label, items[index]?.content);
        }}
        onBlur={() => setFocused(false)}
        className="sr-only"
      />
    </div>
  );
}

/** One name on a ring: its tile or tooth, carried along the ring, the name kept upright. */
function Slot({
  geo,
  offset,
  band,
  mid,
  step,
  width,
  rotation,
  pop,
  bump,
  item,
  active,
  label,
  look,
  text,
}: {
  geo: Geometry;
  offset: number;
  band: Band;
  mid: number;
  step: number;
  width: number;
  rotation: MotionValue<number>;
  pop: MotionValue<number>;
  bump: MotionValue<number>;
  item: DialItem;
  active: boolean;
  label: string | undefined;
  look: DialAppearance;
  text: string;
}) {
  const u = (r: number) => geo.pointer + offset + r;
  const opacity = useTransform(rotation, (r) => {
    if (geo.full) return 1;
    const d = Math.abs(geo.shape === "line" ? offset + r : norm180(offset + r));
    return clamp((geo.span / 2 + step * 0.1 - d) / (step * 0.5), 0, 1);
  });
  const x = useTransform(rotation, (r) => at(geo, u(r), mid).x);
  const y = useTransform(rotation, (r) => at(geo, u(r), mid).y);
  const scale = useTransform([pop, bump], ([p, b]) => (p as number) * (active ? (b as number) : 1));
  const tile = useTransform(rotation, (r) => {
    const a = u(r);
    const g = 3 / pxPerU(geo, a, mid);
    return bandPath(geo, { inner: band.inner + 1, outer: band.outer - 1 }, a - step / 2 + g, a + step / 2 - g, 10);
  });
  const teeth = useTransform(rotation, (r) => {
    const e = u(r) + step / 2;
    const t = 3 / pxPerU(geo, e, band.outer);
    return bandPath(geo, { inner: band.outer - 1, outer: band.outer + 5 }, e - t, e + t);
  });
  const tick = useTransform(rotation, (r) => {
    const e = u(r) + step / 2;
    const t = 1 / pxPerU(geo, e, band.inner);
    return bandPath(geo, { inner: band.inner + 3, outer: band.inner + 7 }, e - t, e + t);
  });
  const onLens = active && look === "segments";
  return (
    <motion.div
      data-slot="dial-item"
      data-active={active ? "" : undefined}
      className="absolute inset-0"
      style={{ opacity }}
    >
      {look === "segments" ? (
        <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
          <motion.path
            d={tile}
            className={cn(
              "transition-[fill,stroke] duration-fast",
              active ? "fill-primary stroke-primary" : "fill-popover stroke-line",
            )}
          />
        </svg>
      ) : look === "track" || look === "glass" ? (
        <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
          <motion.path
            d={teeth}
            className={look === "glass" ? "fill-popover/60" : "fill-surface-floating stroke-line"}
          />
          <motion.path d={tick} className="fill-line-strong" />
        </svg>
      ) : null}
      <motion.div className="absolute top-0 left-0 size-0" style={{ x, y, scale }}>
        <div className="flex -translate-1/2 flex-col items-center gap-0.5 text-center leading-tight" style={{ width }}>
          {item.icon ? (
            <span
              className={cn(
                "grid place-items-center [&_svg]:size-4",
                onLens ? "text-primary-foreground" : active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {item.icon}
            </span>
          ) : null}
          {active && label && !item.icon && width >= 64 ? (
            <span
              className={cn(
                "text-[9px] font-medium tracking-[0.14em] whitespace-nowrap uppercase",
                onLens ? "text-primary-foreground/75" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
          ) : null}
          <span
            className={cn(
              "flex max-w-full items-center gap-1 whitespace-nowrap transition-colors duration-fast",
              text,
              onLens
                ? "font-semibold text-primary-foreground"
                : active
                  ? "font-semibold text-foreground"
                  : "font-medium text-foreground/70",
            )}
          >
            {item.color ? (
              <span
                className="size-2.5 shrink-0 rounded-full ring-1 ring-foreground/15"
                style={{ background: item.color }}
              />
            ) : null}
            <span className="truncate">{item.label}</span>
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

export interface DialSliderProps {
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  /** Fires at every step while the thumb moves. */
  onValueChange?: (value: number) => void;
  /** Fires once the thumb is let go (release, key, wheel). */
  onValueCommit?: (value: number) => void;
  /** What the ring sets: shown with the value, read by assistive tech. */
  label?: string;
  /** How the value reads. Default: the number. */
  format?: (value: number) => string;
  /** This ring's thickness, px. */
  thickness?: number;
  className?: string;
}

/** A ring you drag a number along: the band fills from its start to the thumb. */
function DialSlider({
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  label,
  format = String,
  thickness,
  className,
}: DialSliderProps) {
  const { ctx, geo, band, sweep, index: ringIndex, m } = useRing(thickness);
  const [inner, setInner] = React.useState(defaultValue ?? min);
  const v = clamp(value ?? inner, min, max);
  const t = max > min ? (v - min) / (max - min) : 0;
  const level = useMotionValue(t);
  const [focused, setFocused] = React.useState(false);
  const dragging = React.useRef(false);
  const live = React.useRef(v);
  live.current = v;
  const wheel = React.useRef<{ v: number; end?: ReturnType<typeof setTimeout> } | null>(null);
  React.useEffect(() => () => clearTimeout(wheel.current?.end), []);
  const { show } = ctx;
  const mid = (band.inner + band.outer) / 2;
  const fallback = { ...BASE, cx: 0, cy: 0, start: 0, span: 360, pointer: 0, full: true, bands: [] } as Geometry;
  const g = geo ?? fallback;
  const windowClip = useWindow(g, band, sweep);
  // The track runs inside the window, off its ends (and off the seam of a whole ring).
  const unit = pxPerU(g, g.pointer, mid);
  const length = Math.min(g.span, g.full ? 330 : g.span);
  const pad = 22 / unit;
  const u0 = g.pointer - length / 2 + pad;
  const u1 = g.pointer + length / 2 - pad;
  const uOf = (f: number) => u0 + f * (u1 - u0);
  const bar = { inner: mid - 3, outer: mid + 3 };
  const reveal = (s: number, u: number) => g.pointer + (u - g.pointer) * clamp(s, 0, 1);
  const rail = useTransform(sweep, (s) =>
    bandPath(g, bar, reveal(s, u0), Math.max(reveal(s, u0) + 0.01, reveal(s, u1)), 3),
  );
  const fill = useTransform([sweep, level], ([s, f]) => {
    const from = reveal(s as number, u0);
    return bandPath(g, bar, from, Math.max(from + 0.01, reveal(s as number, uOf(f as number))), 3);
  });
  const x = useTransform(
    [sweep, level],
    ([s, f]) => at(g, g.pointer + (uOf(f as number) - g.pointer) * (s as number), mid).x,
  );
  const y = useTransform(
    [sweep, level],
    ([s, f]) => at(g, g.pointer + (uOf(f as number) - g.pointer) * (s as number), mid).y,
  );

  const set = React.useCallback(
    (raw: number, commit: boolean) => {
      const next = clamp(Math.round((raw - min) / step) * step + min, min, max);
      const fixed = Number(next.toFixed(6));
      if (fixed !== live.current) {
        setInner(fixed);
        onValueChange?.(fixed);
      }
      show(label, format(fixed));
      if (commit) onValueCommit?.(fixed);
    },
    [min, max, step, label, format, onValueChange, onValueCommit, show],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: on open only.
  React.useEffect(() => {
    if (ringIndex === 0) show(label, format(v));
  }, []);

  React.useEffect(() => {
    if (!dragging.current) animate(level, t, m.spring.snappy);
  }, [t, level, m]);

  if (!geo) return null;
  const fromU = (u: number) => {
    const f = clamp((g.pointer + along(g, u) - u0) / (u1 - u0), 0, 1);
    level.set(f);
    return min + f * (max - min);
  };
  const look = ctx.appearance;
  const thick = band.outer - band.inner;

  return (
    <div
      data-slot="dial-slider"
      data-appearance={look}
      data-focused={focused ? "" : undefined}
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      <RingBody geo={g} band={band} sweep={sweep} look={look} />
      <motion.div aria-hidden className="absolute inset-0" style={{ clipPath: windowClip }}>
        <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
          <motion.path d={rail} className="fill-foreground/12" />
          <motion.path data-slot="dial-slider-fill" d={fill} className="fill-primary" />
        </svg>
        <span
          className="absolute -translate-1/2 text-[9px] font-medium tracking-[0.14em] whitespace-nowrap text-muted-foreground uppercase"
          style={{ left: at(g, u1, mid).x, top: at(g, u1, mid).y }}
        >
          {label}
        </span>
        <motion.div className="absolute top-0 left-0 size-0" style={{ x, y }}>
          <div
            data-slot="dial-slider-thumb"
            className="grid -translate-1/2 place-items-center rounded-full bg-primary px-2.5 text-xs font-semibold whitespace-nowrap text-primary-foreground tabular-nums shadow-md ring-2 ring-background"
            style={{ minWidth: Math.min(thick - 10, 44), height: Math.min(thick - 12, 30) }}
          >
            {format(v)}
          </div>
        </motion.div>
      </motion.div>
      <RingHit
        geo={g}
        band={band}
        sweep={sweep}
        focused={focused}
        look={look}
        onStart={(u) => {
          dragging.current = true;
          set(fromU(u), false);
        }}
        onMove={(u) => {
          if (dragging.current) set(fromU(u), false);
        }}
        onEnd={(u) => {
          if (!dragging.current) return;
          dragging.current = false;
          set(fromU(u), true);
        }}
        onCancel={() => {
          dragging.current = false;
          onValueCommit?.(live.current);
        }}
        onWheel={(px) => {
          // As far as you scroll, the length of the track for the whole range; committed once you stop.
          const w = wheel.current ?? { v: live.current };
          clearTimeout(w.end);
          w.v = clamp(w.v + (px / Math.max(40, (u1 - u0) * unit)) * (max - min), min, max);
          set(w.v, false);
          w.end = setTimeout(() => {
            wheel.current = null;
            onValueCommit?.(live.current);
          }, 160);
          wheel.current = w;
        }}
      />
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={v}
        aria-valuetext={format(v)}
        onKeyDown={(e) => {
          const big = Math.max(step, (max - min) / 10);
          const moves: Record<string, number> = {
            ArrowRight: step,
            ArrowUp: step,
            ArrowLeft: -step,
            ArrowDown: -step,
            PageUp: big,
            PageDown: -big,
          };
          if (e.key in moves) set(v + (moves[e.key] ?? 0), true);
          else if (e.key === "Home") set(min, true);
          else if (e.key === "End") set(max, true);
          else return;
          e.preventDefault();
        }}
        onFocus={() => {
          setFocused(true);
          show(label, format(v));
        }}
        onBlur={() => setFocused(false)}
        className="sr-only"
      />
    </div>
  );
}

export { Dial, DialHotspot, DialLayer, DialRing, DialSlider, DialTrigger };
