"use client";
/**
 * Stamp — an animated physical rubber stamp / audit seal that slams onto a
 * surface with spring physics, settling into an angled ink mark.
 *
 * Exports `Stamp` (the seal) and `StampFrame` (a relative wrapper that places
 * a stamp over any card or document without blocking pointer events).
 *
 * Props: `tone`, `frame` ("double" | "solid" | "dashed"), `size` ("sm" | "md"
 * | "lg"), `label`, `date`, `code`, `tilt`, `stamped`, `className`.
 */
import { AnimatePresence, type HTMLMotionProps, motion } from "motion/react";
import type * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

export type StampTone = "approved" | "verified" | "paid" | "used" | "void" | "draft" | "confidential" | "custom";
export type StampFrameStyle = "double" | "solid" | "dashed";
export type StampSize = "sm" | "md" | "lg";
export type StampPlacement = "top-right" | "top-left" | "bottom-right" | "bottom-left" | "center";

export interface StampProps extends Omit<HTMLMotionProps<"div">, "children"> {
  tone?: StampTone;
  frame?: StampFrameStyle;
  size?: StampSize;
  label?: string;
  date?: string;
  code?: string;
  tilt?: number;
  stamped?: boolean;
  children?: React.ReactNode;
}

export interface StampFrameProps extends React.ComponentProps<"div"> {
  stamp?: React.ReactNode;
  placement?: StampPlacement;
}

const TONE_CLASS: Record<StampTone, string> = {
  approved: "text-success bg-success/5",
  verified: "text-primary bg-primary/5",
  paid: "text-success bg-success/5",
  used: "text-muted-foreground bg-muted/40",
  void: "text-destructive bg-destructive/5",
  draft: "text-warning-ink dark:text-warning bg-warning/10",
  confidential: "text-destructive bg-destructive/5",
  custom: "text-info bg-info/5",
};

const DEFAULT_LABEL: Record<StampTone, string> = {
  approved: "APPROVED",
  verified: "VERIFIED",
  paid: "PAID",
  used: "USED",
  void: "VOID",
  draft: "DRAFT",
  confidential: "CONFIDENTIAL",
  custom: "STAMPED",
};

const SIZE_CLASS: Record<StampSize, { outer: string; inner: string; label: string; meta: string }> = {
  sm: {
    outer: "p-0.5 rounded-(--radius-sm)",
    inner: "px-2.5 py-1 rounded-[calc(var(--radius-sm)-2px)]",
    label: "text-xs tracking-[0.18em]",
    meta: "text-[9px] tracking-[0.14em]",
  },
  md: {
    outer: "p-1 rounded-(--radius-md)",
    inner: "px-3.5 py-1.5 rounded-[calc(var(--radius-md)-2px)]",
    label: "text-sm tracking-[0.2em]",
    meta: "text-[10px] tracking-[0.16em]",
  },
  lg: {
    outer: "p-1 rounded-(--radius-lg)",
    inner: "px-5 py-2 rounded-[calc(var(--radius-lg)-2px)]",
    label: "text-base tracking-[0.22em]",
    meta: "text-[11px] tracking-[0.16em]",
  },
};

const FRAME_OUTER_CLASS: Record<StampFrameStyle, string> = {
  double: "border-2 border-current",
  solid: "border-2 border-current",
  dashed: "border-2 border-dashed border-current",
};

const PLACEMENT_CLASS: Record<StampPlacement, string> = {
  "top-right": "top-4 right-4",
  "top-left": "top-4 left-4",
  "bottom-right": "right-4 bottom-4",
  "bottom-left": "bottom-4 left-4",
  center: "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
};

export function Stamp({
  tone = "approved",
  frame = "double",
  size = "md",
  label,
  date,
  code,
  tilt = -8,
  stamped = true,
  className,
  style,
  children,
  ...props
}: StampProps) {
  const m = useMotionPreset();
  const sz = SIZE_CLASS[size];
  const heading = children ?? label ?? DEFAULT_LABEL[tone];
  const metaParts = [date, code].filter(Boolean);

  const initial = m.reduced ? { opacity: 0, scale: 1, rotate: tilt } : { opacity: 0, scale: 1.55, rotate: tilt - 6 };

  const animate = { opacity: 0.94, scale: 1, rotate: tilt };

  const exit = m.reduced
    ? { opacity: 0, transition: m.transition.exit }
    : { opacity: 0, scale: 1.18, rotate: tilt - 3, transition: m.transition.exit };

  const enterTransition = m.reduced
    ? m.transition.fast
    : {
        type: "spring" as const,
        stiffness: 420,
        damping: 22,
        mass: 0.8,
        opacity: { duration: m.duration.fast, ease: m.ease.enter },
      };

  return (
    <AnimatePresence>
      {stamped ? (
        <motion.div
          key="stamp"
          data-slot="stamp"
          data-tone={tone}
          data-frame={frame}
          data-size={size}
          initial={initial}
          animate={animate}
          exit={exit}
          transition={enterTransition}
          style={{ willChange: "transform, opacity", ...style }}
          className={cn(
            "inline-flex select-none flex-col items-center justify-center font-mono uppercase backdrop-blur-[1px]",
            TONE_CLASS[tone],
            FRAME_OUTER_CLASS[frame],
            sz.outer,
            className,
          )}
          {...props}
        >
          <div
            data-slot="stamp-inner"
            className={cn(
              "flex w-full flex-col items-center justify-center text-center",
              frame === "double" && "border border-current/55",
              sz.inner,
            )}
          >
            <span data-slot="stamp-label" className={cn("leading-none font-bold whitespace-nowrap", sz.label)}>
              {heading}
            </span>
            {metaParts.length > 0 ? (
              <span
                data-slot="stamp-meta"
                className={cn(
                  "mt-1.5 w-full border-t border-current/35 pt-1 leading-none font-medium opacity-80 whitespace-nowrap",
                  sz.meta,
                )}
              >
                {metaParts.join(" · ")}
              </span>
            ) : null}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function StampFrame({ stamp, placement = "top-right", className, children, ...props }: StampFrameProps) {
  return (
    <div data-slot="stamp-frame" className={cn("relative", className)} {...props}>
      {children}
      {stamp ? (
        <div data-slot="stamp-overlay" className={cn("pointer-events-none absolute z-10", PLACEMENT_CLASS[placement])}>
          {stamp}
        </div>
      ) : null}
    </div>
  );
}
