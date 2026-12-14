"use client";

/**
 * Label — the name of a form control.
 * Props: Radix Label's (`htmlFor`).
 *
 * UI SDK twin of `label.tsx` (docs/primitives.md): UI SDK's `Label`, which also names controls a native
 * label can't reach (a radio group, a slider), with Radix Label's double-click behaviour.
 */
import { Label as LabelPrimitive } from "@ui-sdk/react/label";
import type * as React from "react";

import { renderPart } from "@/registry/core/lib/render-part";
import { cn } from "@/registry/core/lib/utils";

function Label({
  className,
  onMouseDown,
  "data-slot": slot = "label",
  ...props
}: React.ComponentProps<"label"> & { "data-slot"?: string }) {
  return (
    <LabelPrimitive
      render={renderPart("label", {}, () => ({ "data-slot": slot }))}
      onMouseDown={(event) => {
        if ((event.target as HTMLElement).closest("button, input, select, textarea")) return;
        onMouseDown?.(event);
        if (!event.defaultPrevented && event.detail > 1) event.preventDefault();
      }}
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
