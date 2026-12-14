/**
 * Dial — a radial menu of cogwheels. A round button; tap it and rings open
 * around it, one ring per setting; press and hold it and another set opens.
 * Every ring turns (drag along it, scroll on it, arrow keys, or tap an item)
 * and the item under the pointer is picked live, at every notch.
 *
 * Parts: Dial (root and stage), DialTrigger (the round button), DialLayer
 * (`on="tap"` or `on="hold"`: the rings that open on a tap or a hold),
 * DialRing (one ring: `items`, `value` / `defaultValue`, `onValueChange`
 * live, `onValueCommit` once settled, `label`).
 * Dial props: `variant` — corner (a quarter of a wheel from a corner), edge
 * (half a wheel along a side), fullscreen (whole wheels over a dimmed page,
 * names in the middle), floating (a button you drag anywhere, full wheels
 * around it); `anchor` (corner or side); `strategy` (fixed to the window,
 * or absolute in a positioned parent); `holdDelay` (ms).
 */
"use client";

import { AnimatePresence, animate, type MotionValue, motion, useMotionValue, useTransform } from "motion/react";
import * as React from "react";
import { Cog } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

export interface DialItem {
  readonly value: string;
  readonly label: string;
  /** A swatch next to the name: any CSS colour or gradient. */
  readonly color?: string;
}

export type DialVariant = "corner" | "edge" | "fullscreen" | "floating";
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

const TRIGGER = 56;
const INSET = 16;
const GAP = 6;
/** Screen angles (degrees, clockwise from the right) where each corner's quarter starts. */
const CORNER_START: Record<Corner, number> = {
  "bottom-right": 180,
  "bottom-left": 270,
  "top-left": 0,
  "top-right": 90,
};
const SIDE_START: Record<Side, number> = { right: 90, bottom: 180, left: 270, top: 0 };

const rad = (deg: number) => (deg * Math.PI) / 180;
const wrap = (i: number, n: number) => ((i % n) + n) % n;
const norm180 = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;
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
  readonly bands: readonly { readonly inner: number; readonly outer: number }[];
}

function layout(variant: DialVariant, anchor: DialAnchor, n: number, w: number, h: number, at: Point): Geometry {
  const hub = TRIGGER / 2 + 14;
  let cx = at.x;
  let cy = at.y;
  let start = 90;
  let span = 360;
  let r0 = hub;
  let room = hub + n * 62;
  let thickest = 56;
  if (variant === "corner") {
    const corner = cornerOf(anchor);
    start = CORNER_START[corner];
    span = 90;
    const across = corner.endsWith("right") ? cx - INSET : w - cx - INSET;
    const down = corner.startsWith("bottom") ? cy - INSET : h - cy - INSET;
    r0 = hub + Math.max(0, 3 - n) * 24;
    room = Math.min(across, down, r0 + n * 64);
    thickest = 58;
  } else if (variant === "edge") {
    const side = sideOf(anchor);
    start = SIDE_START[side];
    span = 180;
    room =
      side === "left" || side === "right"
        ? Math.min(h / 2 - INSET, side === "right" ? cx - INSET : w - cx - INSET)
        : Math.min(w / 2 - INSET, side === "bottom" ? cy - INSET : h - cy - INSET);
    thickest = 110;
  } else if (variant === "fullscreen") {
    cx = w / 2;
    cy = h / 2;
    r0 = Math.min(w, h) * 0.17;
    room = Math.min(w, h) / 2 - INSET;
    thickest = 96;
  }
  const thick = clamp((room - r0) / Math.max(1, n) - GAP, 40, thickest);
  const bands = Array.from({ length: n }, (_, i) => {
    const inner = r0 + i * (thick + GAP);
    return { inner, outer: inner + thick };
  });
  return { variant, cx, cy, start, span, pointer: start + span / 2, bands };
}

/** An annulus sector between two screen angles (a full ring when the span is 360°). */
function sector(cx: number, cy: number, ri: number, ro: number, a0: number, a1: number): string {
  const p = (r: number, a: number) => `${cx + r * Math.cos(rad(a))} ${cy + r * Math.sin(rad(a))}`;
  if (a1 - a0 >= 359.9) {
    return `M${cx + ro} ${cy}A${ro} ${ro} 0 1 1 ${cx - ro} ${cy}A${ro} ${ro} 0 1 1 ${cx + ro} ${cy}Z M${cx + ri} ${cy}A${ri} ${ri} 0 1 0 ${cx - ri} ${cy}A${ri} ${ri} 0 1 0 ${cx + ri} ${cy}Z`;
  }
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${p(ro, a0)}A${ro} ${ro} 0 ${large} 1 ${p(ro, a1)}L${p(ri, a1)}A${ri} ${ri} 0 ${large} 0 ${p(ri, a0)}Z`;
}

interface DialContextValue {
  readonly variant: DialVariant;
  readonly anchor: DialAnchor;
  readonly size: { readonly w: number; readonly h: number };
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
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [moved, setMoved] = React.useState<Point | null>(null);
  const [shown, setShown] = React.useState<{ label?: string; value?: string }>({});

  React.useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const setLayer = React.useCallback(
    (next: Layer | null) => {
      setInner(next);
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
      ? { x: clamp(moved.x, TRIGGER / 2, size.w - TRIGGER / 2), y: clamp(moved.y, TRIGGER / 2, size.h - TRIGGER / 2) }
      : triggerPoint(variant, anchor, size.w, size.h);
  const show = React.useCallback((label?: string, value?: string) => setShown({ label, value }), []);

  const ctx: DialContextValue = {
    variant,
    anchor,
    size,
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

  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  React.useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      data-slot="dial-trigger"
      aria-haspopup="true"
      aria-expanded={ctx.layer !== null}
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
        if (p && !p.held && !p.drag) ctx.setLayer(ctx.layer ? null : "tap");
      }}
      onPointerCancel={() => {
        press.current = null;
        stop();
      }}
      onClick={(e) => {
        // Keyboard only (pointer presses are handled above): Enter opens the tap layer, Shift+Enter the hold one.
        if (e.detail !== 0) return;
        ctx.setLayer(ctx.layer ? null : e.shiftKey && ctx.hasHold ? "hold" : "tap");
      }}
      className={cn(
        "pointer-events-auto absolute z-10 grid size-14 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center rounded-full bg-primary text-primary-foreground shadow-lg outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-6",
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
        className="grid place-items-center"
        animate={{ rotate: ctx.layer ? 90 : 0 }}
        transition={m.spring.snappy}
      >
        {children ?? <Cog />}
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
  const geo = layout(ctx.variant, ctx.anchor, rings.length, ctx.size.w, ctx.size.h, ctx.at);
  const full = ctx.variant === "fullscreen";
  const box = React.useRef<HTMLDivElement>(null);

  // Opened from the keyboard: hand focus to the first ring.
  React.useEffect(() => {
    if (ctx.layer !== on) return;
    if (document.activeElement?.getAttribute("data-slot") !== "dial-trigger") return;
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
          exit={{ opacity: 0 }}
          transition={m.transition.fast}
        >
          <div
            data-slot="dial-scrim"
            className={cn(
              "pointer-events-auto absolute inset-0",
              full ? "bg-background/80 backdrop-blur-md" : "bg-background/10",
            )}
            onPointerDown={() => ctx.setLayer(null)}
          />
          <GeometryContext.Provider value={geo}>
            {rings.map((ring, i) => (
              <RingIndex.Provider key={ring.key ?? i} value={i}>
                <motion.div
                  className="pointer-events-none absolute inset-0"
                  style={{ transformOrigin: `${geo.cx}px ${geo.cy}px` }}
                  initial={{ scale: 0.55, opacity: 0, rotate: -12 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ ...m.spring.soft, delay: m.delay(i) }}
                >
                  {ring}
                </motion.div>
              </RingIndex.Provider>
            ))}
            {full ? <DialHub geo={geo} /> : null}
          </GeometryContext.Provider>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** Fullscreen only: the middle of the wheels names what you are turning. */
function DialHub({ geo }: { geo: Geometry }) {
  const { shown } = useDial();
  const r = (geo.bands[0]?.inner ?? 60) - GAP * 2;
  return (
    <div
      data-slot="dial-hub"
      className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-line bg-surface-raised text-center shadow-(--card-shadow) surface-raised"
      style={{ left: geo.cx, top: geo.cy, width: r * 2, height: r * 2 }}
    >
      <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{shown.label}</span>
      <span className="max-w-[85%] truncate text-xl font-semibold text-foreground">{shown.value}</span>
    </div>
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
  /** What the ring picks: shown above the pick, read by assistive tech. */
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
  // About 84px between two names; a short list spreads over the whole arc instead.
  const natural = Math.max(9, (84 / mid) * (180 / Math.PI));
  const step = n * natural <= span ? span / Math.max(1, n) : natural;

  const [inner, setInner] = React.useState(defaultValue ?? items[0]?.value);
  const current = value ?? inner;
  const index = Math.max(
    0,
    items.findIndex((it) => it.value === current),
  );
  const rotation = useMotionValue(-index * step);
  const counter = useTransform(rotation, (r) => -r);
  const [center, setCenter] = React.useState(index);
  const [focused, setFocused] = React.useState(false);
  const drag = React.useRef<{ last: number; moved: number } | null>(null);
  const path = React.useRef<SVGPathElement>(null);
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

  React.useEffect(() => {
    const el = path.current;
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

  if (!geo || n === 0) return null;

  const angleAt = (x: number, y: number) => {
    const r = ctx.stage.current?.getBoundingClientRect();
    if (!r) return 0;
    return (Math.atan2(y - (r.top + geo.cy), x - (r.left + geo.cx)) * 180) / Math.PI;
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

  const reach = Math.floor((span >= 360 ? 179 : span / 2 + step) / step);
  const slots: number[] = [];
  for (let k = center - reach; k <= center + reach; k++) slots.push(k);
  const width = Math.max(44, rad(step) * mid - 8);
  const big = geo.variant === "fullscreen" || geo.variant === "edge";

  return (
    <div data-slot="dial-ring" className={cn("pointer-events-none absolute inset-0", className)}>
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
        <path
          ref={path}
          d={sector(geo.cx, geo.cy, band.inner, band.outer, geo.start, geo.start + span)}
          fillRule="evenodd"
          className={cn(
            "pointer-events-auto cursor-grab touch-none fill-popover/90 stroke-line drop-shadow-md active:cursor-grabbing",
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
        <path
          data-slot="dial-ring-window"
          d={sector(
            geo.cx,
            geo.cy,
            band.inner + 2,
            band.outer - 2,
            geo.pointer - step / 2 + 1,
            geo.pointer + step / 2 - 1,
          )}
          className="pointer-events-none fill-primary/15 stroke-primary/50"
        />
      </svg>
      <motion.div className="absolute size-0" style={{ left: geo.cx, top: geo.cy, rotate: rotation }}>
        {slots.map((k) => {
          const item = items[wrap(k, n)];
          return item ? (
            <Slot
              key={k}
              angle={geo.pointer + k * step}
              offset={k * step}
              radius={mid}
              span={span}
              step={step}
              width={width}
              rotation={rotation}
              counter={counter}
              item={item}
              active={k === center}
              label={label}
              big={big}
            />
          ) : null;
        })}
      </motion.div>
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

/** One name on a ring: carried round by the ring, kept upright, faded at the arc's ends. */
function Slot({
  angle,
  offset,
  radius,
  span,
  step,
  width,
  rotation,
  counter,
  item,
  active,
  label,
  big,
}: {
  angle: number;
  offset: number;
  radius: number;
  span: number;
  step: number;
  width: number;
  rotation: MotionValue<number>;
  counter: MotionValue<number>;
  item: DialItem;
  active: boolean;
  label: string | undefined;
  big: boolean;
}) {
  const opacity = useTransform(rotation, (r) => {
    if (span >= 360) return 1;
    const d = Math.abs(norm180(offset + r));
    return clamp((span / 2 - step * 0.1 - d) / (step * 0.45), 0, 1);
  });
  return (
    <motion.div
      data-slot="dial-item"
      data-active={active ? "" : undefined}
      className="absolute top-0 left-0"
      style={{ x: radius * Math.cos(rad(angle)), y: radius * Math.sin(rad(angle)), opacity }}
    >
      <motion.div
        style={{ rotate: counter, maxWidth: width }}
        className="flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center leading-tight"
      >
        {active && label ? (
          <span className="text-[9px] font-medium tracking-wider whitespace-nowrap text-muted-foreground uppercase">
            {label}
          </span>
        ) : null}
        <span
          className={cn(
            "flex max-w-full items-center gap-1 whitespace-nowrap",
            big ? "text-sm" : "text-xs",
            active ? "font-semibold text-foreground" : "text-muted-foreground",
          )}
        >
          {item.color ? (
            <span className="size-2.5 shrink-0 rounded-full border border-line" style={{ background: item.color }} />
          ) : null}
          <span className="truncate">{item.label}</span>
        </span>
      </motion.div>
    </motion.div>
  );
}

export { Dial, DialLayer, DialRing, DialTrigger };
