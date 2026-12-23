"use client";

/**
 * Tooltip — a short label shown on hover or focus.
 * Parts: TooltipProvider, Tooltip, TooltipTrigger, TooltipContent (`side`, `sideOffset`).
 * A TooltipProvider sets the delay (300 ms) and groups its tooltips: once one is open, the next
 * shows at once. A lone Tooltip works without one.
 *
 * UI SDK twin of `tooltip.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state` (`closed`, `delayed-open`, `instant-open`), `--radix-tooltip-*` variables,
 * `delayDuration` and a trigger `onFocus` that calls `preventDefault()` (no opening on focus) are
 * kept. UI SDK groups tooltips on its own (the next one opens at once for 400 ms), so
 * `skipDelayDuration` and `disableHoverableContent` have no effect. The content renders into
 * the body from the first effect on, so it never sits beside its trigger.
 */
import {
  TooltipArrow as TooltipArrowPrimitive,
  TooltipContent as TooltipContentPrimitive,
  Tooltip as TooltipPrimitive,
  TooltipTrigger as TooltipTriggerPrimitive,
} from "@ui-sdk/react/tooltip";
import * as React from "react";

import { tooltipSurface } from "@/registry/base/lib/overlay";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";

/** The provider's default, for a tooltip outside one. */
const DEFAULT_DELAY = 300;

const ProviderContext = React.createContext<{ delay?: number }>({});

/**
 * The open state lives here and UI SDK is controlled with it, so `data-state="closed"` is written
 * in the same commit that starts UI SDK's exit: its wait then sees Radix's exit animation.
 */
const TooltipContext = React.createContext<{
  open: boolean;
  instant: boolean;
  blockFocus: React.RefObject<boolean>;
} | null>(null);

function TooltipProvider({
  delayDuration = 300,
  skipDelayDuration: _skipDelayDuration,
  disableHoverableContent: _disableHoverableContent,
  children,
}: {
  delayDuration?: number;
  skipDelayDuration?: number;
  disableHoverableContent?: boolean;
  children?: React.ReactNode;
}) {
  const value = React.useMemo(() => ({ delay: delayDuration }), [delayDuration]);
  return <ProviderContext.Provider value={value}>{children}</ProviderContext.Provider>;
}

function Tooltip({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  delayDuration,
  disableHoverableContent: _disableHoverableContent,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
  disableHoverableContent?: boolean;
  children?: React.ReactNode;
}) {
  const provider = React.useContext(ProviderContext);
  const blockFocus = React.useRef(false);
  const [instant, setInstant] = React.useState(false);
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const context = React.useMemo(() => ({ open, instant, blockFocus }), [open, instant]);
  return (
    <TooltipContext.Provider value={context}>
      <TooltipPrimitive
        open={open}
        delay={delayDuration ?? provider.delay ?? DEFAULT_DELAY}
        onOpenChange={(next, details) => {
          if (next && details.reason === "trigger-focus" && blockFocus.current) {
            blockFocus.current = false;
            return details.cancel();
          }
          if (next) setInstant(details.reason === "trigger-focus");
          setUncontrolled(next);
          onOpenChange?.(next);
        }}
      >
        {children}
      </TooltipPrimitive>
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
    <TooltipTriggerPrimitive
      render={renderPart("button", { asChild, children }, () => ({
        "data-state": context?.open ? (context.instant ? "instant-open" : "delayed-open") : "closed",
      }))}
      onFocus={(event) => {
        onFocus?.(event);
        if (context) context.blockFocus.current = event.defaultPrevented;
      }}
      {...props}
    >
      {asChild ? undefined : children}
    </TooltipTriggerPrimitive>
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
  avoidCollisions: _avoidCollisions,
  forceMount: _forceMount,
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
  const context = React.useContext(TooltipContext);
  // UI SDK keeps a closed tooltip in the page; in place it would be a sibling of the trigger and
  // shift `:last-child` and `space-*` layouts, so it lives in the body, as Radix's portal does.
  const [container, setContainer] = React.useState<HTMLElement | null>(null);
  React.useEffect(() => setContainer(document.body), []);
  if (!container) return null;
  return (
    <TooltipContentPrimitive
      container={container}
      side={side}
      align={align}
      // Radix adds the arrow's height to the offset.
      sideOffset={sideOffset + 5}
      alignOffset={alignOffset}
      collisionPadding={typeof collisionPadding === "number" ? collisionPadding : undefined}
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
      render={renderPart("div", {}, (s: { instant: boolean }) => ({
        "data-state": context?.open ? (s.instant || context.instant ? "instant-open" : "delayed-open") : "closed",
      }))}
      {...props}
    >
      {children}
      <TooltipArrowPrimitive className={ARROW}>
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
      </TooltipArrowPrimitive>
    </TooltipContentPrimitive>
  );
}

/** Radix's arrow wrapper: on the content's edge facing the trigger, pointing at it. */
const ARROW =
  "data-[side=top]:bottom-0 data-[side=top]:[transform:translateY(100%)] data-[side=right]:left-0 data-[side=right]:origin-top-left data-[side=right]:[transform:translateY(50%)_rotate(90deg)_translateX(-50%)] data-[side=bottom]:top-0 data-[side=bottom]:origin-top data-[side=bottom]:[transform:rotate(180deg)] data-[side=left]:right-0 data-[side=left]:origin-top-right data-[side=left]:[transform:translateY(50%)_rotate(-90deg)_translateX(50%)]";

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
