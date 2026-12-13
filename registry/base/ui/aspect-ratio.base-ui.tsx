"use client";

/**
 * AspectRatio — keeps its content at a given ratio.
 * Props: `ratio` (e.g. 16 / 9).
 *
 * Base UI twin of `aspect-ratio.tsx` (docs/primitives.md). Base UI has no aspect ratio: one element
 * with CSS `aspect-ratio` instead of Radix's padded wrapper and absolute inner box.
 */
import type * as React from "react";

import { Slot } from "@/registry/core/lib/slot";

function AspectRatio({
  ratio = 1,
  style,
  asChild,
  ...props
}: React.ComponentProps<"div"> & { ratio?: number; asChild?: boolean }) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="aspect-ratio"
      style={{ position: "relative", width: "100%", aspectRatio: ratio, ...style }}
      {...props}
    />
  );
}

export { AspectRatio };
