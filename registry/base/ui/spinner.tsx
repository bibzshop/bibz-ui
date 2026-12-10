/**
 * Spinner — a loading indicator.
 */
import type * as React from "react";

import { Loader2Icon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Spinner({
  className,
  effect,
  ...props
}: React.ComponentProps<"svg"> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <Loader2Icon
      data-slot="spinner"
      role="status"
      aria-label="Loading"
      {...effectProps(effect)}
      className={cn("size-4 animate-spin motion-reduced:animate-none", effectClass(effect), className)}
      {...props}
    />
  );
}

export { Spinner };
