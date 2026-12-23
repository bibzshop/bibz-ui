"use client";

/**
 * Tooltip — a short label shown on hover or focus.
 * Parts: TooltipProvider, Tooltip, TooltipTrigger, TooltipContent (`side`, `sideOffset`).
 * A TooltipProvider sets the delay (300 ms) and groups its tooltips: once one is open, the next
 * shows at once. A lone Tooltip works without one.
 *
 * Base UI twin of `tooltip.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state` (`closed`, `delayed-open`, `instant-open`), `--radix-tooltip-*` variables,
 * `delayDuration` / `skipDelayDuration`, and a trigger `onFocus` that calls `preventDefault()`
 * (no opening on focus) are kept.
 */
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import * as React from "react";

import { tooltipSurface } from "@/registry/base/lib/overlay";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";

const TooltipContext = React.createContext<{
  delay?: number;
  instant: boolean;
  blockFocus: React.RefObject<boolean>;
} | null>(null);

function TooltipProvider({
  delayDuration = 300,
  skipDelayDuration = 300,
  disableHoverableContent: _disableHoverableContent,
  children,
}: {
  delayDuration?: number;
  skipDelayDuration?: number;
  disableHoverableContent?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <TooltipPrimitive.Provider delay={delayDuration} timeout={skipDelayDuration}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

function Tooltip({
  open,
  defaultOpen,
  onOpenChange,
  delayDuration,
  disableHoverableContent,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
  disableHoverableContent?: boolean;
  children?: React.ReactNode;
}) {
  const blockFocus = React.useRef(false);
  const [instant, setInstant] = React.useState(false);
  const context = React.useMemo(() => ({ delay: delayDuration, instant, blockFocus }), [delayDuration, instant]);
  return (
    <TooltipContext.Provider value={context}>
      <TooltipPrimitive.Root
        open={open}
        defaultOpen={defaultOpen}
        disableHoverablePopup={disableHoverableContent}
        onOpenChange={(next, details) => {
          if (next && details.reason === "trigger-focus" && blockFocus.current) {
            blockFocus.current = false;
            return details.cancel();
          }
          if (next) setInstant(details.reason === "trigger-focus");
          onOpenChange?.(next);
        }}
      >
        {children}
      </TooltipPrimitive.Root>
    </TooltipContext.Provider>
  );
}

function TooltipTrigger({
  asChild,
  children,
  onFocus,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const context = React.useContext(TooltipContext);
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      delay={context?.delay}
      render={renderPart("button", { asChild, children }, (s: { open: boolean }) => ({
        "data-state": s.open ? (context?.instant ? "instant-open" : "delayed-open") : "closed",
      }))}
      onFocus={(event) => {
        onFocus?.(event);
        if (context) context.blockFocus.current = event.defaultPrevented;
      }}
      {...props}
    >
      {asChild ? undefined : children}
    </TooltipPrimitive.Trigger>
  );
}

function TooltipContent({
  className,
  style,
  side = "top",
  align = "center",
  sideOffset = 2,
  alignOffset = 0,
  collisionPadding = 8,
  avoidCollisions = true,
  forceMount,
  effect,
  children,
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
    <TooltipPrimitive.Portal keepMounted={forceMount}>
      <TooltipPrimitive.Positioner
        className="z-50"
        side={side}
        align={align}
        // Radix adds the arrow's height to the offset.
        sideOffset={sideOffset + 5}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionAvoidance={avoidCollisions ? undefined : { side: "none", align: "none" }}
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          data-fx-no-clip=""
          {...effectProps(effect)}
          className={cn(
            tooltipSurface,
            "origin-(--radix-tooltip-content-transform-origin)",
            effect === "glass" && "text-foreground",
            effectClass(effect),
            className,
          )}
          style={
            {
              "--radix-tooltip-content-transform-origin": "var(--transform-origin)",
              "--radix-tooltip-content-available-height": "var(--available-height)",
              "--radix-tooltip-trigger-width": "var(--anchor-width)",
              ...style,
            } as React.CSSProperties
          }
          render={renderPart("div", {}, (s: { open: boolean; instant?: string }) => ({
            "data-state": s.open
              ? s.instant === "delay" || s.instant === "focus"
                ? "instant-open"
                : "delayed-open"
              : "closed",
          }))}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow className={ARROW}>
            {/* The foot flares into the pane instead of meeting it at an angle. */}
            <svg
              aria-hidden
              width={14}
              height={5}
              viewBox="0 0 14 5"
              className="z-50 block -translate-y-[0.5px] fill-inverse [[data-mat-fill]_&]:opacity-0"
            >
              <path d="M0 0h14c-1.7 0-3 .7-4 1.9L8.2 4.4c-.6.8-1.8.8-2.4 0L4 1.9C3 .7 1.7 0 0 0z" />
            </svg>
          </TooltipPrimitive.Arrow>
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

/** Radix's arrow wrapper: on the content's edge facing the trigger, pointing at it. */
const ARROW =
  "data-[side=top]:bottom-0 data-[side=top]:[transform:translateY(100%)] data-[side=right]:left-0 data-[side=right]:origin-top-left data-[side=right]:[transform:translateY(50%)_rotate(90deg)_translateX(-50%)] data-[side=bottom]:top-0 data-[side=bottom]:origin-top data-[side=bottom]:[transform:rotate(180deg)] data-[side=left]:right-0 data-[side=left]:origin-top-right data-[side=left]:[transform:translateY(50%)_rotate(-90deg)_translateX(50%)]";

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
