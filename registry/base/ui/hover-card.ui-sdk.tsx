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
import * as React from "react";

import { floatingMotion, floatingSurface } from "@/registry/base/lib/overlay";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";

/**
 * The open state lives here and UI SDK is controlled with it, so `data-state="closed"` is written
 * in the same commit that starts UI SDK's exit: its wait then sees Radix's exit animation.
 */
const HoverCardContext = React.createContext(false);

function HoverCard({
  open: openProp,
  defaultOpen = false,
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
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  return (
    <HoverCardContext.Provider value={open}>
      <HoverCardPrimitive
        open={open}
        onOpenChange={(next) => {
          setUncontrolled(next);
          onOpenChange?.(next);
        }}
        delay={openDelay}
        closeDelay={closeDelay}
      >
        {children}
      </HoverCardPrimitive>
    </HoverCardContext.Provider>
  );
}

function HoverCardTrigger({ asChild, children, ...props }: React.ComponentProps<"a"> & { asChild?: boolean }) {
  const open = React.useContext(HoverCardContext);
  return (
    <HoverCardTriggerPrimitive render={renderPart("a", { asChild, children }, () => openState({ open }))} {...props}>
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
  collisionPadding = 8,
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
  const open = React.useContext(HoverCardContext);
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
        floatingSurface,
        floatingMotion,
        "w-64 origin-(--radix-hover-card-content-transform-origin) p-4",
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
      render={renderPart("div", {}, () => openState({ open }))}
      {...props}
    />
  );
}

export { HoverCard, HoverCardContent, HoverCardTrigger };
