"use client";

/**
 * Tooltip — a short label shown on hover or focus.
 * Parts: TooltipProvider, Tooltip, TooltipTrigger, TooltipContent (`side`, `sideOffset`).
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

import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";

/** Radix's default when a tooltip has no `delayDuration` of its own or from a provider. */
const DEFAULT_DELAY = 700;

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
  delayDuration = 0,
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
  sideOffset = 0,
  alignOffset = 0,
  collisionPadding,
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
      sideOffset={sideOffset + 10}
      alignOffset={alignOffset}
      collisionPadding={typeof collisionPadding === "number" ? collisionPadding : undefined}
      data-fx-no-clip=""
      {...effectProps(effect)}
      className={cn(
        "z-50 w-fit origin-(--radix-tooltip-content-transform-origin) animate-in duration-fast ease-enter rounded-(--overlay-radius) bg-inverse px-3 py-1.5 text-xs text-balance text-inverse-foreground [[data-mat-fill]_&]:text-foreground shadow-overlay surface-overlay fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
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
        <svg
          aria-hidden
          width={10}
          height={5}
          viewBox="0 0 30 10"
          preserveAspectRatio="none"
          style={{ display: "block" }}
          className="z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-xs bg-inverse fill-inverse [[data-mat-fill]_&]:opacity-0"
        >
          <polygon points="0,0 30,0 15,10" />
        </svg>
      </TooltipArrowPrimitive>
    </TooltipContentPrimitive>
  );
}

/** Radix's arrow wrapper: on the content's edge facing the trigger, pointing at it. */
const ARROW =
  "data-[side=top]:bottom-0 data-[side=top]:[transform:translateY(100%)] data-[side=right]:left-0 data-[side=right]:origin-top-left data-[side=right]:[transform:translateY(50%)_rotate(90deg)_translateX(-50%)] data-[side=bottom]:top-0 data-[side=bottom]:origin-top data-[side=bottom]:[transform:rotate(180deg)] data-[side=left]:right-0 data-[side=left]:origin-top-right data-[side=left]:[transform:translateY(50%)_rotate(-90deg)_translateX(50%)]";

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
