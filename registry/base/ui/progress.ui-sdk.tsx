"use client";

/**
 * Progress — a horizontal progress bar with sizes, semantic tones, indeterminate mode, optional readout, and effects.
 * Props: `value` (0–100), `size` (sm | md | lg), `tone` (default | success | warning | destructive | info),
 * `indeterminate`, `showValue`, `effect`, `indicatorClassName`.
 *
 * UI SDK twin of `progress.tsx` (docs/primitives.md): same props, classes and Radix attributes
 * (`data-state`, `data-value`, `data-max`); the indicator keeps Radix's `translateX` fill.
 */
import { ProgressIndicator, Progress as ProgressPrimitive } from "@ui-sdk/react/progress";
import type * as React from "react";

import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type ProgressSize = "sm" | "md" | "lg";
export type ProgressTone = "default" | "success" | "warning" | "destructive" | "info";

const PROGRESS_SIZE_CLASS: Record<ProgressSize, string> = {
  sm: "h-[calc(var(--progress-size)*0.625)]",
  md: "h-(--progress-size)",
  lg: "h-[calc(var(--progress-size)*1.5)]",
};

const PROGRESS_TRACK_TONE: Record<ProgressTone, string> = {
  default: "bg-primary/20",
  success: "bg-success/20",
  warning: "bg-warning/25",
  destructive: "bg-destructive/20",
  info: "bg-info/20",
};

const PROGRESS_FILL_TONE: Record<ProgressTone, string> = {
  default: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
  info: "bg-info",
};

/**
 * The fill lies under the whole track and is uncovered up to the value: its sheen, its blocks and
 * the render's marks keep their place on the lattice while it grows.
 */
const gaugeStyle = (pct: number) =>
  ({
    "--progress-at": `${pct}%`,
    clipPath: `inset(0 ${100 - pct}% 0 0 round var(--progress-radius))`,
  }) as React.CSSProperties;

export interface ProgressProps extends Omit<React.ComponentProps<"div">, "children"> {
  value?: number | null;
  max?: number;
  /** Radix's accessible value text: `(value, max) => string`. */
  getValueLabel?: (value: number, max: number) => string;
  indicatorClassName?: string;
  /** Bar thickness (`sm` | `md` | `lg`). Defaults to `md`. */
  size?: ProgressSize;
  /** Semantic color tone (`default` | `success` | `warning` | `destructive` | `info`). */
  tone?: ProgressTone;
  /** Displays a looping indeterminate bar when completion percentage is unknown. */
  indeterminate?: boolean;
  /** Displays a tabular percentage readout beside the bar. */
  showValue?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function Progress({
  className,
  indicatorClassName,
  value,
  max = 100,
  getValueLabel,
  size = "md",
  tone = "default",
  indeterminate = false,
  showValue = false,
  effect,
  ...props
}: ProgressProps) {
  const clamped = Math.min(max, Math.max(0, value ?? 0));
  const pct = max > 0 ? Math.round((clamped / max) * 100) : 0;
  const current = indeterminate ? null : (value ?? null);
  const radix = {
    "data-state": current === null ? "indeterminate" : current >= max ? "complete" : "loading",
    "data-value": current === null ? undefined : String(current),
    "data-max": String(max),
  };
  // The library sets the indicator's width inline; Radix's fill is a full-width bar translated.
  const indicatorStyle = indeterminate ? undefined : gaugeStyle(pct);

  const bar = (
    <ProgressPrimitive
      data-slot="progress"
      data-size={size}
      data-tone={tone}
      data-indeterminate={indeterminate ? "" : undefined}
      value={current}
      max={max}
      getValueLabel={
        getValueLabel ? (v, details) => (v === null ? details.formatted : getValueLabel(v, max)) : undefined
      }
      render={renderPart("div", {}, () => radix)}
      {...effectProps(effect)}
      className={cn(
        "relative w-full overflow-hidden rounded-(--progress-radius) border-(length:--progress-line-width) border-(--progress-line) shadow-(--progress-shadow) transition-colors duration-fast ease-standard",
        PROGRESS_SIZE_CLASS[size],
        PROGRESS_TRACK_TONE[tone],
        effectClass(effect),
        !showValue && className,
      )}
      {...props}
    >
      <ProgressIndicator
        data-slot="progress-indicator"
        className={cn(
          "h-full w-full flex-1 rounded-(--progress-radius) bg-[image:var(--progress-sheen)] [mask-image:var(--progress-mask)] transition-[clip-path,background-color] duration-slow ease-enter motion-reduced:transition-none",
          PROGRESS_FILL_TONE[tone],
          indeterminate && "w-1/2 animate-shimmer motion-reduced:w-full motion-reduced:animate-none",
          indicatorClassName,
        )}
        render={(indicatorProps) => <div {...indicatorProps} {...radix} style={indicatorStyle} />}
      />
    </ProgressPrimitive>
  );

  if (!showValue) return bar;

  return (
    <div data-slot="progress-wrapper" className={cn("flex w-full items-center gap-2.5", className)}>
      {bar}
      <span data-slot="progress-value" className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
        {indeterminate ? "…" : `${pct}%`}
      </span>
    </div>
  );
}

export { Progress };
