"use client";

/**
 * ImageCompare — silky before/after split comparison slider with horizontal or
 * vertical orientation, pointer drag, optional hover-follow, full keyboard
 * slider support, ducking frosted glass labels, and a built-in `ditherCompare`
 * mode that compares a crisp original against its live `<DitherImage>` Bayer
 * halftone rendition.
 *
 * Props: `before`, `after`, `beforeAlt`, `afterAlt`, `beforeLabel`,
 * `afterLabel`, `orientation`, `value`, `defaultValue`, `onValueChange`,
 * `hoverFollow`, `ditherCompare`, `ditherMode`, `ditherTone`, `ditherCellSize`,
 * `effect`, `aspectRatio`, `className`.
 */
import { motion } from "motion/react";
import * as React from "react";

import { MoveHorizontal, MoveVertical } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps, useActiveEffect } from "@/registry/core/lib/utils";
import { DitherImage, type DitherImageMode, type DitherImageTone } from "@/registry/fx/ui/dither-image";

export type ImageCompareOrientation = "horizontal" | "vertical";

export interface ImageCompareProps extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue"> {
  /** Primary ("before") image URL or inline SVG/data URI. */
  before: string;
  /** Comparison ("after") image URL. Optional when `ditherCompare` is `true`. */
  after?: string;
  /** Accessible alt text for the before image. Default `"Before image"`. */
  beforeAlt?: string;
  /** Accessible alt text for the after image. Default `"After image"`. */
  afterAlt?: string;
  /** Frosted glass badge label for the before side. Pass `null` to hide. */
  beforeLabel?: React.ReactNode;
  /** Frosted glass badge label for the after side. Pass `null` to hide. */
  afterLabel?: React.ReactNode;
  /** Split axis: `"horizontal"` (left/right) or `"vertical"` (top/bottom). Default `"horizontal"`. */
  orientation?: ImageCompareOrientation;
  /** Controlled split percentage (`0`–`100`). */
  value?: number;
  /** Initial split percentage (`0`–`100`). Default `50`. */
  defaultValue?: number;
  /** Callback fired whenever the split percentage changes. */
  onValueChange?: (value: number) => void;
  /** Follow pointer movement on hover without clicking. Default `false`. */
  hoverFollow?: boolean;
  /** Compare the crisp `before` image directly against its live Bayer `<DitherImage>`. Default `false`. */
  ditherCompare?: boolean;
  /** Cell geometry when `ditherCompare` is enabled. Default `"dot"`. */
  ditherMode?: DitherImageMode;
  /** Tone ramp when `ditherCompare` is enabled. Default `"duotone"`. */
  ditherTone?: DitherImageTone;
  /** Bayer cell size in px when `ditherCompare` is enabled. Default `4`. */
  ditherCellSize?: number;
  /** Material effect finish resolved via `useActiveEffect(effect)`. Default `"inherit"`. */
  effect?: EffectProp;
  /** CSS aspect-ratio for the comparison frame. Default `"16 / 10"`. */
  aspectRatio?: string;
}

function clampPct(n: number): number {
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n * 10) / 10));
}

export function ImageCompare({
  before,
  after,
  beforeAlt = "Before image",
  afterAlt = "After image",
  beforeLabel,
  afterLabel,
  orientation = "horizontal",
  value,
  defaultValue = 50,
  onValueChange,
  hoverFollow = false,
  ditherCompare = false,
  ditherMode = "dot",
  ditherTone = "duotone",
  ditherCellSize = 4,
  effect = "inherit",
  aspectRatio = "16 / 10",
  className,
  style,
  ...props
}: ImageCompareProps) {
  const m = useMotionPreset();
  const resolvedEffect = useActiveEffect(effect);
  const frameRef = React.useRef<HTMLDivElement | null>(null);
  const draggingPointerRef = React.useRef<number | null>(null);

  const [internalPos, setInternalPos] = React.useState(() => clampPct(defaultValue));
  const [dragging, setDragging] = React.useState(false);
  const [hovering, setHovering] = React.useState(false);

  const pos = value !== undefined ? clampPct(value) : internalPos;
  const isVertical = orientation === "vertical";

  const resolvedBeforeLabel = beforeLabel === undefined ? (ditherCompare ? "Original" : "Before") : beforeLabel;
  const resolvedAfterLabel = afterLabel === undefined ? (ditherCompare ? "Dithered" : "After") : afterLabel;

  const commitPos = React.useCallback(
    (next: number) => {
      const clamped = clampPct(next);
      if (value === undefined) setInternalPos(clamped);
      onValueChange?.(clamped);
    },
    [value, onValueChange],
  );

  const positionFromClient = React.useCallback(
    (clientX: number, clientY: number) => {
      const rect = frameRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const ratio = isVertical ? (clientY - rect.top) / rect.height : (clientX - rect.left) / rect.width;
      commitPos(ratio * 100);
    },
    [isVertical, commitPos],
  );

  const handlePointerDown: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    draggingPointerRef.current = event.pointerId;
    setDragging(true);
    positionFromClient(event.clientX, event.clientY);
  };

  const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (draggingPointerRef.current === event.pointerId) {
      positionFromClient(event.clientX, event.clientY);
      return;
    }
    if (hoverFollow) {
      positionFromClient(event.clientX, event.clientY);
    }
  };

  const handlePointerUp: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (draggingPointerRef.current === event.pointerId) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
      draggingPointerRef.current = null;
      setDragging(false);
    }
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (event) => {
    const step = event.shiftKey ? 10 : 2;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      commitPos(pos - step);
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      commitPos(pos + step);
    } else if (event.key === "Home") {
      event.preventDefault();
      commitPos(0);
    } else if (event.key === "End") {
      event.preventDefault();
      commitPos(100);
    }
  };

  const beforeClip = isVertical ? `inset(0 0 ${100 - pos}% 0)` : `inset(0 ${100 - pos}% 0 0)`;
  const duckBefore = pos < 18;
  const duckAfter = pos > 82;

  const isGlass = resolvedEffect === "glass";
  const isAfterglow = resolvedEffect === "afterglow";
  const afterSrc = after ?? before;

  return (
    <div
      ref={frameRef}
      data-slot="image-compare"
      data-orientation={orientation}
      data-dither-compare={ditherCompare ? "true" : "false"}
      data-dragging={dragging ? "true" : "false"}
      {...effectProps(effect)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => {
        setHovering(false);
        if (draggingPointerRef.current === null) setDragging(false);
      }}
      style={{ aspectRatio, ...style }}
      className={cn(
        "relative isolate w-full select-none overflow-hidden rounded-(--card-radius) border border-line bg-surface-sunken surface-sunken shadow-(--card-shadow)",
        // The other axis still scrolls the page under a finger.
        isVertical ? "touch-pan-x cursor-ns-resize" : "touch-pan-y cursor-ew-resize",
        effectClass(resolvedEffect),
        isGlass && "p-1.5",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "relative size-full overflow-hidden bg-surface-sunken surface-sunken",
          isGlass && "rounded-[calc(var(--card-radius)-4px)] border border-foreground/15",
        )}
      >
        {/* Bottom layer: After image (or live Bayer DitherImage when ditherCompare is active) */}
        <div data-slot="image-compare-after" className="absolute inset-0 size-full">
          {ditherCompare ? (
            <DitherImage
              src={before}
              alt={afterAlt}
              active
              mode={ditherMode}
              tone={ditherTone}
              cellSize={ditherCellSize}
              className="size-full rounded-none border-0"
            />
          ) : (
            <img src={afterSrc} alt={afterAlt} draggable={false} className="block size-full object-cover" />
          )}
        </div>

        {/* Top layer: Before image, clipped to the active split ratio */}
        <div
          data-slot="image-compare-before"
          style={{ clipPath: beforeClip }}
          className="absolute inset-0 z-10 size-full"
        >
          <img
            src={before}
            alt={beforeAlt}
            data-dither-raw={ditherCompare ? "true" : undefined}
            draggable={false}
            className="block size-full object-cover"
          />
        </div>

        {/* Frosted glass Before / After badges that smoothly duck as the divider approaches */}
        {resolvedBeforeLabel !== null ? (
          <motion.span
            data-slot="image-compare-before-label"
            animate={{
              opacity: duckBefore ? 0.12 : 1,
              y: duckBefore && !m.reduced ? -4 : 0,
            }}
            transition={m.transition.fast}
            className="fx-glass pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center rounded-pill border border-line px-2.5 py-1 text-2xs font-medium text-foreground"
          >
            {resolvedBeforeLabel}
          </motion.span>
        ) : null}

        {resolvedAfterLabel !== null ? (
          <motion.span
            data-slot="image-compare-after-label"
            animate={{
              opacity: duckAfter ? 0.12 : 1,
              y: duckAfter && !m.reduced ? (isVertical ? 4 : -4) : 0,
            }}
            transition={m.transition.fast}
            className={cn(
              "fx-glass pointer-events-none absolute z-20 inline-flex items-center rounded-pill border border-line px-2.5 py-1 text-2xs font-medium text-foreground",
              isVertical ? "bottom-3 left-3" : "top-3 right-3",
            )}
          >
            {resolvedAfterLabel}
          </motion.span>
        ) : null}

        {/* Crisp hairline divider + interactive keyboard slider handle */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Image comparison split position"
          aria-orientation={orientation}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          aria-valuetext={`${Math.round(pos)}%`}
          onKeyDown={handleKeyDown}
          data-slot="image-compare-divider"
          style={isVertical ? { top: `${pos}%` } : { left: `${pos}%` }}
          className={cn(
            "group/divider absolute z-30 outline-none",
            isVertical
              ? "inset-x-0 h-0.5 -translate-y-1/2 bg-background shadow-[0_0_0_1px_var(--line-strong)] dark:bg-foreground dark:shadow-[0_0_0_1px_var(--background)]"
              : "inset-y-0 w-0.5 -translate-x-1/2 bg-background shadow-[0_0_0_1px_var(--line-strong)] dark:bg-foreground dark:shadow-[0_0_0_1px_var(--background)]",
            isAfterglow && "bg-primary shadow-[0_0_16px_1px_color-mix(in_oklab,var(--primary)_72%,transparent)]",
          )}
        >
          {/* Tactile spring-scaled grip pill */}
          <motion.div
            data-slot="image-compare-handle"
            animate={{
              scale: m.reduced ? 1 : dragging ? 1.12 : hovering ? 1.04 : 1,
            }}
            transition={m.spring.snappy}
            className={cn(
              "absolute top-1/2 left-1/2 flex cursor-[inherit] bg-popover -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-pill border border-line-strong text-foreground shadow-floating group-focus-visible/divider:ring-[3px] group-focus-visible/divider:ring-ring/60",
              isVertical ? "h-7 w-11" : "h-11 w-7",
            )}
          >
            {isVertical ? (
              <MoveVertical className="size-3.5" aria-hidden="true" />
            ) : (
              <MoveHorizontal className="size-3.5" aria-hidden="true" />
            )}
          </motion.div>

          {/* Live percentage readout badge while dragging */}
          {dragging ? (
            <span
              aria-hidden="true"
              className={cn(
                "fx-glass pointer-events-none absolute rounded-pill border border-line px-2 py-0.5 text-2xs font-medium tabular-nums text-foreground",
                isVertical ? "right-3 -top-7" : "bottom-3 left-1/2 -translate-x-1/2",
              )}
            >
              {Math.round(pos)}%
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
