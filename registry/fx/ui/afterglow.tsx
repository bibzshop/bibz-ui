"use client";

/**
 * Afterglow — a composable luminous trailing glow and completion halo that
 * wraps any card, button, row or panel.
 *
 *   <Afterglow trigger="hover">
 *     <Card>...</Card>
 *   </Afterglow>
 *
 *   <Afterglow trigger="manual" pulseKey={savedCount} tone="success" asChild>
 *     <Button>Save changes</Button>
 *   </Afterglow>
 *
 * Uses `motion/react` with timings from `useMotionPreset()` and pure theme
 * tokens (`--primary`, `--success`, `--info`, `--warning`, `--destructive`).
 */
import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Slot, Slottable } from "@/registry/core/lib/slot";

import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn } from "@/registry/core/lib/utils";

export type AfterglowTrigger = "hover" | "click" | "manual";
export type AfterglowTone = "primary" | "success" | "info" | "warning" | "destructive";

const TONE_TOKEN: Record<AfterglowTone, string> = {
  primary: "var(--primary)",
  success: "var(--success)",
  info: "var(--info)",
  warning: "var(--warning)",
  destructive: "var(--destructive)",
};

export interface AfterglowProps extends React.ComponentProps<"div"> {
  /** Interaction mode: pointer trail on hover, sweep on click, or manual via `active`/`pulseKey`. Default `"hover"`. */
  readonly trigger?: AfterglowTrigger | undefined;
  /** Sustained luminous halo state. */
  readonly active?: boolean | undefined;
  /** Changing this value fires a sweeping light-ribbon and fading completion halo. */
  readonly pulseKey?: string | number | undefined;
  /** Semantic token tinting the glow. Default `"primary"`. */
  readonly tone?: AfterglowTone | undefined;
  /** Brightness multiplier, 0–2. Default `1`. */
  readonly intensity?: number | undefined;
  /** Merge glow props and overlays onto the single child element via Radix `Slot`. */
  readonly asChild?: boolean | undefined;
}

export function Afterglow({
  trigger = "hover",
  active = false,
  pulseKey,
  tone = "primary",
  intensity = 1,
  asChild = false,
  className,
  style,
  children,
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  onClick,
  ...props
}: AfterglowProps) {
  const preset = useMotionPreset();
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = React.useState(false);
  const [pulseCount, setPulseCount] = React.useState(0);
  const prevPulseKeyRef = React.useRef<string | number | undefined>(pulseKey);
  const prevActiveRef = React.useRef<boolean>(active);

  const clampedIntensity = Math.max(0, Math.min(2, intensity));
  const color = TONE_TOKEN[tone];

  // Fire sweep when `pulseKey` changes after mount.
  React.useEffect(() => {
    if (pulseKey !== undefined && pulseKey !== prevPulseKeyRef.current) {
      setPulseCount((n) => n + 1);
    }
    prevPulseKeyRef.current = pulseKey;
  }, [pulseKey]);

  // Fire sweep when `active` transitions from false -> true.
  React.useEffect(() => {
    if (active && !prevActiveRef.current) {
      setPulseCount((n) => n + 1);
    }
    prevActiveRef.current = active;
  }, [active]);

  const updatePointer = (e: React.PointerEvent<HTMLElement>) => {
    const el = hostRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty("--afterglow-x", `${x.toFixed(1)}%`);
    el.style.setProperty("--afterglow-y", `${y.toFixed(1)}%`);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    onPointerEnter?.(e as React.PointerEvent<HTMLDivElement>);
    updatePointer(e);
    if (trigger === "hover") setHovered(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    onPointerMove?.(e as React.PointerEvent<HTMLDivElement>);
    if (trigger === "hover") updatePointer(e);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    onPointerLeave?.(e as React.PointerEvent<HTMLDivElement>);
    if (trigger === "hover") setHovered(false);
  };

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    onClick?.(e as React.MouseEvent<HTMLDivElement>);
    if (trigger === "click") {
      const el = hostRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          el.style.setProperty("--afterglow-x", `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
          el.style.setProperty("--afterglow-y", `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
        }
      }
      setPulseCount((n) => n + 1);
    }
  };

  const lit = active || (trigger === "hover" && hovered);
  const auraOpacity = Math.min(1, 0.55 * clampedIntensity);
  const rimOpacity = Math.min(1, 0.85 * clampedIntensity);
  const ribbonOpacity = Math.min(1, 0.65 * clampedIntensity);

  const overlays = (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {/* Trailing radial aura — blooms rapidly and fades with a slow afterglow tail */}
      <motion.span
        data-slot="afterglow-aura"
        initial={false}
        animate={{ opacity: lit ? auraOpacity : 0 }}
        transition={
          lit
            ? preset.transition.fast
            : { duration: Math.max(0.45, preset.duration.slower * 1.6), ease: preset.ease.exit }
        }
        className="absolute inset-0 rounded-[inherit]"
        style={{
          backgroundImage: `radial-gradient(65% 75% at var(--afterglow-x, 50%) var(--afterglow-y, 50%), color-mix(in oklab, ${color} 26%, transparent) 0%, color-mix(in oklab, ${color} 8%, transparent) 45%, transparent 78%)`,
        }}
      />

      {/* Sustained & hover border halo */}
      <motion.span
        data-slot="afterglow-halo"
        initial={false}
        animate={{ opacity: lit ? rimOpacity : 0 }}
        transition={
          lit
            ? preset.transition.base
            : { duration: Math.max(0.5, preset.duration.slower * 1.7), ease: preset.ease.exit }
        }
        className="absolute inset-0 rounded-[inherit]"
        style={{
          boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${color} 55%, transparent), inset 0 0 22px -6px color-mix(in oklab, ${color} 32%, transparent)`,
        }}
      />

      {/* Pulse completion ribbon + border flash */}
      <AnimatePresence>
        {pulseCount > 0 ? (
          <React.Fragment key={pulseCount}>
            {!preset.reduced ? (
              <motion.span
                data-slot="afterglow-ribbon"
                initial={{ x: "-135%", opacity: 0 }}
                animate={{ x: "145%", opacity: [0, ribbonOpacity, ribbonOpacity * 0.7, 0] }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: Math.max(0.55, preset.duration.slower * 1.45),
                  ease: preset.ease.emphasized,
                }}
                className="absolute inset-y-0 -left-1/3 w-2/3 -skew-x-18"
                style={{
                  backgroundImage: `linear-gradient(90deg, transparent 0%, color-mix(in oklab, ${color} 42%, transparent) 48%, color-mix(in oklab, var(--foreground) 18%, ${color}) 52%, transparent 100%)`,
                }}
              />
            ) : null}

            <motion.span
              data-slot="afterglow-pulse"
              initial={{ opacity: Math.min(1, 0.95 * clampedIntensity) }}
              animate={{ opacity: 0 }}
              transition={{
                duration: Math.max(0.85, preset.duration.slower * 2.2),
                ease: preset.ease.enter,
              }}
              className="absolute inset-0 rounded-[inherit]"
              style={{
                backgroundImage: `radial-gradient(85% 85% at var(--afterglow-x, 50%) var(--afterglow-y, 50%), color-mix(in oklab, ${color} 22%, transparent) 0%, transparent 72%)`,
                boxShadow: `inset 0 0 0 1.5px color-mix(in oklab, ${color} 72%, transparent), inset 0 0 28px -4px color-mix(in oklab, ${color} 36%, transparent)`,
              }}
            />
          </React.Fragment>
        ) : null}
      </AnimatePresence>
    </span>
  );

  const rootStyle: React.CSSProperties = {
    ["--afterglow-color" as string]: color,
    ...style,
  };

  const Comp = asChild ? Slot : "div";

  return (
    <Comp
      ref={hostRef}
      data-slot="afterglow"
      data-tone={tone}
      data-trigger={trigger}
      data-state={lit ? "active" : "idle"}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      className={cn("relative isolate overflow-hidden", !asChild && "rounded-(--card-radius)", className)}
      style={rootStyle}
      {...props}
    >
      <Slottable>{children}</Slottable>
      {overlays}
    </Comp>
  );
}
