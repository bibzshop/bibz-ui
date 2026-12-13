"use client";
/**
 * RefineFrame — a progressive visual generation frame that transitions any
 * media (`<img>`, SVG artwork, video, or custom element) through `queued`,
 * `generating`, `refining`, `complete`, and `failed` stages with zero layout
 * shift.
 *
 * Props: `status`, `progress` (0–100), `label`, `hideAfter` (ms before the
 * completion chip fades out; default 2200, 0 keeps it visible), `sweep`
 * (clarifying scan ribbon during refining), `onRetry`, `aspectRatio`,
 * `children`, `className`.
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { AlertCircle, Check, RotateCcw, Sparkles } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

export type RefineFrameStatus = "queued" | "generating" | "refining" | "complete" | "failed";

export interface RefineFrameProps extends React.ComponentProps<"div"> {
  status: RefineFrameStatus;
  progress?: number;
  label?: string;
  hideAfter?: number;
  sweep?: boolean;
  onRetry?: () => void;
  aspectRatio?: string;
}

const DEFAULT_LABELS: Record<RefineFrameStatus, string> = {
  queued: "Queued",
  generating: "Generating",
  refining: "Refining details",
  complete: "Ready",
  failed: "Generation failed",
};

const QUEUED_GRID_STYLE: React.CSSProperties = {
  backgroundImage:
    "radial-gradient(circle, color-mix(in oklch, var(--line-strong) 55%, transparent) 1px, transparent 1px)",
  backgroundSize: "16px 16px",
};

const MOSAIC_VEIL_STYLE: React.CSSProperties = {
  backgroundImage:
    "radial-gradient(circle, color-mix(in oklch, var(--foreground) 14%, transparent) 1.5px, transparent 1.5px)",
  backgroundSize: "10px 10px",
};

function clampProgress(progress: number | undefined): number | undefined {
  if (progress === undefined || !Number.isFinite(progress)) return undefined;
  return Math.max(0, Math.min(100, Math.round(progress)));
}

export function RefineFrame({
  status,
  progress,
  label,
  hideAfter = 2200,
  sweep = true,
  onRetry,
  aspectRatio = "16 / 9",
  className,
  style,
  children,
  ...props
}: RefineFrameProps) {
  const m = useMotionPreset();
  const pct = clampProgress(progress);
  const displayLabel = label ?? DEFAULT_LABELS[status];
  const [chipVisible, setChipVisible] = React.useState(true);

  React.useEffect(() => {
    setChipVisible(true);
    if (status !== "complete" || hideAfter <= 0) return;
    const timer = setTimeout(() => setChipVisible(false), hideAfter);
    return () => clearTimeout(timer);
  }, [status, hideAfter]);

  const mediaAnimate = React.useMemo(() => {
    switch (status) {
      case "queued":
        return { opacity: 0, scale: 1, filter: "blur(16px)" };
      case "generating":
        return { opacity: 0.68, scale: m.reduced ? 1 : 1.05, filter: "blur(18px)" };
      case "refining":
        return { opacity: 0.96, scale: m.reduced ? 1 : 1.01, filter: "blur(2px)" };
      case "complete":
        return { opacity: 1, scale: 1, filter: "blur(0px)" };
      case "failed":
        return { opacity: 0.16, scale: 1, filter: "blur(8px) grayscale(1)" };
    }
  }, [status, m.reduced]);

  return (
    <div
      data-slot="refine-frame"
      data-status={status}
      aria-busy={status === "queued" || status === "generating" || status === "refining"}
      style={{ aspectRatio, ...style }}
      className={cn(
        "relative isolate w-full overflow-hidden rounded-(--card-radius) border border-line surface-sunken bg-surface-sunken",
        className,
      )}
      {...props}
    >
      {/* Persistent content slot so layout never shifts between stages. */}
      <motion.div
        data-slot="refine-frame-media"
        initial={false}
        animate={mediaAnimate}
        transition={{ duration: m.duration.slower, ease: m.ease.emphasized }}
        className="absolute inset-0 size-full [&>img]:size-full [&>img]:object-cover [&>svg]:size-full"
      >
        {children}
      </motion.div>

      <AnimatePresence>
        {status === "queued" ? (
          <motion.div
            key="queued"
            data-slot="refine-frame-queued"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={m.transition.base}
            style={QUEUED_GRID_STYLE}
            className="absolute inset-0 flex items-center justify-center surface-sunken bg-surface-sunken/85"
          >
            <div className="inline-flex items-center gap-2 rounded-pill border border-line surface-overlay bg-surface-overlay/90 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur-sm">
              <motion.span
                aria-hidden
                className="size-2 rounded-full bg-muted-foreground"
                animate={m.reduced ? { opacity: 0.7 } : { opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
                transition={{ duration: 1.6, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
              />
              <span>{displayLabel}</span>
            </div>
          </motion.div>
        ) : null}

        {status === "generating" ? (
          <motion.div
            key="generating"
            data-slot="refine-frame-generating"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={m.transition.base}
            className="pointer-events-none absolute inset-0 overflow-hidden surface-sunken bg-surface-sunken/35"
          >
            <div style={MOSAIC_VEIL_STYLE} className="absolute inset-0 opacity-80" />
            {!m.reduced ? (
              <motion.div
                aria-hidden
                initial={{ x: "-100%" }}
                animate={{ x: "100%" }}
                transition={{ duration: 1.8, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                className="absolute inset-y-0 -inset-x-1/3 bg-gradient-to-r from-transparent via-foreground/12 to-transparent"
              />
            ) : null}
          </motion.div>
        ) : null}

        {status === "refining" && sweep && !m.reduced ? (
          <motion.div
            key="refining-sweep"
            data-slot="refine-frame-sweep"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={m.transition.fast}
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {pct !== undefined ? (
              <motion.div
                aria-hidden
                initial={false}
                animate={{ left: `${pct}%` }}
                transition={{ duration: m.duration.slow, ease: m.ease.standard }}
                className="absolute inset-y-0 right-0 backdrop-blur-md bg-surface-sunken/20"
              >
                <div className="absolute inset-y-0 -left-10 w-10 bg-gradient-to-r from-transparent to-primary/20" />
                <div className="absolute inset-y-0 left-0 w-px bg-primary/80" />
              </motion.div>
            ) : (
              <motion.div
                aria-hidden
                initial={{ x: "-30%" }}
                animate={{ x: "130%" }}
                transition={{ duration: 2.1, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
                className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-primary/22 to-transparent"
              >
                <div className="absolute inset-y-0 left-1/2 w-px bg-primary/70" />
              </motion.div>
            )}
          </motion.div>
        ) : null}

        {status === "failed" ? (
          <motion.div
            key="failed"
            data-slot="refine-frame-failed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={m.transition.base}
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 surface-sunken bg-surface-sunken/85 p-4 text-center backdrop-blur-xs"
          >
            <div className="flex size-9 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive">
              <AlertCircle className="size-4" aria-hidden />
            </div>
            <p className="max-w-xs text-sm font-medium text-foreground">{displayLabel}</p>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-(--button-radius) border border-line bg-control-outline px-3 py-1.5 text-xs font-medium text-foreground shadow-(--button-shadow) press outline-none hover:bg-control-outline-hover focus-visible:ring-2 focus-visible:ring-ring"
              >
                <RotateCcw className="size-3.5" aria-hidden />
                Retry
              </button>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Active progress / status chip for generating, refining, and complete */}
      <AnimatePresence>
        {status === "generating" || status === "refining" ? (
          <motion.div
            key="active-chip"
            data-slot="refine-frame-status"
            initial={{ opacity: 0, y: m.reduced ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: m.reduced ? 0 : 4 }}
            transition={m.transition.base}
            className="pointer-events-none absolute right-3 bottom-3 left-3 flex items-center justify-between gap-3 rounded-(--radius-md) border border-line surface-overlay bg-surface-overlay/90 px-3 py-2 text-xs text-foreground shadow-xs backdrop-blur-md"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles aria-hidden className={cn("size-3.5 shrink-0 text-primary", !m.reduced && "animate-pulse")} />
              <span className="truncate font-medium">{displayLabel}</span>
            </div>
            {pct !== undefined ? (
              <div className="flex shrink-0 items-center gap-2">
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    initial={false}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: m.duration.base, ease: m.ease.standard }}
                    className="h-full rounded-full bg-primary"
                  />
                </div>
                <span className="w-8 text-right font-mono text-[11px] tabular-nums text-muted-foreground">{pct}%</span>
              </div>
            ) : null}
          </motion.div>
        ) : null}

        {status === "complete" && chipVisible ? (
          <motion.div
            key="complete-chip"
            data-slot="refine-frame-status"
            initial={{ opacity: 0, y: m.reduced ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: m.reduced ? 0 : -4 }}
            transition={m.transition.base}
            className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-pill border border-line surface-overlay bg-surface-overlay/90 px-2.5 py-1 text-xs font-medium text-foreground shadow-xs backdrop-blur-md"
          >
            <Check className="size-3.5 text-success" aria-hidden />
            <span>{displayLabel}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
