"use client";

/**
 * StatusCapsule — an animated status pill for async operations (`idle`,
 * `running`, `success`, `warning`, `error`). While `running`, a turning arc
 * spins; on transitioning into a result state (`success`, `warning`, `error`),
 * a subtle light ribbon sweeps across the capsule while the icon morphs and the
 * label cross-fades with smooth width animation.
 *
 * Props: `status`, `label`, `detail`, `size` (`sm` | `default`), `scan` (default true).
 */
import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, type HTMLMotionProps, motion } from "motion/react";
import * as React from "react";

import { CheckIcon, CircleAlertIcon, TriangleAlertIcon } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export const STATUS_CAPSULE_STATUSES = ["idle", "running", "success", "warning", "error"] as const;
export type StatusCapsuleStatus = (typeof STATUS_CAPSULE_STATUSES)[number];

const statusCapsuleVariants = cva(
  "relative inline-flex items-center overflow-hidden rounded-pill border font-medium whitespace-nowrap select-none transition-colors duration-base ease-standard",
  {
    variants: {
      status: {
        idle: "border-line bg-surface-raised surface-raised text-muted-foreground",
        running: "border-info/30 bg-info/10 text-info",
        success: "border-success/30 bg-success/10 text-success",
        warning: "border-warning/35 bg-warning/15 text-warning-ink dark:text-warning",
        error: "border-destructive/30 bg-destructive/10 text-destructive",
      },
      size: {
        sm: "h-6 gap-1.5 px-2.5 text-xs",
        default: "h-7 gap-2 px-3 text-xs",
      },
    },
    defaultVariants: {
      status: "idle",
      size: "default",
    },
  },
);

const RESULT_STATUSES = new Set<StatusCapsuleStatus>(["success", "warning", "error"]);

export interface StatusCapsuleProps
  extends Omit<HTMLMotionProps<"div">, "children">,
    VariantProps<typeof statusCapsuleVariants> {
  status: StatusCapsuleStatus;
  label: React.ReactNode;
  detail?: React.ReactNode;
  size?: "sm" | "default";
  /** Sweep a subtle light ribbon across the capsule when arriving at success/warning/error. */
  scan?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function StatusGlyph({
  status,
  size,
  reduced,
}: {
  status: StatusCapsuleStatus;
  size: "sm" | "default";
  reduced: boolean;
}) {
  const dim = size === "sm" ? "size-3" : "size-3.5";

  if (status === "idle") {
    return (
      <span className={cn("relative inline-flex items-center justify-center", dim)}>
        <span className="size-1.5 rounded-full bg-current opacity-70" />
      </span>
    );
  }

  if (status === "running") {
    return (
      <motion.svg
        aria-hidden
        viewBox="0 0 16 16"
        className={cn("shrink-0", dim)}
        animate={reduced ? undefined : { rotate: 360 }}
        transition={reduced ? undefined : { duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
      >
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.75" className="opacity-25" />
        <path d="M 8 2 A 6 6 0 0 1 14 8" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </motion.svg>
    );
  }

  if (status === "success") return <CheckIcon aria-hidden className={cn("shrink-0", dim)} />;
  if (status === "warning") return <TriangleAlertIcon aria-hidden className={cn("shrink-0", dim)} />;
  return <CircleAlertIcon aria-hidden className={cn("shrink-0", dim)} />;
}

function StatusCapsule({
  status,
  label,
  detail,
  size = "default",
  scan = true,
  effect,
  className,
  role,
  ...props
}: StatusCapsuleProps) {
  const m = useMotionPreset();
  const prevStatus = React.useRef<StatusCapsuleStatus>(status);
  const [scanPulse, setScanPulse] = React.useState(0);

  React.useEffect(() => {
    if (prevStatus.current !== status) {
      prevStatus.current = status;
      if (scan && RESULT_STATUSES.has(status)) {
        setScanPulse((n) => n + 1);
      }
    }
  }, [status, scan]);

  const labelKey = typeof label === "string" || typeof label === "number" ? `${status}:${label}` : status;
  const urgent = status === "error";

  return (
    <motion.div
      layout={m.reduced ? false : "size"}
      transition={m.reduced ? { duration: 0 } : m.spring.soft}
      data-slot="status-capsule"
      data-status={status}
      data-size={size}
      role={role ?? (urgent ? "alert" : "status")}
      aria-live={urgent ? "assertive" : "polite"}
      {...effectProps(effect)}
      className={cn(statusCapsuleVariants({ status, size }), effectClass(effect), className)}
      {...props}
    >
      {/* Scanning light ribbon on arrival at a result state */}
      <AnimatePresence>
        {scan && !m.reduced && scanPulse > 0 && RESULT_STATUSES.has(status) ? (
          <motion.span
            key={scanPulse}
            aria-hidden
            data-slot="status-capsule-scan"
            initial={{ x: "-110%", opacity: 0.9 }}
            animate={{ x: "210%", opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: Math.max(0.45, m.duration.slower * 1.4), ease: m.ease.enter }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-current/25 to-transparent"
          />
        ) : null}
      </AnimatePresence>

      {/* Morphing status icon */}
      <span
        data-slot="status-capsule-icon"
        aria-hidden
        className="relative inline-flex shrink-0 items-center justify-center"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={status}
            initial={m.reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, rotate: -18 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={m.reduced ? { opacity: 0 } : { opacity: 0, scale: 0.65, rotate: 18 }}
            transition={m.reduced ? { duration: 0.08 } : m.spring.snappy}
            className="inline-flex items-center justify-center"
          >
            <StatusGlyph status={status} size={size} reduced={m.reduced} />
          </motion.span>
        </AnimatePresence>
      </span>

      {/* Cross-fading label & optional detail */}
      <span data-slot="status-capsule-body" className="relative inline-flex min-w-0 items-center gap-1.5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={labelKey}
            initial={m.reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={m.reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={m.transition.fast}
            className="inline-flex items-center gap-1.5 leading-none"
          >
            <span data-slot="status-capsule-label">{label}</span>
            {detail !== undefined && detail !== null ? (
              <span data-slot="status-capsule-detail" className="opacity-70 tabular-nums">
                {detail}
              </span>
            ) : null}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.div>
  );
}

export { StatusCapsule, statusCapsuleVariants };
