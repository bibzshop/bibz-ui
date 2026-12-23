"use client";
/**
 * Stamp — a rubber stamp that comes down on a card, a receipt, a document: the
 * ink is worn, the angle is a hand's. How it lands is the style's: it slams and
 * gives, clicks down, or soaks in.
 *
 *   <StampFrame stamp={<Stamp tone="paid" date="8 Dec 2026" stamped={paid} />}>
 *     <Card>…</Card>
 *   </StampFrame>
 *
 * `StampFrame` places it over what it wraps and lets clicks through.
 *
 * Props: `tone`, `frame` ("double" | "solid" | "dashed"), `size` ("sm" | "md"
 * | "lg"), `label`, `date`, `code`, `tilt` (degrees), `stamped`.
 */
import { AnimatePresence, type Easing, type EasingFunction, type HTMLMotionProps, motion } from "motion/react";
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";
import { type NerveCharacter, useMotionRoles } from "@/registry/motion/lib/anime";
import { useReducedMotion } from "@/registry/motion/lib/view";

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
  approved: "text-success",
  verified: "text-primary",
  paid: "text-success",
  used: "text-muted-foreground",
  void: "text-destructive",
  draft: "text-warning",
  confidential: "text-destructive",
  custom: "text-info",
};

const DEFAULT_LABEL: Record<StampTone, string> = {
  approved: "Approved",
  verified: "Verified",
  paid: "Paid",
  used: "Used",
  void: "Void",
  draft: "Draft",
  confidential: "Confidential",
  custom: "Stamped",
};

/** The inner corner is the outer one less the border and the gap between the two. */
const SIZE_CLASS: Record<StampSize, { outer: string; inner: string; label: string; meta: string }> = {
  sm: {
    outer: "p-0.5 rounded-(--radius-sm)",
    inner: "px-2 py-1 rounded-[max(0px,calc(var(--radius-sm)-4px))]",
    label: "text-sm",
    meta: "mt-1 pt-0.5",
  },
  md: {
    outer: "p-[3px] rounded-(--radius-md)",
    inner: "px-3.5 py-2 rounded-[max(0px,calc(var(--radius-md)-5px))]",
    label: "text-2xl",
    meta: "mt-1.5 pt-1.5",
  },
  lg: {
    outer: "border-3 p-1 rounded-(--radius-lg)",
    inner: "px-5 py-3 rounded-[max(0px,calc(var(--radius-lg)-7px))]",
    label: "text-4xl",
    meta: "mt-2 pt-2",
  },
};

/** Ink never takes evenly: a grain eats into it, strongest where the rubber did not press. */
const WORN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="w"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="8" result="n"/><feTurbulence type="fractalNoise" baseFrequency=".018 .03" numOctaves="2" seed="3" result="p"/><feComposite in="n" in2="p" operator="arithmetic" k2="1" k3="1"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3.4 -1.4 0 0 3.7"/></filter><rect width="240" height="240" filter="url(#w)"/></svg>',
)}")`;

/** How it comes down: a slam that gives a little, a click, or ink that soaks in. */
const PRESS: Record<NerveCharacter, { scale: number[]; times?: number[]; turn: number; duration: number }> = {
  spring: { scale: [1.75, 1, 0.94, 1.015, 1], times: [0, 0.34, 0.52, 0.78, 1], turn: 7, duration: 0.44 },
  glide: { scale: [1.45, 1, 0.975, 1], times: [0, 0.5, 0.7, 1], turn: 5, duration: 0.3 },
  snap: { scale: [1.3, 1], turn: 0, duration: 0.14 },
  ink: { scale: [1.03, 1], turn: 0, duration: 0.5 },
  still: { scale: [1, 1], turn: 0, duration: 0.12 },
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
  const { nerve } = useMotionRoles();
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(ref);
  const sz = SIZE_CLASS[size];
  const heading = children ?? label ?? DEFAULT_LABEL[tone];
  const metaParts = [date, code].filter(Boolean);
  const { scale, times, turn, duration } = PRESS[reduced ? "still" : nerve.character];
  // It falls faster and faster until it hits; what follows is the paper giving.
  const ease = times ? (["easeIn", "easeOut", "easeInOut", "easeOut"] as const).slice(0, times.length - 1) : "easeOut";

  return (
    <AnimatePresence>
      {stamped ? (
        <motion.div
          key="stamp"
          ref={ref}
          data-slot="stamp"
          data-tone={tone}
          data-frame={frame}
          data-size={size}
          initial={{ opacity: 0, scale: scale[0] ?? 1, rotate: tilt - turn }}
          animate={{ opacity: 1, scale, rotate: tilt }}
          exit={{ opacity: 0, scale: reduced ? 1 : 1.06, transition: m.transition.exit }}
          transition={{
            duration,
            ease: nerve.character === "snap" ? (nerve.ease as EasingFunction) : (ease as Easing | Easing[]),
            ...(times ? { times } : {}),
            rotate: { duration: duration * 0.4, ease: "easeIn" },
            opacity: { duration: nerve.character === "ink" ? duration : Math.min(0.08, duration), ease: "linear" },
          }}
          style={{ maskImage: WORN, WebkitMaskImage: WORN, ...style }}
          className={cn(
            "inline-flex select-none flex-col items-center justify-center",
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
              frame === "double" && "border border-current",
              sz.inner,
            )}
          >
            <span
              data-slot="stamp-label"
              className={cn("leading-none tracking-[0.06em] whitespace-nowrap type-display", sz.label)}
            >
              {heading}
            </span>
            {metaParts.length > 0 ? (
              <span
                data-slot="stamp-meta"
                className={cn(
                  "w-full border-t border-current/50 text-2xs leading-none tracking-[0.08em] whitespace-nowrap tabular-nums",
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
