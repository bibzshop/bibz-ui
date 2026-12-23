"use client";

import type { CSSProperties, ElementType } from "react";
import { memo } from "react";

/**
 * Shimmer — a label with a highlight sweeping across it: "the agent is working".
 * Props: `children` (the text), `as` (element, default `p`), `duration` (s), `spread`,
 * `effect` (follows the site's effect when omitted: under `dither` or `dot` the
 * highlight steps across in pixel-sized jumps instead of gliding).
 * The text rests in the muted colour and the highlight is the full text colour, so it stays
 * readable all the way through. CSS only. Reduced motion: the text stays still.
 */
import { cn, type EffectProp, useActiveEffect } from "@/registry/core/lib/utils";

const CSS = `
@keyframes bibz-shimmer{from{background-position:100% center}to{background-position:0% center}}
[data-slot=shimmer]{color:var(--muted-foreground)}
@media (prefers-reduced-motion:no-preference){
:where(html:not([data-motion=reduced])) [data-slot=shimmer]{color:transparent;background:linear-gradient(90deg,var(--muted-foreground) calc(50% - var(--spread)),var(--foreground),var(--muted-foreground) calc(50% + var(--spread))) 100% center/250% 100% no-repeat;-webkit-background-clip:text;background-clip:text;animation:bibz-shimmer var(--sweep) var(--sweep-ease,linear) infinite}}
`;

export interface TextShimmerProps {
  children: string;
  as?: ElementType;
  className?: string;
  duration?: number;
  spread?: number;
  effect?: EffectProp;
}

const ShimmerComponent = ({
  children,
  as: Component = "p",
  className,
  duration = 2,
  spread = 2,
  effect,
}: TextShimmerProps) => {
  const fx = useActiveEffect(effect);
  const pixel = fx === "dither" || fx === "dot";
  const width = children.length * spread * (pixel ? 0.6 : 1);
  return (
    <>
      <style href="bibz-shimmer" precedence="default">
        {CSS}
      </style>
      <Component
        data-slot="shimmer"
        data-effect={pixel ? fx : undefined}
        className={cn("inline-block", className)}
        style={
          {
            "--spread": `${width}px`,
            "--sweep": `${duration}s`,
            "--sweep-ease": pixel ? `steps(${Math.max(8, Math.round(children.length / 2))})` : undefined,
          } as CSSProperties
        }
      >
        {children}
      </Component>
    </>
  );
};

export const Shimmer = memo(ShimmerComponent);
