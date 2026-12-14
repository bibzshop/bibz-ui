"use client";

/**
 * HoverCard — a card shown while hovering a link.
 * Parts: HoverCard, HoverCardTrigger, HoverCardContent.
 *
 * Base UI twin of `hover-card.tsx` (docs/primitives.md), on Base UI's PreviewCard: same parts,
 * props and classes. Radix's `data-state`, `--radix-hover-card-*` variables and
 * `openDelay` / `closeDelay` are kept.
 */
import { PreviewCard as HoverCardPrimitive } from "@base-ui/react/preview-card";
import * as React from "react";

import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";

const HoverCardContext = React.createContext<{ openDelay: number; closeDelay: number }>({
  openDelay: 700,
  closeDelay: 300,
});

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
  const delays = React.useMemo(() => ({ openDelay, closeDelay }), [openDelay, closeDelay]);
  return (
    <HoverCardContext.Provider value={delays}>
      <HoverCardPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={(next) => onOpenChange?.(next)}>
        {children}
      </HoverCardPrimitive.Root>
    </HoverCardContext.Provider>
  );
}

function HoverCardTrigger({ asChild, children, ...props }: React.ComponentProps<"a"> & { asChild?: boolean }) {
  const { openDelay, closeDelay } = React.useContext(HoverCardContext);
  return (
    <HoverCardPrimitive.Trigger
      data-slot="hover-card-trigger"
      delay={openDelay}
      closeDelay={closeDelay}
      render={renderPart("a", { asChild, children }, openState)}
      {...props}
    >
      {asChild ? undefined : children}
    </HoverCardPrimitive.Trigger>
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
  avoidCollisions = true,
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
    <HoverCardPrimitive.Portal keepMounted={forceMount}>
      <HoverCardPrimitive.Positioner
        className="z-50"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionAvoidance={avoidCollisions ? undefined : { side: "none", align: "none" }}
      >
        <HoverCardPrimitive.Popup
          data-slot="hover-card-content"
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
      </HoverCardPrimitive.Positioner>
    </HoverCardPrimitive.Portal>
  );
}

export { HoverCard, HoverCardContent, HoverCardTrigger };
