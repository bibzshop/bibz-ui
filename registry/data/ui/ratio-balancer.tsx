"use client";
/**
 * RatioBalancer — constrained multi-segment allocation track summing to 100%
 * (or a custom `total`). Supports pointer-draggable dividers, keyboard arrow
 * nudging (with Shift for fine steps), per-segment locking so redistribution
 * flows only among unlocked segments, inline numeric inputs, rolling figures (NumberRoll), and `mode="default" | "dot" | "dither"`
 * following the active effect. The track grows open on first view.
 *
 *   <RatioBalancer segments={segments} onChange={setSegments} />
 */

import * as React from "react";
import { GripVertical, Lock, LockOpen } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, useActiveEffect } from "@/registry/core/lib/utils";
import { effectFill, type FillMode, resolveFillMode } from "@/registry/data/lib/effect-fill";
import { NumberRoll } from "@/registry/motion/ui/number-roll";

export type RatioTone =
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5"
  | "cat-1"
  | "cat-2"
  | "cat-3"
  | "cat-4"
  | "cat-5"
  | "cat-6"
  | "cat-7"
  | "cat-8"
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "info";

const DEFAULT_TONES: readonly RatioTone[] = ["cat-1", "cat-2", "cat-3", "cat-4", "cat-5", "cat-6", "cat-7", "cat-8"];

function toneVar(tone: RatioTone): string {
  return `var(--${tone})`;
}

export interface RatioSegment {
  id: string;
  label: string;
  value: number;
  /** Theme token tone. Auto-assigned from categorical palette when omitted. */
  tone?: RatioTone;
  /** Pin this segment so dragging or editing other segments will not change it. */
  locked?: boolean;
  /** Minimum allowed value. Default 0. */
  min?: number;
  /** Maximum allowed value. Defaults to `total`. */
  max?: number;
}

export interface RatioBalancerProps extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  /** Controlled segments. */
  segments?: readonly RatioSegment[];
  /** Initial segments for uncontrolled usage. */
  defaultSegments?: readonly RatioSegment[];
  /** Called whenever segment values or lock states change. */
  onChange?: (next: RatioSegment[]) => void;
  /** Target sum of all segments. Default 100. */
  total?: number;
  /** Fine step increment (used for inputs and Shift + Arrow keys). Default 1. */
  step?: number;
  /** Coarse step increment (used for plain Arrow keys on dividers). Default `step * 5`. */
  coarseStep?: number;
  /** Decimal precision for values. Default 0. */
  precision?: number;
  /** Unit suffix displayed next to values (e.g. `"%"`, `"h"`, `"GB"`). Default `"%"`. */
  unit?: string;
  /** Track fill: solid, dot matrix or dither. Follows the active effect when omitted. */
  mode?: FillMode;
  /** Material effect modifier (drives `mode` when `mode` is omitted). Default `"inherit"`. */
  effect?: EffectProp;
  /** Show inline numeric inputs in the legend. Default true. */
  showInputs?: boolean;
  /** Allow toggling per-segment lock buttons. Default true. */
  allowLock?: boolean;
  /** Show a quick "Equalize" button in the footer to distribute unlocked segments evenly. Default true. */
  showEqualize?: boolean;
  /** Render a compact inline chip legend instead of the stacked input rows. Default false. */
  compact?: boolean;
  /** Track height in px. Default 40. */
  trackHeight?: number;
  /** Accessible name for the balancer region. */
  label?: string;
}

function roundTo(n: number, precision: number): number {
  const f = 10 ** precision;
  return Math.round(n * f) / f;
}

function snapToStep(n: number, step: number, precision: number): number {
  if (step <= 0) return roundTo(n, precision);
  return roundTo(Math.round(n / step) * step, precision);
}

function segMin(s: RatioSegment): number {
  return Math.max(0, s.min ?? 0);
}

function segMax(s: RatioSegment, total: number): number {
  return Math.min(total, s.max ?? total);
}

/** Find nearest unlocked segment index searching left from `start`. */
function findUnlockedLeft(segments: readonly RatioSegment[], start: number): number {
  for (let i = start; i >= 0; i--) {
    if (!segments[i]?.locked) return i;
  }
  return -1;
}

/** Find nearest unlocked segment index searching right from `start`. */
function findUnlockedRight(segments: readonly RatioSegment[], start: number): number {
  for (let i = start; i < segments.length; i++) {
    if (!segments[i]?.locked) return i;
  }
  return -1;
}

/**
 * Transfers `delta` from the right unlocked partner into the left unlocked
 * partner around divider `dividerIndex` (between `dividerIndex` and `dividerIndex + 1`).
 */
function transferAcrossDivider(
  segments: readonly RatioSegment[],
  dividerIndex: number,
  rawDelta: number,
  total: number,
  step: number,
  precision: number,
): RatioSegment[] {
  const leftIdx = findUnlockedLeft(segments, dividerIndex);
  const rightIdx = findUnlockedRight(segments, dividerIndex + 1);
  if (leftIdx === -1 || rightIdx === -1) return [...segments];

  const left = segments[leftIdx]!;
  const right = segments[rightIdx]!;
  const maxIncrease = Math.min(segMax(left, total) - left.value, right.value - segMin(right));
  const maxDecrease = Math.min(left.value - segMin(left), segMax(right, total) - right.value);

  const clampedDelta = Math.max(-maxDecrease, Math.min(maxIncrease, rawDelta));
  const snapped = snapToStep(clampedDelta, step, precision);
  const finalDelta = Math.max(-maxDecrease, Math.min(maxIncrease, snapped));

  const nextLeft = roundTo(left.value + finalDelta, precision);
  const nextRight = roundTo(right.value - finalDelta, precision);

  return segments.map((seg, i) => {
    if (i === leftIdx) return { ...seg, value: nextLeft };
    if (i === rightIdx) return { ...seg, value: nextRight };
    return seg;
  });
}

/**
 * Sets segment `targetIdx` to `desiredValue` and redistributes the delta
 * proportionally across all other unlocked segments while preserving `total`.
 */
function setSegmentValue(
  segments: readonly RatioSegment[],
  targetIdx: number,
  desiredValue: number,
  total: number,
  precision: number,
): RatioSegment[] {
  const target = segments[targetIdx];
  if (!target || target.locked) return [...segments];

  const others = segments
    .map((s, i) => ({ seg: s, index: i }))
    .filter(({ seg, index }) => index !== targetIdx && !seg.locked);

  if (!others.length) return [...segments];

  const lockedSum = segments.reduce((acc, s, i) => (i !== targetIdx && s.locked ? acc + s.value : acc), 0);
  const othersMinSum = others.reduce((acc, o) => acc + segMin(o.seg), 0);
  const othersMaxSum = others.reduce((acc, o) => acc + segMax(o.seg, total), 0);

  const minAllowed = Math.max(segMin(target), total - lockedSum - othersMaxSum);
  const maxAllowed = Math.min(segMax(target, total), total - lockedSum - othersMinSum);
  const clampedTarget = roundTo(Math.max(minAllowed, Math.min(maxAllowed, desiredValue)), precision);
  const remainingPool = roundTo(total - lockedSum - clampedTarget, precision);

  const othersCurrentSum = others.reduce((acc, o) => acc + o.seg.value, 0);
  const nextValues = new Map<number, number>();
  nextValues.set(targetIdx, clampedTarget);

  // Allocate proportionally to existing weights, respecting individual min/max bounds.
  let unallocated = remainingPool;
  const mutable = others.map((o) => ({
    ...o,
    val: segMin(o.seg),
    min: segMin(o.seg),
    max: segMax(o.seg, total),
  }));
  unallocated -= othersMinSum;

  const weightSum = othersCurrentSum > 0 ? othersCurrentSum : mutable.length;
  for (let pass = 0; pass < 4 && Math.abs(unallocated) > 1e-6; pass++) {
    const active = mutable.filter((m) => (unallocated > 0 ? m.val < m.max - 1e-6 : m.val > m.min + 1e-6));
    if (!active.length) break;
    const activeWeight = active.reduce((acc, m) => acc + (othersCurrentSum > 0 ? m.seg.value : 1), 0) || active.length;
    let spent = 0;
    for (const m of active) {
      const share = ((othersCurrentSum > 0 ? m.seg.value : 1) / activeWeight) * unallocated;
      const next = Math.max(m.min, Math.min(m.max, m.val + share));
      spent += next - m.val;
      m.val = next;
    }
    unallocated -= spent;
    if (Math.abs(spent) < 1e-6 && weightSum > 0) break;
  }

  for (const m of mutable) {
    nextValues.set(m.index, roundTo(m.val, precision));
  }

  // Reconcile rounding remainder on the largest adjustable unlocked partner.
  const currentSum = segments.reduce((acc, s, i) => acc + (nextValues.get(i) ?? s.value), 0);
  const drift = roundTo(total - currentSum, precision);
  if (Math.abs(drift) > 0 && mutable.length) {
    const absorber = [...mutable]
      .sort((a, b) => b.val - a.val)
      .find((m) => {
        const candidate = roundTo((nextValues.get(m.index) ?? m.val) + drift, precision);
        return candidate >= m.min && candidate <= m.max;
      });
    if (absorber) {
      nextValues.set(absorber.index, roundTo((nextValues.get(absorber.index) ?? absorber.val) + drift, precision));
    }
  }

  return segments.map((seg, i) => (nextValues.has(i) ? { ...seg, value: nextValues.get(i)! } : seg));
}

/**
 * Distributes the remaining unlocked pool evenly across all unlocked segments
 * while respecting each segment's `min`/`max` bounds and preserving `total`.
 */
function equalizeSegments(segments: readonly RatioSegment[], total: number, precision: number): RatioSegment[] {
  const unlocked = segments
    .map((seg, index) => ({
      seg,
      index,
      val: segMin(seg),
      min: segMin(seg),
      max: segMax(seg, total),
    }))
    .filter((entry) => !entry.seg.locked);

  if (unlocked.length <= 1) return [...segments];

  const lockedSum = segments.reduce((acc, s) => (s.locked ? acc + s.value : acc), 0);
  const targetPool = Math.max(0, total - lockedSum);
  let remaining = targetPool - unlocked.reduce((acc, u) => acc + u.min, 0);

  for (let pass = 0; pass < 6 && Math.abs(remaining) > 1e-6; pass += 1) {
    const active = unlocked.filter((u) => (remaining > 0 ? u.val < u.max - 1e-6 : u.val > u.min + 1e-6));
    if (!active.length) break;
    const share = remaining / active.length;
    let spent = 0;
    for (const u of active) {
      const next = Math.max(u.min, Math.min(u.max, u.val + share));
      spent += next - u.val;
      u.val = next;
    }
    remaining -= spent;
    if (Math.abs(spent) < 1e-6) break;
  }

  const nextValues = new Map<number, number>();
  for (const u of unlocked) {
    nextValues.set(u.index, roundTo(u.val, precision));
  }

  const currentSum = segments.reduce((acc, s, i) => acc + (nextValues.get(i) ?? s.value), 0);
  const drift = roundTo(total - currentSum, precision);
  if (Math.abs(drift) > 0 && unlocked.length) {
    const absorber = unlocked.find((u) => {
      const candidate = roundTo((nextValues.get(u.index) ?? u.val) + drift, precision);
      return candidate >= u.min && candidate <= u.max;
    });
    if (absorber) {
      nextValues.set(absorber.index, roundTo((nextValues.get(absorber.index) ?? absorber.val) + drift, precision));
    }
  }

  return segments.map((seg, i) => (nextValues.has(i) ? { ...seg, value: nextValues.get(i)! } : seg));
}

function RatioBalancer({
  segments: controlledSegments,
  defaultSegments,
  onChange,
  total = 100,
  step = 1,
  coarseStep,
  precision = 0,
  unit = "%",
  mode: modeProp,
  effect = "inherit",
  showInputs = true,
  allowLock = true,
  showEqualize = true,
  compact = false,
  trackHeight = 40,
  label = "Ratio balancer",
  className,
  ...props
}: RatioBalancerProps) {
  const [internalSegments, setInternalSegments] = React.useState<RatioSegment[]>(() =>
    defaultSegments ? [...defaultSegments] : [],
  );
  const segments = controlledSegments ?? internalSegments;
  const resolvedCoarseStep = coarseStep ?? Math.max(step * 5, step);

  const mode = resolveFillMode(modeProp, useActiveEffect(effect));
  const { reduced } = useMotionPreset();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = React.useState(false);
  const [settled, setSettled] = React.useState(false);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (reduced || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      setSettled(true);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setRevealed(true);
        timer = setTimeout(() => setSettled(true), 1100);
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [reduced]);

  const trackRef = React.useRef<HTMLDivElement>(null);
  const [draggingDivider, setDraggingDivider] = React.useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const dragOriginRef = React.useRef<{
    dividerIndex: number;
    startX: number;
    trackWidth: number;
    snapshot: RatioSegment[];
  } | null>(null);

  const commit = React.useCallback(
    (next: RatioSegment[]) => {
      if (controlledSegments === undefined) {
        setInternalSegments(next);
      }
      onChange?.(next);
    },
    [controlledSegments, onChange],
  );

  const toggleLock = (index: number) => {
    const next = segments.map((seg, i) => (i === index ? { ...seg, locked: !seg.locked } : seg));
    commit(next);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, dividerIndex: number) => {
    const leftIdx = findUnlockedLeft(segments, dividerIndex);
    const rightIdx = findUnlockedRight(segments, dividerIndex + 1);
    if (leftIdx === -1 || rightIdx === -1) return;

    e.preventDefault();
    const width = trackRef.current?.getBoundingClientRect().width || 400;
    dragOriginRef.current = {
      dividerIndex,
      startX: e.clientX,
      trackWidth: Math.max(40, width),
      snapshot: segments.map((s) => ({ ...s })),
    };
    setDraggingDivider(dividerIndex);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore in synthetic environments without pointer capture.
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const dx = e.clientX - origin.startX;
    const valueDelta = (dx / origin.trackWidth) * total;
    const next = transferAcrossDivider(origin.snapshot, origin.dividerIndex, valueDelta, total, step, precision);
    commit(next);
  };

  const endDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragOriginRef.current) return;
    dragOriginRef.current = null;
    setDraggingDivider(null);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore in synthetic environments.
    }
  };

  const handleDividerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, dividerIndex: number) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const increment = e.shiftKey ? step : resolvedCoarseStep;
    const delta = e.key === "ArrowRight" ? increment : -increment;
    const next = transferAcrossDivider(segments, dividerIndex, delta, total, step, precision);
    commit(next);
  };

  const figure = (value: number, duration: number) => (
    <NumberRoll
      value={value}
      format={{ minimumFractionDigits: precision, maximumFractionDigits: precision }}
      suffix={unit}
      duration={duration}
    />
  );

  const sum = segments.reduce((acc, s) => acc + s.value, 0);
  const lockedCount = segments.filter((s) => s.locked).length;
  const canEqualize = segments.length - lockedCount > 1;
  const activeLeftIdx = draggingDivider !== null ? findUnlockedLeft(segments, draggingDivider) : -1;
  const activeRightIdx = draggingDivider !== null ? findUnlockedRight(segments, draggingDivider + 1) : -1;

  // Cumulative boundary percentages for placing divider handles without layout shift.
  const boundaries: number[] = [];
  let running = 0;
  for (let i = 0; i < segments.length - 1; i++) {
    running += segments[i]!.value;
    boundaries.push(total > 0 ? (running / total) * 100 : 0);
  }

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={label}
      data-slot="ratio-balancer"
      data-mode={mode}
      data-compact={compact ? "true" : undefined}
      className={cn(
        "@container flex w-full flex-col gap-4 rounded-(--card-radius) bg-surface-raised surface-raised p-4 text-card-foreground shadow-[0_0_0_1px_var(--color-line)] @md:p-5",
        className,
      )}
      {...props}
    >
      {/* Allocation track */}
      <div className="relative pt-1 select-none">
        <div
          ref={trackRef}
          data-slot="ratio-balancer-track"
          className="relative flex w-full overflow-hidden rounded-(--radius) bg-surface-sunken surface-sunken shadow-[0_0_0_1px_var(--color-line)]"
          style={{ height: trackHeight }}
        >
          {segments.map((seg, i) => {
            const color = toneVar(seg.tone ?? DEFAULT_TONES[i % DEFAULT_TONES.length]!);
            const pct = total > 0 ? Math.max(0, (seg.value / total) * 100) : 0;
            const isHighlighted = hoveredIndex === i || i === activeLeftIdx || i === activeRightIdx;
            const isDimmed =
              (draggingDivider !== null && i !== activeLeftIdx && i !== activeRightIdx) ||
              (hoveredIndex !== null && hoveredIndex !== i && draggingDivider === null);
            const segmentStyle: React.CSSProperties = {
              ...effectFill(color, mode),
              width: revealed ? `${pct}%` : "0%",
            };

            return (
              <div
                key={seg.id}
                data-slot="ratio-balancer-segment"
                data-locked={seg.locked ? "true" : undefined}
                data-active={isHighlighted ? "true" : undefined}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex((cur) => (cur === i ? null : cur))}
                style={segmentStyle}
                className={cn(
                  "relative flex h-full min-w-0 items-center justify-center overflow-hidden transition-[width,opacity,filter] motion-reduced:transition-none",
                  !settled
                    ? "duration-[1000ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                    : draggingDivider !== null
                      ? "duration-0"
                      : "duration-slow ease-[cubic-bezier(0.34,1.36,0.64,1)]",
                  i > 0 && "border-l-2 border-surface-raised",
                  seg.locked && "opacity-70",
                  isDimmed && !seg.locked && "opacity-75",
                  isHighlighted && "brightness-105",
                )}
              >
                {pct >= 11 && (
                  <span
                    className={cn(
                      "pointer-events-none flex items-center gap-1 truncate rounded-full bg-surface-raised/92 surface-raised px-2 py-0.5 text-2xs font-medium text-foreground shadow-xs tabular-nums",
                      mode === "default" && "backdrop-blur-[2px]",
                    )}
                  >
                    {seg.locked && <Lock className="size-2.5 shrink-0 text-muted-foreground" />}
                    {figure(seg.value, 220)}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Draggable divider handles overlaid at cumulative boundaries */}
        {boundaries.map((pct, dividerIndex) => {
          const leftSeg = segments[dividerIndex]!;
          const rightSeg = segments[dividerIndex + 1]!;
          const leftUnlocked = findUnlockedLeft(segments, dividerIndex);
          const rightUnlocked = findUnlockedRight(segments, dividerIndex + 1);
          const canDrag = leftUnlocked !== -1 && rightUnlocked !== -1;
          const isDragging = draggingDivider === dividerIndex;
          const activeL = leftUnlocked >= 0 ? segments[leftUnlocked] : leftSeg;
          const activeR = rightUnlocked >= 0 ? segments[rightUnlocked] : rightSeg;

          return (
            <button
              key={`divider-${leftSeg.id}-${rightSeg.id}`}
              type="button"
              role="separator"
              aria-orientation="vertical"
              aria-label={`Adjust balance between ${leftSeg.label} and ${rightSeg.label}`}
              aria-valuenow={Math.round(leftSeg.value)}
              aria-valuemin={segMin(leftSeg)}
              aria-valuemax={segMax(leftSeg, total)}
              aria-disabled={!canDrag || undefined}
              disabled={!canDrag}
              data-slot="ratio-balancer-handle"
              data-dragging={isDragging ? "true" : undefined}
              style={{ left: `${pct}%`, height: trackHeight + 10 }}
              className={cn(
                "group absolute top-[calc(50%+2px)] z-10 flex w-7 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring",
                canDrag ? "cursor-col-resize" : "cursor-not-allowed opacity-35",
              )}
              onPointerDown={(e) => handlePointerDown(e, dividerIndex)}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={(e) => handleDividerKeyDown(e, dividerIndex)}
            >
              {isDragging && activeL && activeR && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded-full border border-line bg-surface-floating surface-floating px-2 py-0.5 font-mono text-2xs font-medium whitespace-nowrap text-foreground shadow-md tabular-nums"
                >
                  {activeL.value.toFixed(precision)}
                  {unit} / {activeR.value.toFixed(precision)}
                  {unit}
                </span>
              )}
              <span
                className={cn(
                  "flex w-3 items-center justify-center rounded-full border border-line-strong bg-surface-raised surface-raised text-muted-foreground shadow-sm transition-[transform,background-color,border-color,color] duration-fast motion-reduced:transition-none",
                  canDrag && "group-hover:scale-x-110 group-hover:border-foreground/50 group-hover:text-foreground",
                  isDragging && "scale-110 border-primary bg-primary text-primary-foreground shadow-md",
                )}
                style={{ height: Math.max(24, trackHeight - 6) }}
              >
                <GripVertical className="size-2.5" />
              </span>
            </button>
          );
        })}
      </div>

      {/* Legend + inline numeric inputs + lock controls */}
      {compact ? (
        <div data-slot="ratio-balancer-legend" className="flex flex-wrap items-center gap-2">
          {segments.map((seg, i) => {
            const color = toneVar(seg.tone ?? DEFAULT_TONES[i % DEFAULT_TONES.length]!);
            const isHighlighted = hoveredIndex === i || i === activeLeftIdx || i === activeRightIdx;
            return (
              <div
                key={seg.id}
                data-slot="ratio-balancer-item"
                data-locked={seg.locked ? "true" : undefined}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex((cur) => (cur === i ? null : cur))}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
                  isHighlighted
                    ? "border-primary/40 bg-accent/60 text-foreground"
                    : "border-line-subtle bg-surface-base surface-base text-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full shadow-[0_0_0_1px_var(--color-line)]"
                  style={effectFill(color, mode)}
                />
                <span className="font-medium">{seg.label}</span>
                <span className="font-mono text-2xs text-muted-foreground tabular-nums">{figure(seg.value, 250)}</span>
                {allowLock && (
                  <button
                    type="button"
                    aria-pressed={Boolean(seg.locked)}
                    aria-label={seg.locked ? `Unlock ${seg.label}` : `Lock ${seg.label}`}
                    onClick={() => toggleLock(i)}
                    className={cn(
                      "relative ml-0.5 inline-flex size-4 items-center justify-center rounded-full text-muted-foreground outline-none after:absolute after:-inset-1 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                      seg.locked && "text-primary",
                    )}
                  >
                    {seg.locked ? <Lock className="size-2.5" /> : <LockOpen className="size-2.5" />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div data-slot="ratio-balancer-legend" className="grid gap-1.5">
          {segments.map((seg, i) => {
            const color = toneVar(seg.tone ?? DEFAULT_TONES[i % DEFAULT_TONES.length]!);
            const sharePct = total > 0 ? (seg.value / total) * 100 : 0;
            const canEditInput = !seg.locked && segments.length - lockedCount > 1;
            const isHighlighted = hoveredIndex === i || i === activeLeftIdx || i === activeRightIdx;

            return (
              <div
                key={seg.id}
                data-slot="ratio-balancer-item"
                data-locked={seg.locked ? "true" : undefined}
                data-active={isHighlighted ? "true" : undefined}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex((cur) => (cur === i ? null : cur))}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-(--radius) px-3 py-2 text-xs transition-colors",
                  isHighlighted
                    ? "bg-accent/55 shadow-[0_0_0_1px_var(--color-line-strong)]"
                    : "bg-surface-base surface-base shadow-[0_0_0_1px_var(--color-line-subtle)]",
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-xs shadow-[0_0_0_1px_var(--color-line)]"
                    style={effectFill(color, mode)}
                  />
                  <span className="truncate font-medium text-foreground">{seg.label}</span>
                  {seg.locked && (
                    <span className="rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.25 text-2xs font-medium text-primary">
                      Pinned
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {showInputs ? (
                    <label className="inline-flex items-center gap-1">
                      <span className="sr-only">{seg.label} value</span>
                      <input
                        type="number"
                        min={segMin(seg)}
                        max={segMax(seg, total)}
                        step={step}
                        disabled={!canEditInput}
                        value={Number(seg.value.toFixed(precision))}
                        onChange={(e) => {
                          const raw = Number.parseFloat(e.target.value);
                          if (!Number.isFinite(raw)) return;
                          commit(setSegmentValue(segments, i, raw, total, precision));
                        }}
                        className="h-7 w-16 rounded-(--field-radius) border border-input bg-field px-2 text-right font-mono text-xs text-foreground tabular-nums outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
                      />
                      <span className="w-5 text-left font-mono text-2xs text-muted-foreground">{unit}</span>
                    </label>
                  ) : (
                    <span className="w-16 text-right font-medium text-foreground tabular-nums">
                      {figure(seg.value, 400)}
                    </span>
                  )}

                  {unit !== "%" && (
                    <span className="w-11 text-right text-2xs text-muted-foreground tabular-nums">
                      <NumberRoll value={sharePct} format={{ maximumFractionDigits: 0 }} suffix="%" duration={400} />
                    </span>
                  )}

                  {allowLock && (
                    <button
                      type="button"
                      aria-pressed={Boolean(seg.locked)}
                      aria-label={seg.locked ? `Unlock ${seg.label}` : `Lock ${seg.label}`}
                      onClick={() => toggleLock(i)}
                      className={cn(
                        "inline-flex size-7 items-center justify-center rounded-(--button-radius) border text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                        seg.locked ? "border-primary/40 bg-primary/10 text-primary" : "border-transparent",
                      )}
                    >
                      {seg.locked ? <Lock className="size-3.5" /> : <LockOpen className="size-3.5" />}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer invariant readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3 text-2xs text-muted-foreground">
        <span>Drag dividers or press ← / → (Shift for fine step)</span>
        <div className="flex items-center gap-3">
          {showEqualize && canEqualize && (
            <button
              type="button"
              onClick={() => commit(equalizeSegments(segments, total, precision))}
              className="rounded-(--button-radius) border border-line bg-surface-base surface-base px-2 py-0.5 font-mono text-2xs text-foreground transition-colors hover:bg-accent"
            >
              Equalize
            </button>
          )}
          <span className="font-medium text-foreground tabular-nums">
            Total: {figure(sum, 300)} / {total.toFixed(precision)}
            {unit}
          </span>
        </div>
      </div>
    </div>
  );
}

export { RatioBalancer };
