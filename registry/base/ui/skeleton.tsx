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
      className={cn("animate-pulse rounded-md bg-accent motion-reduced:animate-none", effectClass(effect), className)}
      {...props}
    />
  );
}

export { Skeleton };
