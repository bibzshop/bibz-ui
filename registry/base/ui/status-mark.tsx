"use client";

/**
 * StatusMark — a compact animated task/agent lifecycle glyph:
 * `pending` (dashed ring), `running` (spinning or determinate progress arc 0..1),
 * `done` (animated checkmark drawing + optional label strikethrough),
 * `failed` (animated cross), `cancelled` (diagonal slash).
 *
 * Props: `status`, `progress` (0..1 while running), `label`, `strikethrough`, `size` (px, default 18).
 */
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export const STATUS_MARK_STATUSES = ["pending", "running", "done", "failed", "cancelled"] as const;
export type StatusMarkStatus = (typeof STATUS_MARK_STATUSES)[number];

const STATUS_COLOR: Record<StatusMarkStatus, string> = {
  pending: "text-muted-foreground",
  running: "text-info",
  done: "text-success",
  failed: "text-destructive",
  cancelled: "text-muted-foreground",
};

const DEFAULT_ARIA: Record<StatusMarkStatus, string> = {
  pending: "Pending",
  running: "Running",
  done: "Done",
  failed: "Failed",
  cancelled: "Cancelled",
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export interface StatusMarkProps extends React.ComponentProps<"span"> {
  status: StatusMarkStatus;
  /** Determinate progress from 0 to 1 while `status="running"`. */
  progress?: number;
  label?: React.ReactNode;
  /** Strike through the label when `status` is `done` or `cancelled`. */
  strikethrough?: boolean;
  /** Glyph size in pixels. */
  size?: number;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function StatusMark({
  status,
  progress,
  label,
  strikethrough = false,
  size = 18,
  effect,
  className,
  ...props
}: StatusMarkProps) {
  const m = useMotionPreset();
  const clamped = progress === undefined ? undefined : clamp01(progress);
  const struck = strikethrough && (status === "done" || status === "cancelled");
  const drawTransition = m.reduced ? { duration: 0 } : { duration: m.duration.slow, ease: m.ease.enter };

  return (
    <span
      data-slot="status-mark"
      data-status={status}
      {...effectProps(effect)}
      className={cn("inline-flex items-center gap-2 align-middle text-sm", effectClass(effect), className)}
      {...props}
    >
      {label === undefined && (
        <span className="sr-only">
          {status === "running" && clamped !== undefined
            ? `${DEFAULT_ARIA[status]} ${Math.round(clamped * 100)}%`
            : DEFAULT_ARIA[status]}
        </span>
      )}
      <span
        data-slot="status-mark-glyph"
        aria-hidden="true"
        className={cn("relative inline-flex shrink-0 items-center justify-center", STATUS_COLOR[status])}
        style={{ width: size, height: size }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {status === "pending" ? (
            <motion.svg
              key="pending"
              viewBox="0 0 20 20"
              width={size}
              height={size}
              initial={{ opacity: 0, scale: m.reduced ? 1 : 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.reduced ? 1 : 0.85 }}
              transition={m.transition.fast}
            >
              <circle
                cx="10"
                cy="10"
                r="7.25"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeDasharray="2.75 2.75"
                strokeLinecap="round"
                className="opacity-75"
              />
            </motion.svg>
          ) : null}

          {status === "running" ? (
            <motion.svg
              key="running"
              viewBox="0 0 20 20"
              width={size}
              height={size}
              className="-rotate-90"
              initial={{ opacity: 0, scale: m.reduced ? 1 : 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.reduced ? 1 : 0.85 }}
              transition={m.transition.fast}
            >
              <circle
                cx="10"
                cy="10"
                r="7.25"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="opacity-25"
              />
              {clamped !== undefined ? (
                <motion.circle
                  cx="10"
                  cy="10"
                  r="7.25"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: Math.max(0.04, clamped) }}
                  transition={m.reduced ? { duration: 0 } : m.transition.base}
                />
              ) : (
                <motion.g
                  style={{ transformOrigin: "10px 10px" }}
                  animate={m.reduced ? undefined : { rotate: 360 }}
                  transition={
                    m.reduced ? undefined : { duration: 0.95, repeat: Number.POSITIVE_INFINITY, ease: "linear" }
                  }
                >
                  <circle
                    cx="10"
                    cy="10"
                    r="7.25"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray="0.28 0.72"
                  />
                </motion.g>
              )}
            </motion.svg>
          ) : null}

          {status === "done" ? (
            <motion.svg
              key="done"
              viewBox="0 0 20 20"
              width={size}
              height={size}
              initial={{ opacity: 0, scale: m.reduced ? 1 : 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.reduced ? 1 : 0.85 }}
              transition={m.reduced ? { duration: 0.08 } : m.spring.snappy}
            >
              <circle cx="10" cy="10" r="7.75" fill="currentColor" className="opacity-15" />
              <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.75" />
              <motion.path
                d="M 6.5 10.2 L 8.9 12.6 L 13.8 7.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.85"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: m.reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={drawTransition}
              />
            </motion.svg>
          ) : null}

          {status === "failed" ? (
            <motion.svg
              key="failed"
              viewBox="0 0 20 20"
              width={size}
              height={size}
              initial={{ opacity: 0, scale: m.reduced ? 1 : 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.reduced ? 1 : 0.85 }}
              transition={m.reduced ? { duration: 0.08 } : m.spring.snappy}
            >
              <circle cx="10" cy="10" r="7.75" fill="currentColor" className="opacity-15" />
              <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.75" />
              <motion.path
                d="M 7.2 7.2 L 12.8 12.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.85"
                strokeLinecap="round"
                initial={{ pathLength: m.reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={drawTransition}
              />
              <motion.path
                d="M 12.8 7.2 L 7.2 12.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.85"
                strokeLinecap="round"
                initial={{ pathLength: m.reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={m.reduced ? { duration: 0 } : { ...drawTransition, delay: m.duration.instant }}
              />
            </motion.svg>
          ) : null}

          {status === "cancelled" ? (
            <motion.svg
              key="cancelled"
              viewBox="0 0 20 20"
              width={size}
              height={size}
              initial={{ opacity: 0, scale: m.reduced ? 1 : 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: m.reduced ? 1 : 0.85 }}
              transition={m.transition.fast}
            >
              <circle
                cx="10"
                cy="10"
                r="7.25"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="opacity-60"
              />
              <motion.path
                d="M 6.5 13.5 L 13.5 6.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                initial={{ pathLength: m.reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={drawTransition}
              />
            </motion.svg>
          ) : null}
        </AnimatePresence>
      </span>

      {label !== undefined ? (
        <span
          data-slot="status-mark-label"
          className={cn(
            "relative inline-block transition-colors duration-base ease-standard",
            struck ? "text-muted-foreground" : "text-foreground",
          )}
        >
          {label}
          {strikethrough ? (
            <motion.span
              aria-hidden
              initial={false}
              animate={{ scaleX: struck ? 1 : 0, opacity: struck ? 0.7 : 0 }}
              transition={m.reduced ? { duration: 0 } : m.transition.base}
              style={{ transformOrigin: "left center" }}
              className="pointer-events-none absolute top-1/2 right-0 left-0 h-px bg-current"
            />
          ) : null}
        </span>
      ) : null}
    </span>
  );
}

export { StatusMark };
