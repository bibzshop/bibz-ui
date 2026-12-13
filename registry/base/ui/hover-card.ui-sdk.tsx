"use client";

/**
 * HoverCard — a card shown while hovering a link.
 * Parts: HoverCard, HoverCardTrigger, HoverCardContent.
 *
 * UI SDK twin of `hover-card.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state`, `--radix-hover-card-*` variables and `openDelay` / `closeDelay` are kept.
 */
import {
  HoverCardContent as HoverCardContentPrimitive,
  HoverCard as HoverCardPrimitive,
  HoverCardTrigger as HoverCardTriggerPrimitive,
} from "@ui-sdk/react/hover-card";
import type * as React from "react";

import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";

function HoverCard({
  open,
  defaultOpen,
  onOpenChange,
  openDelay = 700,
  closeDelay = 300,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  openDelay?: number;
  closeDelay?: number;
  children?: React.ReactNode;
}) {
  return (
    <HoverCardPrimitive
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
      delay={openDelay}
      closeDelay={closeDelay}
    >
      {children}
    </HoverCardPrimitive>
  );
}

function HoverCardTrigger({ asChild, children, ...props }: React.ComponentProps<"a"> & { asChild?: boolean }) {
  return (
    <HoverCardTriggerPrimitive render={renderPart("a", { asChild, children }, openState)} {...props}>
      {asChild ? undefined : children}
    </HoverCardTriggerPrimitive>
  );
}

function HoverCardContent({
  className,
  style,
  side = "bottom",
  align = "center",
  sideOffset = 4,
  alignOffset = 0,
  collisionPadding,
  avoidCollisions: _avoidCollisions,
  forceMount,
  effect,
  ...props
}: React.ComponentProps<"div"> & {
  side?: Side;
  align?: Align;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number | Partial<Record<Side, number>>;
  avoidCollisions?: boolean;
  forceMount?: true;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <HoverCardContentPrimitive
      side={side}
      align={align}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      collisionPadding={typeof collisionPadding === "number" ? collisionPadding : undefined}
      keepMounted={forceMount}
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "z-50 w-64 origin-(--radix-hover-card-content-transform-origin) rounded-(--overlay-radius) border bg-popover p-4 text-popover-foreground shadow-(--overlay-shadow) surface-overlay outline-hidden data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        effectClass(effect),
        className,
      )}
      style={
        {
          "--radix-hover-card-content-transform-origin": "var(--transform-origin)",
          "--radix-hover-card-content-available-height": "var(--available-height)",
          "--radix-hover-card-trigger-width": "var(--anchor-width)",
          ...style,
        } as React.CSSProperties
      }
      render={renderPart("div", {}, openState)}
      {...props}
    />
  );
}

export { HoverCard, HoverCardContent, HoverCardTrigger };
