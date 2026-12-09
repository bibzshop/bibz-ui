"use client";

/**
 * Shimmer — a label with a highlight sweeping across it: "the agent is working".
 * Props: `children` (the text), `as` (element, default `p`), `duration` (s), `spread`,
 * `effect` (follows the site's effect when omitted: under `dither` or `dot` the
 * highlight steps across in pixel-sized jumps instead of gliding).
 * Reduced motion: the text stays still, in the muted colour.
 */
import { cn, type EffectProp, useActiveEffect } from "@/registry/core/lib/utils";
import { useMotionPreset } from "@/registry/core/lib/motion";
import type { MotionProps, MotionStyle } from "motion/react";
import { motion } from "motion/react";
import type { ElementType, JSX } from "react";
import { memo, useMemo } from "react";

type MotionHTMLProps = MotionProps & Record<string, unknown>;

// Cache motion components at module level to avoid creating during render
const motionComponentCache = new Map<keyof JSX.IntrinsicElements, React.ComponentType<MotionHTMLProps>>();

const getMotionComponent = (element: keyof JSX.IntrinsicElements) => {
  let component = motionComponentCache.get(element);
  if (!component) {
    component = motion.create(element);
    motionComponentCache.set(element, component);
  }
  return component;
};

export interface TextShimmerProps {
  children: string;
  as?: ElementType;
  className?: string;
  duration?: number;
  spread?: number;
  effect?: EffectProp;
}

/** A stepped ease: `n` equal jumps, for the pixel look of the dither and dot effects. */
const steps = (n: number) => (t: number) => Math.min(1, Math.floor(t * n) / n);

const ShimmerComponent = ({
  children,
  as: Component = "p",
  className,
  duration = 2,
  spread = 2,
  effect,
}: TextShimmerProps) => {
  const MotionComponent = getMotionComponent(Component as keyof JSX.IntrinsicElements);
  const m = useMotionPreset();
  const fx = useActiveEffect(effect);
  const pixel = fx === "dither" || fx === "dot";

  const dynamicSpread = useMemo(() => (children?.length ?? 0) * spread, [children, spread]);
  const ease = useMemo(
    () => (pixel ? steps(Math.max(8, Math.round(children.length / 2))) : "linear"),
    [pixel, children],
  );

  if (m.reduced) {
    return (
      <Component data-slot="shimmer" className={cn("inline-block text-muted-foreground", className)}>
        {children}
      </Component>
    );
  }

  return (
    <MotionComponent
      data-slot="shimmer"
      data-effect={pixel ? fx : undefined}
      animate={{ backgroundPosition: "0% center" }}
      className={cn(
        "relative inline-block bg-[length:250%_100%,auto] bg-clip-text text-transparent",
        "[--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--color-background),#0000_calc(50%+var(--spread)))] [background-repeat:no-repeat,padding-box]",
        className,
      )}
      initial={{ backgroundPosition: "100% center" }}
      style={
        {
          "--spread": `${pixel ? dynamicSpread * 0.6 : dynamicSpread}px`,
          backgroundImage: "var(--bg), linear-gradient(var(--color-muted-foreground), var(--color-muted-foreground))",
        } as MotionStyle
      }
      // Bespoke: a constant-speed sweep that loops — a role curve would make it pulse.
      transition={{ duration, ease, repeat: Number.POSITIVE_INFINITY }}
    >
      {children}
    </MotionComponent>
  );
};

export const Shimmer = memo(ShimmerComponent);
