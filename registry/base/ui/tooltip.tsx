"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
/**
 * Tooltip — a short label shown on hover or focus.
 * Parts: TooltipProvider, Tooltip, TooltipTrigger, TooltipContent (`side`, `sideOffset`).
 */
import type * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function TooltipProvider({ delayDuration = 0, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delayDuration={delayDuration} {...props} />;
}

function Tooltip({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

function TooltipTrigger({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipContent({
  className,
  sideOffset = 0,
  effect,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        data-fx-no-clip=""
        sideOffset={sideOffset}
        {...effectProps(effect)}
        className={cn(
          "z-50 w-fit origin-(--radix-tooltip-content-transform-origin) animate-in duration-fast ease-enter rounded-(--overlay-radius) bg-inverse px-3 py-1.5 text-xs text-balance text-inverse-foreground [[data-mat-fill]_&]:text-foreground shadow-overlay surface-overlay fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          effect === "glass" && "text-foreground",
          effectClass(effect),
          className,
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-xs bg-inverse fill-inverse [[data-mat-fill]_&]:opacity-0" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
