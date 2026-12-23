"use client";

import { HoverCard as HoverCardPrimitive } from "radix-ui";
/**
 * HoverCard — a card shown while hovering a link.
 * Parts: HoverCard, HoverCardTrigger, HoverCardContent.
 */
import type * as React from "react";

import { floatingMotion, floatingSurface } from "@/registry/base/lib/overlay";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function HoverCard({ ...props }: React.ComponentProps<typeof HoverCardPrimitive.Root>) {
  return <HoverCardPrimitive.Root data-slot="hover-card" {...props} />;
}

function HoverCardTrigger({ ...props }: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  return <HoverCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />;
}

function HoverCardContent({
  className,
  align = "center",
  sideOffset = 4,
  collisionPadding = 8,
  effect,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Content> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <HoverCardPrimitive.Portal data-slot="hover-card-portal">
      <HoverCardPrimitive.Content
        data-slot="hover-card-content"
        data-fx-surface=""
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        {...effectProps(effect)}
        className={cn(
          floatingSurface,
          floatingMotion,
          "w-64 origin-(--radix-hover-card-content-transform-origin) p-4",
          effectClass(effect),
          className,
        )}
        {...props}
      />
    </HoverCardPrimitive.Portal>
  );
}

export { HoverCard, HoverCardContent, HoverCardTrigger };
