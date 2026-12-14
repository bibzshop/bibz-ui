/**
 * Dial — a cogwheel you spin to pick a value, live: every tooth is an item and
 * the one under the pointer at the top is selected as you turn it (drag around,
 * mouse wheel, arrow keys, or tap a tooth). The wheel never ends: a short list
 * repeats around it.
 * DialMenu puts several dials behind one round button: a row of categories,
 * one wheel each, opening in a popover.
 * Parts: Dial; DialMenu, DialMenuTrigger, DialMenuContent, DialMenuWheels.
 * Props on Dial: `items`, `value` / `defaultValue` / `onValueChange` (live),
 * `onValueCommit` (on release), `label`, `size`, `step` (degrees per tooth).
 */
"use client";

import { animate, motion, useMotionValue } from "motion/react";
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { Cog } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

export interface DialItem {
  readonly value: string;
  readonly label: string;
  /** A swatch on the tooth: any CSS colour or gradient. */
  readonly color?: string;
}

const wrap = (i: number, n: number) => ((i % n) + n) % n;
/** Teeth drawn each side of the pointer: enough to close the circle. */
const reach = (step: number) => Math.floor(179 / step);

export interface DialProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  items: readonly DialItem[];
  value?: string;
  defaultValue?: string;
  /** Fires at every notch while the wheel turns. */
  onValueChange?: (value: string) => void;
  /** Fires once the wheel settles (release, key, tap). */
  onValueCommit?: (value: string) => void;
  /** What the wheel picks, read by assistive tech and shown in the hub. */
  label?: string;
  /** Diameter in px. Default 232. */
  size?: number;
  /** Degrees between two teeth. Default 24. */
  step?: number;
}

function Dial({
  items,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  label,
  size = 232,
  step = 24,
  className,
  children,
  style,
  ...props
}: DialProps) {
  const n = items.length;
  const m = useMotionPreset();
  const [inner, setInner] = React.useState(defaultValue ?? items[0]?.value);
  const current = value ?? inner;
  const index = Math.max(
    0,
    items.findIndex((it) => it.value === current),
  );
  const rotation = useMotionValue(-index * step);
  const [center, setCenter] = React.useState(index);
  const wheel = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ last: number; moved: number } | null>(null);
  const live = React.useRef(index);
  live.current = index;

  const pick = React.useCallback(
    (k: number) => {
      const it = items[wrap(k, n)];
      if (!it) return;
      setCenter(k);
      if (it.value === items[live.current]?.value) return;
      setInner(it.value);
      onValueChange?.(it.value);
      if (typeof navigator !== "undefined") navigator.vibrate?.(4);
    },
    [items, n, onValueChange],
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

  // A value set from outside turns the wheel the short way round.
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

  const angleAt = (e: React.PointerEvent) => {
    const r = wheel.current?.getBoundingClientRect();
    if (!r) return 0;
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { last: angleAt(e), moved: 0 };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const a = angleAt(e);
    let delta = a - d.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    d.last = a;
    d.moved += Math.abs(delta);
    rotation.set(rotation.get() + delta);
    const k = Math.round(-rotation.get() / step);
    if (k !== center) pick(k);
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && d.moved > 2) settle(Math.round(-rotation.get() / step));
  };

  // The mouse wheel turns one tooth per notch; the page does not scroll under it.
  React.useEffect(() => {
    const el = wheel.current;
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

  const onKeyDown = (e: React.KeyboardEvent) => {
    const k = Math.round(-rotation.get() / step);
    const moves: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    if (e.key in moves) settle(k + (moves[e.key] ?? 0));
    else if (e.key === "Home") settle(k - index);
    else if (e.key === "End") settle(k + (n - 1 - index));
    else return;
    e.preventDefault();
  };

  const teeth = [];
  for (let k = center - reach(step); k <= center + reach(step); k++) teeth.push(k);
  const it = items[index];

  return (
    <div
      data-slot="dial"
      className={cn("relative shrink-0 touch-none select-none", className)}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      <div
        ref={wheel}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, n - 1)}
        aria-valuenow={index}
        aria-valuetext={it?.label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="absolute inset-0 cursor-grab rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:cursor-grabbing"
      >
        <motion.div
          data-slot="dial-wheel"
          style={{ rotate: rotation }}
          className="absolute inset-3 rounded-full border border-line bg-surface-raised shadow-(--card-shadow) surface-raised"
        >
          {teeth.map((k) => (
            <Tooth key={k} k={k} step={step} item={items[wrap(k, n)]} active={k === center} onPick={() => settle(k)} />
          ))}
        </motion.div>
      </div>
      <div
        data-slot="dial-hub"
        className="pointer-events-none absolute inset-[30%] flex flex-col items-center justify-center rounded-full border border-line bg-background text-center shadow-sm"
      >
        {children ?? (
          <>
            {label ? (
              <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">{label}</span>
            ) : null}
            <span className="max-w-[90%] truncate text-sm leading-tight font-semibold text-foreground">
              {it?.label}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
              {index + 1}/{n}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/** One tooth: a notch on the rim (the one at the top is the pick) and the item's swatch. */
function Tooth({
  k,
  step,
  item,
  active,
  onPick,
}: {
  k: number;
  step: number;
  item: DialItem | undefined;
  active: boolean;
  onPick: () => void;
}) {
  const angle = k * step;
  if (!item) return null;
  return (
    <div
      data-slot="dial-tooth"
      data-active={active ? "" : undefined}
      className="absolute inset-0"
      style={{ transform: `rotate(${angle}deg)` }}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label={item.label}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onPick}
        className={cn(
          "absolute -top-3 left-1/2 h-[18px] w-5 -translate-x-1/2 cursor-pointer rounded-t-md border border-b-0 border-line bg-surface-raised transition-colors duration-fast hover:bg-muted",
          "in-data-[active]:-top-4 in-data-[active]:h-[22px] in-data-[active]:border-primary in-data-[active]:bg-primary",
        )}
      />
      <span
        aria-hidden
        className={cn(
          "absolute top-3 left-1/2 -translate-x-1/2",
          item.color ? "size-3 rounded-full border border-line" : "h-2.5 w-0.5 rounded-full bg-line-strong",
        )}
        style={item.color ? { background: item.color } : undefined}
      />
    </div>
  );
}

export interface DialCategory {
  readonly id: string;
  readonly label: string;
  readonly icon?: React.ComponentType<{ className?: string }>;
  readonly items: readonly DialItem[];
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly onValueCommit?: (value: string) => void;
}

function DialMenu(props: React.ComponentProps<typeof Popover>) {
  return <Popover data-slot="dial-menu" {...props} />;
}

/** The round button: a cog that turns a notch when the menu opens. */
function DialMenuTrigger({ className, children, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <PopoverTrigger asChild>
      <Button
        data-slot="dial-menu-trigger"
        size="icon"
        aria-label="Open the dial"
        className={cn(
          "group/dial size-12 rounded-full shadow-md [&_svg]:size-5 [&_svg]:transition-transform [&_svg]:duration-slow [&_svg]:ease-spring data-[state=open]:[&_svg]:rotate-90",
          className,
        )}
        {...props}
      >
        {children ?? <Cog />}
      </Button>
    </PopoverTrigger>
  );
}

function DialMenuContent({ className, ...props }: React.ComponentProps<typeof PopoverContent>) {
  return (
    <PopoverContent
      data-slot="dial-menu-content"
      side="top"
      align="end"
      sideOffset={12}
      collisionPadding={8}
      className={cn("flex w-[min(19rem,calc(100vw-1rem))] flex-col items-center gap-4 p-4", className)}
      {...props}
    />
  );
}

/** A row of categories over one wheel: pick a category, spin its wheel. */
function DialMenuWheels({
  categories,
  defaultCategory,
  size,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  categories: readonly DialCategory[];
  defaultCategory?: string;
  size?: number;
}) {
  const [active, setActive] = React.useState(defaultCategory ?? categories[0]?.id);
  const cat = categories.find((c) => c.id === active) ?? categories[0];
  return (
    <div data-slot="dial-menu-wheels" className={cn("flex w-full flex-col items-center gap-4", className)} {...props}>
      <div role="tablist" aria-label="Categories" className="flex w-full flex-wrap justify-center gap-1">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={c.id === cat?.id}
            onClick={() => setActive(c.id)}
            className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-fast hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-selected:bg-primary aria-selected:text-primary-foreground [&_svg]:size-3.5"
          >
            {c.icon ? <c.icon /> : null}
            {c.label}
          </button>
        ))}
      </div>
      {cat ? (
        <Dial
          key={cat.id}
          label={cat.label}
          items={cat.items}
          value={cat.value}
          onValueChange={cat.onValueChange}
          onValueCommit={cat.onValueCommit}
          size={size}
          className="animate-enter"
        />
      ) : null}
    </div>
  );
}

export { Dial, DialMenu, DialMenuContent, DialMenuTrigger, DialMenuWheels };
