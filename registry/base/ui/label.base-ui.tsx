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
        "flex items-center gap-2 text-sm leading-snug font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        // A box beside its text sits on the first line, however long the text gets.
        "has-[>[role=checkbox],>[role=radio],>[role=switch]]:items-start has-[>[role=checkbox],>[role=radio],>[role=switch]]:leading-5 [&>[role=checkbox]]:my-[calc((1.25rem-var(--check-size))/2)] [&>[role=radio]]:my-[calc((1.25rem-var(--check-size))/2)] [&>[role=switch]]:my-[calc((1.25rem-var(--switch-h))/2)]",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
