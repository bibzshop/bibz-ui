/**
 * Demo helper (not a registry item): a landscape in the colours of the active
 * palette, where a real page would have a photograph.
 */
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";

const mix = (colour: string, share: number, into = "var(--background)") =>
  `color-mix(in oklab, ${colour} ${share}%, ${into})`;

export function Scenery({ className, ...props }: React.ComponentProps<"svg">) {
  const id = React.useId();
  return (
    <svg
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className={cn("block size-full", className)}
      {...props}
    >
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix("var(--chart-2)", 55)} />
          <stop offset="0.55" stopColor={mix("var(--chart-2)", 38)} />
          <stop offset="0.8" stopColor={mix("var(--chart-1)", 45)} />
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill={`url(#${id}s)`} />
      <circle cx="440" cy="196" r="44" fill={mix("var(--chart-1)", 18, "white")} />
      <path
        d="M0 262 L96 196 L190 246 L300 164 L410 244 L520 190 L640 258 V400 H0 Z"
        fill={mix("var(--chart-2)", 60)}
      />
      <path d="M0 300 Q140 236 290 286 T640 268 V400 H0 Z" fill={mix("var(--chart-2)", 78, "black")} />
      <path d="M0 350 Q210 296 400 338 T640 322 V400 H0 Z" fill={mix("var(--chart-2)", 48, "black")} />
    </svg>
  );
}
