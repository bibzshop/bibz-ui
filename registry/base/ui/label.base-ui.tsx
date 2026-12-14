"use client";

/**
 * Label — the name of a form control.
 * Props: Radix Label's (`htmlFor`).
 *
 * Base UI twin of `label.tsx` (docs/primitives.md): Base UI has no label part, so this is a native
 * `<label>` with Radix Label's behaviour (a double click on the text does not select it).
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";

function Label({ className, onMouseDown, ...props }: React.ComponentProps<"label">) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control comes through `htmlFor` or `children`.
    <label
      data-slot="label"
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
