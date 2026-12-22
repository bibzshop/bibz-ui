"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
/**
 * Tooltip — a short label shown on hover or focus.
 * Parts: TooltipProvider, Tooltip, TooltipTrigger, TooltipContent (`side`, `sideOffset`).
 * A TooltipProvider sets the delay (300 ms) and groups its tooltips: once one is open, the next
 * shows at once. A lone Tooltip works without one.
 */
import * as React from "react";

import { tooltipSurface } from "@/registry/base/lib/overlay";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const ProviderContext = React.createContext(false);

function TooltipProvider({
  delayDuration = 300,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider data-slot="tooltip-provider" delayDuration={delayDuration} {...props}>
      <ProviderContext.Provider value={true}>{children}</ProviderContext.Provider>
    </TooltipPrimitive.Provider>
  );
}

function Tooltip({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  const provided = React.useContext(ProviderContext);
  const tooltip = <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
  return provided ? tooltip : <TooltipProvider>{tooltip}</TooltipProvider>;
}

function TooltipTrigger({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipContent({
  className,
  sideOffset = 0,
  collisionPadding = 8,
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
        collisionPadding={collisionPadding}
        {...effectProps(effect)}
        className={cn(
          tooltipSurface,
          "origin-(--radix-tooltip-content-transform-origin)",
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
