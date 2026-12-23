"use client";

import { Popover as PopoverPrimitive } from "radix-ui";
/**
 * Popover — floating content anchored to a trigger.
 * Parts: Popover, PopoverTrigger, PopoverAnchor, PopoverContent (`align`, `sideOffset`), PopoverHeader, PopoverTitle, PopoverDescription.
 */
import type * as React from "react";

import { floatingMotion, floatingSurface, useNamedByTitle, useTitleId } from "@/registry/base/lib/overlay";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Popover({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverContent({
  className,
  align = "center",
  sideOffset = 4,
  collisionPadding = 8,
  effect,
  children,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const named = useNamedByTitle({ "aria-label": props["aria-label"], children });
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        data-fx-surface=""
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        {...effectProps(effect)}
        className={cn(
          floatingSurface,
          floatingMotion,
          "max-h-(--radix-popover-content-available-height) w-72 origin-(--radix-popover-content-transform-origin) overflow-y-auto overscroll-contain p-4",
          effectClass(effect),
          className,
        )}
        {...named}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

function PopoverAnchor({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="popover-header" className={cn("flex flex-col gap-1 text-sm", className)} {...props} />;
}

/** Also the accessible name of the popover. */
function PopoverTitle({ className, id, ...props }: React.ComponentProps<"h2">) {
  return (
    <div
      data-slot="popover-title"
      id={useTitleId(id)}
      className={cn("font-medium text-balance", className)}
      {...props}
    />
  );
}

function PopoverDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p data-slot="popover-description" className={cn("text-pretty text-muted-foreground", className)} {...props} />
  );
}

export { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger };
