/**
 * Dial — a radial menu of cogwheels. A round button; tap it and rings fan out
 * around it, one ring per setting; press and hold it and another set opens.
 * Every ring turns (drag along it, scroll on it, arrow keys, or tap a name)
 * and the name under the lens is picked live, at every notch.
 *
 * Parts: Dial (root and stage), DialTrigger (the round button), DialLayer
 * (`on="tap"` or `on="hold"`: the rings that open on a tap or a hold),
 * DialRing (one ring: `items` with an optional `icon` and `color`, `value` /
 * `defaultValue`, `onValueChange` live, `onValueCommit` once settled, `label`).
 * Dial props:
 * - `variant`: corner (a quarter wheel hugging a corner), edge (half a wheel
 *   along a side), fullscreen (whole wheels over a dimmed page, the pick named
 *   in the middle), floating (a button you drag anywhere, wheels round it);
 * - `appearance`: segments (each name a tile, the pick filled), track (a
 *   toothed bezel under a fixed lens), glass (the same, frosted), minimal
 *   (names only, an accent under the pick);
 * - `size` (sm, md, lg), `anchor` (corner or side), `strategy` (fixed to the
 *   window, or absolute in a positioned parent), `holdDelay` (ms).
 */
"use client";

import { AnimatePresence, animate, type MotionValue, motion, useMotionValue, useTransform } from "motion/react";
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
}

export type DialVariant = "corner" | "edge" | "fullscreen" | "floating";
export type DialAppearance = "segments" | "track" | "glass" | "minimal";
export type DialSize = "sm" | "md" | "lg";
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
const BAND: Record<DialSize, number> = { sm: 46, md: 58, lg: 74 };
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

interface Geometry {
  readonly variant: DialVariant;
  readonly cx: number;
  readonly cy: number;
  /** Visible arc, degrees: from `start`, `span` wide; the pick sits at `pointer`. */
  readonly start: number;
  readonly span: number;
  readonly pointer: number;
  readonly bands: readonly Band[];
}

/** Where the wheels turn and how thick each ring is: corner and edge wheels turn about the
 *  stage's own corner or side, so their rings meet the edges; the others turn about a point. */
function layout(variant: DialVariant, anchor: DialAnchor, size: DialSize, n: number, w: number, h: number, at: Point) {
  const clear = TRIGGER / 2 + 12;
  let cx = at.x;
  let cy = at.y;
  let start = 90;
  let span = 360;
  let r0 = clear;
  let room = Number.POSITIVE_INFINITY;
  let band = BAND[size];
  if (variant === "corner") {
    const corner = cornerOf(anchor);
    cx = corner.endsWith("right") ? w : 0;
    cy = corner.startsWith("bottom") ? h : 0;
    start = CORNER_START[corner];
    span = 90;
    r0 = Math.hypot(at.x - cx, at.y - cy) + clear;
    room = Math.min(w, h) - 8;
  } else if (variant === "edge") {
    const side = sideOf(anchor);
    if (side === "left" || side === "right") cx = side === "right" ? w : 0;
    else cy = side === "bottom" ? h : 0;
    start = SIDE_START[side];
    span = 180;
    r0 = Math.hypot(at.x - cx, at.y - cy) + clear;
    room = side === "left" || side === "right" ? Math.min(h / 2, w) - 8 : Math.min(w / 2, h) - 8;
    band *= 1.25;
  } else if (variant === "fullscreen") {
    cx = w / 2;
    cy = h / 2;
    r0 = Math.max(clear + 16, Math.min(w, h) * 0.15);
    room = Math.min(w, h) / 2 - 12;
    band *= 1.3;
  }
  if (variant === "floating") {
    // Near an edge the wheel turns its back to it: half a wheel, or a quarter in a corner.
    const reach = r0 + n * (band + GAP) + 8;
    const nearX = at.x < reach ? -1 : at.x > w - reach ? 1 : 0;
    const nearY = at.y < reach ? -1 : at.y > h - reach ? 1 : 0;
    if (nearX || nearY) {
      const away = deg(Math.atan2(-nearY, -nearX));
      span = nearX && nearY ? 90 : 180;
      start = away - span / 2;
      room = nearX && nearY ? Math.min(w, h) - 8 : nearX ? Math.min(w - 8, h / 2) : Math.min(h - 8, w / 2);
    }
  }
  const thick = Math.max(36, Math.min(band, (room - r0) / Math.max(1, n) - GAP));
  const bands = Array.from({ length: n }, (_, i): Band => {
    const inner = r0 + i * (thick + GAP);
    return { inner, outer: inner + thick };
  });
  return { variant, cx, cy, start, span, pointer: start + span / 2, bands } satisfies Geometry;
}

/** An annulus sector between two screen angles (a full ring at 360°). */
function sector(cx: number, cy: number, ri: number, ro: number, a0: number, a1: number): string {
  const p = (r: number, a: number) =>
    `${(cx + r * Math.cos(rad(a))).toFixed(2)} ${(cy + r * Math.sin(rad(a))).toFixed(2)}`;
  if (a1 - a0 >= 359.9) {
    return `M${cx + ro} ${cy}A${ro} ${ro} 0 1 1 ${cx - ro} ${cy}A${ro} ${ro} 0 1 1 ${cx + ro} ${cy}Z M${cx + ri} ${cy}A${ri} ${ri} 0 1 0 ${cx - ri} ${cy}A${ri} ${ri} 0 1 0 ${cx + ri} ${cy}Z`;
  }
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${p(ro, a0)}A${ro} ${ro} 0 ${large} 1 ${p(ro, a1)}L${p(ri, a1)}A${ri} ${ri} 0 ${large} 0 ${p(ri, a0)}Z`;
}

/** An annulus sector with rounded corners (radius `r`, shrunk to fit a thin sector). */
function roundSector(cx: number, cy: number, b: Band, a0: number, a1: number, r: number): string {
  const ri = b.inner;
  const ro = b.outer;
  const rr = Math.min(r, (ro - ri) / 2, (rad(a1 - a0) * ri) / 2);
  if (rr <= 0.5) return sector(cx, cy, ri, ro, a0, a1);
  const p = (d: number, a: number) =>
    `${(cx + d * Math.cos(rad(a))).toFixed(2)} ${(cy + d * Math.sin(rad(a))).toFixed(2)}`;
  const dO = deg(rr / ro);
  const dI = deg(rr / ri);
  const large = a1 - a0 - 2 * dO > 180 ? 1 : 0;
  return [
    `M${p(ro, a0 + dO)}`,
    `A${ro} ${ro} 0 ${large} 1 ${p(ro, a1 - dO)}`,
    `Q${p(ro, a1)} ${p(ro - rr, a1)}`,
    `L${p(ri + rr, a1)}`,
    `Q${p(ri, a1)} ${p(ri, a1 - dI)}`,
    `A${ri} ${ri} 0 ${large} 0 ${p(ri, a0 + dI)}`,
    `Q${p(ri, a0)} ${p(ri + rr, a0)}`,
    `L${p(ro - rr, a0)}`,
    `Q${p(ro, a0)} ${p(ro, a0 + dO)}Z`,
  ].join("");
}

interface DialContextValue {
  readonly variant: DialVariant;
  readonly appearance: DialAppearance;
  readonly size: DialSize;
  readonly anchor: DialAnchor;
  readonly box: { readonly w: number; readonly h: number };
  readonly at: Point;
  readonly layer: Layer | null;
  readonly setLayer: (next: Layer | null) => void;
  readonly hasHold: boolean;
  readonly holdDelay: number;
  readonly stage: React.RefObject<HTMLDivElement | null>;
  readonly moveTo: (p: Point) => void;
  readonly shown: { readonly label?: string; readonly value?: string };
  readonly show: (label: string | undefined, value: string | undefined) => void;
}

const DialContext = React.createContext<DialContextValue | null>(null);
const GeometryContext = React.createContext<Geometry | null>(null);
const RingIndex = React.createContext(0);

function useDial() {
  const ctx = React.useContext(DialContext);
  if (!ctx) throw new Error("Dial parts must sit inside <Dial>.");
  return ctx;
}

export interface DialProps extends Omit<React.ComponentProps<"div">, "children"> {
  variant?: DialVariant;
  appearance?: DialAppearance;
  size?: DialSize;
  /** A corner for corner, fullscreen and floating (where the button sits); a side for edge. */
  anchor?: DialAnchor;
  /** `fixed`: over the window. `absolute`: over the nearest positioned parent. */
  strategy?: "fixed" | "absolute";
  /** How long a press must last to open the hold layer, ms. Default 450. */
  holdDelay?: number;
  /** Which layer is open (controlled). */
  open?: Layer | null;
  onOpenChange?: (open: Layer | null) => void;
  children?: React.ReactNode;
}

function Dial({
  variant = "corner",
  appearance = "segments",
  size = "md",
  anchor = "bottom-right",
  strategy = "fixed",
  holdDelay = 450,
  open,
  onOpenChange,
  className,
  children,
  ...props
}: DialProps) {
  const stage = React.useRef<HTMLDivElement>(null);
  const [inner, setInner] = React.useState<Layer | null>(null);
  const layer = open === undefined ? inner : open;
  const [box, setBox] = React.useState({ w: 0, h: 0 });
  const [moved, setMoved] = React.useState<Point | null>(null);
  const [shown, setShown] = React.useState<{ label?: string; value?: string }>({});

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

  const setLayer = React.useCallback(
    (next: Layer | null) => {
      setInner(next);
      if (!next) setShown({});
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  React.useEffect(() => {
    if (!layer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setLayer(null);
      stage.current?.querySelector<HTMLElement>('[data-slot="dial-trigger"]')?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [layer, setLayer]);

  const hasHold = React.Children.toArray(children).some(
    (c) => React.isValidElement<DialLayerProps>(c) && c.type === DialLayer && c.props.on === "hold",
  );
  const at =
    variant === "floating" && moved
      ? { x: clamp(moved.x, TRIGGER / 2, box.w - TRIGGER / 2), y: clamp(moved.y, TRIGGER / 2, box.h - TRIGGER / 2) }
      : triggerPoint(variant, anchor, box.w, box.h);
  const show = React.useCallback((label?: string, value?: string) => setShown({ label, value }), []);

  const ctx: DialContextValue = {
    variant,
    appearance,
    size,
    anchor,
    box,
    at,
    layer,
    setLayer,
    hasHold,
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

/** The round button: tap to open the tap layer, hold to open the hold layer, drag it when floating. */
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
        if (!ctx.hasHold || open) return;
        setHolding(true);
        timer.current = setTimeout(() => {
          if (!press.current) return;
          press.current.held = true;
          setHolding(false);
          ctx.setLayer("hold");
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
        ctx.setLayer(open ? null : e.shiftKey && ctx.hasHold ? "hold" : "tap");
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

export interface DialLayerProps {
  /** Opens on a tap of the button (default) or on a press and hold. */
  on?: Layer;
  className?: string;
  /** DialRing elements, innermost first. */
  children?: React.ReactNode;
}

function DialLayer({ on = "tap", className, children }: DialLayerProps) {
  const ctx = useDial();
  const m = useMotionPreset();
  const rings = React.Children.toArray(children).filter(React.isValidElement);
  const geo = layout(ctx.variant, ctx.anchor, ctx.size, rings.length, ctx.box.w, ctx.box.h, ctx.at);
  const full = ctx.variant === "fullscreen";
  const outer = geo.bands.at(-1)?.outer ?? 120;
  const box = React.useRef<HTMLDivElement>(null);

  // A wheel or a swipe over the rings turns them, never the page behind; past the rings the
  // page still scrolls. Native listeners: React's wheel and touch handlers are passive.
  const { stage } = ctx;
  const shown = ctx.layer === on;
  React.useEffect(() => {
    const el = stage.current;
    if (!shown || !el) return;
    const over = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      return Math.hypot(x - r.left - geo.cx, y - r.top - geo.cy) <= outer + GAP * 2;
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
  }, [shown, stage, geo.cx, geo.cy, outer]);

  // Opened from the keyboard: hand focus to the first ring.
  React.useEffect(() => {
    if (ctx.layer !== on) return;
    const from = document.activeElement;
    if (from?.getAttribute("data-slot") !== "dial-trigger" || !from.matches(":focus-visible")) return;
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[role="slider"]')?.focus());
  }, [ctx.layer, on]);

  return (
    <AnimatePresence>
      {ctx.layer === on ? (
        <motion.div
          ref={box}
          key={on}
          data-slot="dial-layer"
          data-layer={on}
          className={cn("pointer-events-none absolute inset-0", className)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          style={{ transformOrigin: `${geo.cx}px ${geo.cy}px` }}
          transition={m.transition.fast}
        >
          <div
            data-slot="dial-scrim"
            className={cn("pointer-events-auto absolute inset-0", full && "bg-background/75 backdrop-blur-md")}
            style={
              full
                ? undefined
                : {
                    background: `radial-gradient(circle at ${geo.cx}px ${geo.cy}px, color-mix(in oklab, var(--background) ${ctx.appearance === "minimal" ? 90 : 55}%, transparent) ${outer * (ctx.appearance === "minimal" ? 1 : 0.7)}px, transparent ${outer * 1.35}px)`,
                  }
            }
            onPointerDown={() => ctx.setLayer(null)}
          />
          <GeometryContext.Provider value={geo}>
            {rings.map((ring, i) => (
              <RingIndex.Provider key={ring.key ?? i} value={i}>
                {ring}
              </RingIndex.Provider>
            ))}
            {full ? <DialHub geo={geo} /> : <DialReadout geo={geo} outer={outer} />}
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
  const r = (geo.bands[0]?.inner ?? 60) - GAP * 2;
  return (
    <motion.div
      data-slot="dial-hub"
      className="pointer-events-none absolute flex -translate-1/2 flex-col items-center justify-center gap-0.5 rounded-full border border-line bg-surface-floating text-center shadow-floating surface-floating"
      style={{ left: geo.cx, top: geo.cy, width: r * 2, height: r * 2 }}
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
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

/** Corner, edge, floating: a chip past the rings, on the lens's line, naming the pick. */
function DialReadout({ geo, outer }: { geo: Geometry; outer: number }) {
  const { shown, box } = useDial();
  const m = useMotionPreset();
  const r = outer + 48;
  const x = clamp(geo.cx + r * Math.cos(rad(geo.pointer)), 72, box.w - 72);
  const y = clamp(geo.cy + r * Math.sin(rad(geo.pointer)), 20, box.h - 20);
  return (
    <AnimatePresence>
      {shown.value ? (
        <motion.div
          data-slot="dial-readout"
          className="pointer-events-none absolute flex -translate-1/2 items-baseline gap-1.5 rounded-full border border-line bg-surface-floating px-3 py-1.5 whitespace-nowrap shadow-floating surface-floating"
          style={{ left: x, top: y }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={m.spring.snappy}
        >
          <span className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            {shown.label}
          </span>
          <span className="text-sm font-semibold text-foreground">{shown.value}</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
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
  className?: string;
}

function DialRing({ items, value, defaultValue, onValueChange, onValueCommit, label, className }: DialRingProps) {
  const ctx = useDial();
  const geo = React.useContext(GeometryContext);
  const ringIndex = React.useContext(RingIndex);
  const m = useMotionPreset();
  const band = geo?.bands[ringIndex] ?? { inner: 60, outer: 110 };
  const mid = (band.inner + band.outer) / 2;
  const n = items.length;
  const span = geo?.span ?? 360;
  const hasIcons = items.some((it) => it.icon);
  // Room for a name between two notches; a short list shares the whole arc instead.
  const natural = Math.max(8, deg((hasIcons ? 76 : 88) / mid));
  const step = n * natural <= span ? span / Math.max(1, n) : natural;

  const [inner, setInner] = React.useState(defaultValue ?? items[0]?.value);
  const current = value ?? inner;
  const index = Math.max(
    0,
    items.findIndex((it) => it.value === current),
  );
  const rotation = useMotionValue(-index * step);
  const counter = useTransform(rotation, (r) => -r);
  const sweep = useMotionValue(0);
  const [center, setCenter] = React.useState(index);
  const [focused, setFocused] = React.useState(false);
  const drag = React.useRef<{ last: number; moved: number } | null>(null);
  const hit = React.useRef<SVGPathElement>(null);
  const live = React.useRef(index);
  live.current = index;
  const { show } = ctx;

  const pick = React.useCallback(
    (k: number) => {
      const it = items[wrap(k, n)];
      if (!it) return;
      setCenter(k);
      show(label, it.label);
      if (it.value === items[live.current]?.value) return;
      setInner(it.value);
      onValueChange?.(it.value);
      if (typeof navigator !== "undefined") navigator.vibrate?.(4);
    },
    [items, n, label, onValueChange, show],
  );

  const settle = React.useCallback(
    (k: number) => {
      pick(k);
      animate(rotation, -k * step, m.spring.snappy);
      const it = items[wrap(k, n)];
      if (it) onValueCommit?.(it.value);
    },
    [pick, rotation, step, m, items, n, onValueCommit],
  );

  // The innermost ring names its pick as the layer opens.
  // biome-ignore lint/correctness/useExhaustiveDependencies: on open only.
  React.useEffect(() => {
    if (ringIndex === 0) show(label, items[index]?.label);
  }, []);

  // The ring fans out from the lens when its layer opens.
  React.useEffect(() => {
    const run = animate(sweep, 1, { ...m.spring.soft, delay: m.delay(ringIndex) });
    return () => run.stop();
  }, [sweep, m, ringIndex]);

  // A value set from outside turns the ring the short way round.
  React.useEffect(() => {
    if (drag.current || n === 0 || wrap(center, n) === index) return;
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
    setCenter(best);
    animate(rotation, -best * step, m.spring.snappy);
  }, [index, center, n, step, rotation, m]);

  // The stage resized and the notches moved: put the pick back under the lens.
  // biome-ignore lint/correctness/useExhaustiveDependencies: on a new step only.
  React.useEffect(() => {
    if (!drag.current) rotation.set(-center * step);
  }, [step]);

  React.useEffect(() => {
    const el = hit.current;
    if (!el) return;
    let acc = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      acc += e.deltaY + e.deltaX;
      if (Math.abs(acc) < 28) return;
      const dir = Math.sign(acc);
      acc = 0;
      settle(Math.round(-rotation.get() / step) + dir);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [settle, rotation, step]);

  const g = geo ?? { cx: 0, cy: 0, pointer: 0, variant: ctx.variant };
  const arc = (s: number, ri: number, ro: number) =>
    sector(g.cx, g.cy, ri, ro, g.pointer - (span / 2) * s, g.pointer + (span / 2) * s);
  const body = useTransform(sweep, (s) => arc(Math.max(0.001, s), band.inner, band.outer));
  const windowClip = useTransform(
    sweep,
    (s) => `path(evenodd, "${arc(Math.max(0.001, s), band.inner - 2, band.outer + 8)}")`,
  );
  const rail = useTransform(sweep, (s) => arc(Math.max(0.001, s), band.inner + 2, band.inner + 3));
  const glassMask = useTransform(sweep, (s) => {
    const open = span * Math.max(0.001, Math.min(1, s));
    const from = (geo?.pointer ?? 0) + 90 - open / 2;
    return `radial-gradient(circle, transparent ${band.inner}px, #000 ${band.inner + 0.5}px), conic-gradient(from ${from}deg, #000 ${open}deg, transparent ${open}deg)`;
  });

  if (!geo || n === 0) return null;

  const angleAt = (x: number, y: number) => {
    const r = ctx.stage.current?.getBoundingClientRect();
    if (!r) return 0;
    return deg(Math.atan2(y - (r.top + geo.cy), x - (r.left + geo.cx)));
  };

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
  const reach = Math.floor((span >= 360 ? 179.9 : span / 2 + step) / step);
  const slots: number[] = [];
  for (let k = center - reach; k <= center + reach; k++) slots.push(k);
  // Upright names: the room across a tile is its chord where the ring runs across the
  // screen, its thickness where the ring runs up and down.
  const across = Math.abs(Math.sin(rad(geo.pointer)));
  const width = Math.max(44, across * (rad(step) * mid - 10) + (1 - across) * (band.outer - band.inner - 6));
  const text = TEXT[geo.variant === "fullscreen" ? "lg" : ctx.size];
  const lensed = look !== "segments";

  return (
    <div
      data-slot="dial-ring"
      data-appearance={look}
      data-focused={focused ? "" : undefined}
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      {look === "glass" ? (
        // A backdrop filter ignores a path clip-path (it blurs the clip's bounding box), so the
        // frosted ring is a round element masked to the band and the swept angle.
        <motion.div
          aria-hidden
          data-slot="dial-ring-track"
          className="absolute rounded-full bg-popover/45 backdrop-blur-xl backdrop-saturate-150"
          style={{
            left: geo.cx - band.outer,
            top: geo.cy - band.outer,
            width: band.outer * 2,
            height: band.outer * 2,
            maskImage: glassMask,
            WebkitMaskImage: glassMask,
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
        />
      ) : look === "minimal" ? (
        <svg aria-hidden data-slot="dial-ring-track" className="absolute inset-0 size-full overflow-visible">
          <motion.path d={rail} className="fill-line-strong" />
        </svg>
      ) : (
        <svg aria-hidden data-slot="dial-ring-track" className="absolute inset-0 size-full overflow-visible">
          <motion.path
            d={body}
            fillRule="evenodd"
            className={look === "track" ? "fill-popover drop-shadow-sm" : "fill-foreground/5"}
          />
        </svg>
      )}
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
        {lensed ? (
          <path
            data-slot="dial-ring-lens"
            d={
              look === "minimal"
                ? roundSector(
                    geo.cx,
                    geo.cy,
                    { inner: band.inner + 1, outer: band.inner + 4 },
                    geo.pointer - step / 4,
                    geo.pointer + step / 4,
                    2,
                  )
                : roundSector(
                    geo.cx,
                    geo.cy,
                    { inner: band.inner + 4, outer: band.outer - 4 },
                    geo.pointer - step / 2 + deg(4 / mid),
                    geo.pointer + step / 2 - deg(4 / mid),
                    10,
                  )
            }
            className={cn(
              look === "minimal" && "fill-primary",
              look === "track" && "fill-primary/12 stroke-primary/45 stroke-[1.5]",
              look === "glass" && "fill-background/80 stroke-line drop-shadow-md",
            )}
          />
        ) : null}
      </svg>
      <motion.div aria-hidden className="absolute inset-0" style={{ clipPath: windowClip }}>
        <motion.div className="absolute size-0" style={{ left: geo.cx, top: geo.cy, rotate: rotation }}>
          {slots.map((k) => {
            const item = items[wrap(k, n)];
            return item ? (
              <Slot
                key={k}
                offset={k * step}
                pointer={geo.pointer}
                band={band}
                mid={mid}
                span={span}
                step={step}
                width={width}
                rotation={rotation}
                counter={counter}
                item={item}
                active={k === center}
                label={label}
                look={look}
                text={text}
              />
            ) : null;
          })}
        </motion.div>
      </motion.div>
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
        <motion.path
          ref={hit}
          d={body}
          fillRule="evenodd"
          className={cn(
            "pointer-events-auto cursor-grab touch-none fill-transparent active:cursor-grabbing",
            look === "segments" || look === "minimal" ? "stroke-transparent" : "stroke-line",
            focused && "stroke-ring stroke-2",
          )}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { last: angleAt(e.clientX, e.clientY), moved: 0 };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const a = angleAt(e.clientX, e.clientY);
            const delta = norm180(a - d.last);
            d.last = a;
            d.moved += Math.abs(delta);
            rotation.set(rotation.get() + delta);
            const k = Math.round(-rotation.get() / step);
            if (k !== center) pick(k);
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            if (!d) return;
            const base = -rotation.get() / step;
            if (d.moved > 3) settle(Math.round(base));
            else settle(Math.round(base + norm180(angleAt(e.clientX, e.clientY) - geo.pointer) / step));
          }}
          onPointerCancel={() => {
            drag.current = null;
            settle(Math.round(-rotation.get() / step));
          }}
        />
      </svg>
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
          show(label, items[index]?.label);
        }}
        onBlur={() => setFocused(false)}
        className="sr-only"
      />
    </div>
  );
}

/** One name on a ring: its tile or tooth, carried round by the ring, the name kept upright. */
function Slot({
  offset,
  pointer,
  band,
  mid,
  span,
  step,
  width,
  rotation,
  counter,
  item,
  active,
  label,
  look,
  text,
}: {
  offset: number;
  pointer: number;
  band: Band;
  mid: number;
  span: number;
  step: number;
  width: number;
  rotation: MotionValue<number>;
  counter: MotionValue<number>;
  item: DialItem;
  active: boolean;
  label: string | undefined;
  look: DialAppearance;
  text: string;
}) {
  const a = pointer + offset;
  const opacity = useTransform(rotation, (r) => {
    if (span >= 360) return 1;
    const d = Math.abs(norm180(offset + r));
    return clamp((span / 2 + step * 0.1 - d) / (step * 0.5), 0, 1);
  });
  const tooth = deg(3 / band.outer);
  const onLens = active && look === "segments";
  return (
    <motion.div
      data-slot="dial-item"
      data-active={active ? "" : undefined}
      className="absolute top-0 left-0"
      style={{ opacity }}
    >
      {look === "segments" ? (
        <svg aria-hidden className="absolute top-0 left-0 overflow-visible" width="1" height="1">
          <path
            d={roundSector(
              0,
              0,
              { inner: band.inner + 1, outer: band.outer - 1 },
              a - step / 2 + deg(3 / mid),
              a + step / 2 - deg(3 / mid),
              10,
            )}
            className={cn(
              "transition-[fill,stroke] duration-fast",
              active ? "fill-primary stroke-primary" : "fill-popover stroke-line",
            )}
          />
        </svg>
      ) : look === "track" || look === "glass" ? (
        <svg aria-hidden className="absolute top-0 left-0 overflow-visible" width="1" height="1">
          <path
            d={sector(0, 0, band.outer - 1, band.outer + 5, a + step / 2 - tooth, a + step / 2 + tooth)}
            className={look === "glass" ? "fill-popover/60" : "fill-surface-floating stroke-line"}
          />
          <path
            d={sector(0, 0, band.inner + 3, band.inner + 7, a + step / 2 - tooth / 3, a + step / 2 + tooth / 3)}
            className="fill-line-strong"
          />
        </svg>
      ) : null}
      <motion.div
        className="absolute top-0 left-0 size-0"
        style={{ x: mid * Math.cos(rad(a)), y: mid * Math.sin(rad(a)), rotate: counter }}
      >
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

export { Dial, DialLayer, DialRing, DialTrigger };
