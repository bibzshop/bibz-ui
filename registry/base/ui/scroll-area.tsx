"use client";

import { ScrollArea as ScrollAreaPrimitive } from "radix-ui";
/**
 * ScrollArea — a scroll container with a styled scrollbar.
 * Parts: ScrollArea, ScrollBar (`orientation`).
 */
import type * as React from "react";
import { useScrollFocus } from "@/registry/base/lib/scroll-focus";
import { cn } from "@/registry/core/lib/utils";

function ScrollArea({ className, children, ...props }: React.ComponentProps<typeof ScrollAreaPrimitive.Root>) {
  const viewport = useScrollFocus<HTMLDivElement>();
  return (
    <ScrollAreaPrimitive.Root data-slot="scroll-area" className={cn("relative", className)} {...props}>
      <ScrollAreaPrimitive.Viewport
        ref={viewport}
        data-slot="scroll-area-viewport"
        className="size-full rounded-[inherit] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>) {
  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn(
        "group/bar flex touch-none p-0.5 select-none",
        orientation === "vertical" && "h-full w-2.5",
        orientation === "horizontal" && "h-2.5 flex-col",
        className,
      )}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 rounded-pill bg-foreground/22 transition-colors duration-fast before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-6 before:min-w-4 before:-translate-1/2 hover:bg-foreground/40 active:bg-foreground/55"
      />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  );
}

export { ScrollArea, ScrollBar };
