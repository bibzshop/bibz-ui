"use client";
/**
 * TextShimmer — a band of light sweeping across text, or (`variant="gradient"`)
 * the accent gradient flowing through it. Loops while on screen; static under
 * reduced motion.
 *
 * Props: `children`, `variant` ("shimmer" | "gradient"), `duration` (ms per
 * sweep), `spread` (band width, % of the text), `as`.
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface TextShimmerProps extends React.HTMLAttributes<HTMLElement> {
  as?: React.ElementType;
  variant?: "shimmer" | "gradient";
  duration?: number;
  spread?: number;
}

export function TextShimmer({
  as: Comp = "span",
  variant = "shimmer",
  duration,
  spread = 18,
  className,
  style,
  ...props
}: TextShimmerProps) {
  const ref = useAnime<HTMLElement>(
    (ctx) => {
      ctx.animate(
        ctx.root,
        {
          backgroundPosition: variant === "gradient" ? ["0% 50%", "100% 50%"] : ["150% 50%", "-50% 50%"],
          duration: duration ?? ctx.roles.duration.slower * (variant === "gradient" ? 9 : 5),
          ease: variant === "gradient" ? "linear" : ctx.roles.ease.standard,
          loop: true,
          loopDelay: variant === "gradient" ? 0 : ctx.roles.duration.slower,
        },
        { reduced: "skip", whileVisible: true },
      );
      return undefined;
    },
    [variant, duration],
  );

  const image =
    variant === "gradient"
      ? "linear-gradient(90deg, var(--primary), var(--foreground), var(--primary), var(--foreground), var(--primary))"
      : `linear-gradient(90deg, var(--muted-foreground) calc(50% - ${spread}%), var(--foreground) 50%, var(--muted-foreground) calc(50% + ${spread}%))`;

  return (
    <Comp
      ref={ref}
      data-slot="text-shimmer"
      className={cn("inline-block bg-clip-text text-transparent", className)}
      style={{
        backgroundImage: image,
        backgroundSize: "200% 100%",
        backgroundPosition: variant === "gradient" ? "0% 50%" : "-50% 50%",
        ...style,
      }}
      {...props}
    />
  );
}
