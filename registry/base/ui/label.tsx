"use client";

import { Label as LabelPrimitive } from "radix-ui";
/**
 * Label — the name of a form control.
 * Props: Radix Label's (`htmlFor`).
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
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
