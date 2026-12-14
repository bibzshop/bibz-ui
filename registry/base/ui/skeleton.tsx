/**
 * Skeleton — a placeholder while content loads.
 */
import type * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Skeleton({
  className,
  effect,
  ...props
}: React.ComponentProps<"div"> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <div
      data-slot="skeleton"
      {...effectProps(effect)}
      className={cn(
        "relative isolate overflow-hidden rounded-md bg-foreground/8 after:absolute after:inset-0 after:animate-shimmer after:bg-linear-to-r after:from-transparent after:via-foreground/8 after:to-transparent",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
