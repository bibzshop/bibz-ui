"use client";

/**
 * Separator — a thin line between content.
 * Props: `orientation`, `decorative`.
 *
 * Base UI twin of `separator.tsx` (docs/primitives.md): same props, classes and `data-orientation`.
 * `decorative` (Base UI has none) renders `role="none"`, as Radix does.
 */
import { Separator as SeparatorPrimitive } from "@base-ui/react/separator";
import type * as React from "react";

import { renderPart } from "@/registry/core/lib/render-part";
import { cn } from "@/registry/core/lib/utils";

function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  asChild,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
  asChild?: boolean;
}) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      role={decorative ? "none" : "separator"}
      aria-orientation={!decorative && orientation === "vertical" ? "vertical" : undefined}
      render={renderPart("div", { asChild, children })}
      className={cn(
        "shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px",
        className,
      )}
      {...props}
    >
      {asChild ? undefined : children}
    </SeparatorPrimitive>
  );
}

export { Separator };
