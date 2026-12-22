"use client";

/**
 * Popover — floating content anchored to a trigger.
 * Parts: Popover, PopoverTrigger, PopoverAnchor, PopoverContent (`align`, `sideOffset`), PopoverHeader, PopoverTitle, PopoverDescription.
 *
 * UI SDK twin of `popover.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state`, `--radix-popover-*` variables and content handlers
 * (`onOpenAutoFocus`, `onCloseAutoFocus`, `onEscapeKeyDown`, `onInteractOutside`,
 * `onPointerDownOutside`) are kept, so code written for Radix works unchanged.
 */
import {
  PopoverContent as PopoverContentPrimitive,
  Popover as PopoverPrimitive,
  PopoverTrigger as PopoverTriggerPrimitive,
} from "@ui-sdk/react/popover";
import * as React from "react";

import { floatingMotion, floatingSurface, useNamedByTitle, useTitleId } from "@/registry/base/lib/overlay";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";
/** What Radix passes to `onInteractOutside` and `onEscapeKeyDown`: the outside target, cancellable. */
type DismissEvent = Event & { target: EventTarget | null };
interface DismissHandlers {
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onInteractOutside?: (event: DismissEvent) => void;
  onPointerDownOutside?: (event: DismissEvent) => void;
}

const PopoverContext = React.createContext<{
  open: boolean;
  anchor: React.RefObject<HTMLElement | null>;
  trigger: React.RefObject<HTMLElement | null>;
  hasAnchor: boolean;
  setHasAnchor: (has: boolean) => void;
  dismiss: React.RefObject<DismissHandlers>;
} | null>(null);

/** A cancellable stand-in for Radix's custom events: `preventDefault()` keeps the popover open. */
function dismissEvent(source: Event | undefined): DismissEvent {
  let prevented = false;
  return {
    target: source?.target ?? null,
    detail: { originalEvent: source },
    get defaultPrevented() {
      return prevented;
    },
    preventDefault() {
      prevented = true;
    },
  } as unknown as DismissEvent;
}

const TABBABLE = "a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex]:not([tabindex='-1'])";

/** Radix's focus contract: the handler runs, and focus moves unless it called `preventDefault()`. */
function autoFocus(handler: ((event: Event) => void) | undefined, target: () => HTMLElement | null | undefined) {
  const event = new Event("bibz.focus", { cancelable: true });
  handler?.(event);
  if (!event.defaultPrevented) target()?.focus({ preventScroll: true });
}

function Popover({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  modal,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  children?: React.ReactNode;
}) {
  const anchor = React.useRef<HTMLElement | null>(null);
  const trigger = React.useRef<HTMLElement | null>(null);
  const dismiss = React.useRef<DismissHandlers>({});
  const [hasAnchor, setHasAnchor] = React.useState(false);
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const context = React.useMemo(() => ({ open, anchor, trigger, hasAnchor, setHasAnchor, dismiss }), [open, hasAnchor]);
  return (
    <PopoverContext.Provider value={context}>
      <PopoverPrimitive
        open={open}
        modal={modal}
        onOpenChange={(next, details) => {
          if (!next) {
            const { onEscapeKeyDown, onInteractOutside, onPointerDownOutside } = dismiss.current;
            if (details.reason === "escape-key" && onEscapeKeyDown) {
              onEscapeKeyDown(details.event as KeyboardEvent);
              if ((details.event as KeyboardEvent).defaultPrevented) return details.cancel();
            }
            if (details.reason === "outside-press" || details.reason === "focus-out") {
              const event = dismissEvent(details.event as Event | undefined);
              if (details.reason === "outside-press") onPointerDownOutside?.(event);
              onInteractOutside?.(event);
              if (event.defaultPrevented) return details.cancel();
            }
          }
          setUncontrolled(next);
          onOpenChange?.(next);
        }}
      >
        {children}
      </PopoverPrimitive>
    </PopoverContext.Provider>
  );
}

function PopoverTrigger({ asChild, children, ref, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const context = React.useContext(PopoverContext);
  const setRef = (node: HTMLButtonElement | null) => {
    if (context) context.trigger.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
  return (
    <PopoverTriggerPrimitive
      ref={setRef}
      render={renderPart("button", { asChild, children }, () => openState({ open: context?.open }))}
      {...props}
    >
      {asChild ? undefined : children}
    </PopoverTriggerPrimitive>
  );
}

function PopoverContent({
  className,
  style,
  align = "center",
  side = "bottom",
  sideOffset = 4,
  alignOffset = 0,
  collisionPadding = 8,
  avoidCollisions: _avoidCollisions,
  forceMount,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onInteractOutside,
  onPointerDownOutside,
  effect,
  ref,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "onPointerDownOutside"> & {
  align?: Align;
  side?: Side;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  avoidCollisions?: boolean;
  forceMount?: true;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  /** Material surface effect modifier. */
  effect?: EffectProp;
} & DismissHandlers) {
  const context = React.useContext(PopoverContext);
  if (context) context.dismiss.current = { onEscapeKeyDown, onInteractOutside, onPointerDownOutside };
  const content = React.useRef<HTMLDivElement | null>(null);
  const open = context?.open ?? false;
  const handlers = React.useRef({ onOpenAutoFocus, onCloseAutoFocus });
  handlers.current = { onOpenAutoFocus, onCloseAutoFocus };
  const ownsFocus = Boolean(onOpenAutoFocus || onCloseAutoFocus);
  const wasOpen = React.useRef(open);
  React.useEffect(() => {
    if (!ownsFocus || open === wasOpen.current) return;
    wasOpen.current = open;
    if (open)
      autoFocus(
        handlers.current.onOpenAutoFocus,
        () => content.current?.querySelector<HTMLElement>(TABBABLE) ?? content.current,
      );
    else autoFocus(handlers.current.onCloseAutoFocus, () => context?.trigger.current);
  }, [open, ownsFocus, context]);
  const setRef = (node: HTMLDivElement | null) => {
    content.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
  const named = useNamedByTitle({ "aria-label": props["aria-label"], children });
  return (
    <PopoverContentPrimitive
      ref={setRef}
      data-fx-surface=""
      side={side}
      align={align}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      collisionPadding={collisionPadding}
      keepMounted={forceMount}
      initialFocus={ownsFocus ? "none" : undefined}
      finalFocus={ownsFocus ? "none" : undefined}
      anchor={
        context?.hasAnchor
          ? { getBoundingClientRect: () => context.anchor.current?.getBoundingClientRect() ?? new DOMRect() }
          : undefined
      }
      {...effectProps(effect)}
      className={cn(
        floatingSurface,
        floatingMotion,
        "max-h-(--radix-popover-content-available-height) w-72 origin-(--radix-popover-content-transform-origin) overflow-y-auto overscroll-contain p-4",
        effectClass(effect),
        className,
      )}
      style={
        {
          "--radix-popover-content-transform-origin": "var(--transform-origin)",
          "--radix-popover-content-available-height": "var(--available-height)",
          "--radix-popover-trigger-width": "var(--anchor-width)",
          "--radix-popper-anchor-width": "var(--anchor-width)",
          ...style,
        } as React.CSSProperties
      }
      // Our own open state, not UI SDK's: it must flip before UI SDK starts waiting for the exit animation.
      render={renderPart("div", {}, () => ({
        ...openState({ open }),
        // UI SDK writes its own `data-slot`; a caller's (Tour's `tour`) wins, as on Radix.
        "data-slot": (props as { "data-slot"?: string })["data-slot"] ?? "popover-content",
      }))}
      {...named}
      {...props}
    />
  );
}

function PopoverAnchor({ asChild, children, ref, ...props }: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const context = React.useContext(PopoverContext);
  const setHasAnchor = context?.setHasAnchor;
  React.useLayoutEffect(() => {
    setHasAnchor?.(true);
    return () => setHasAnchor?.(false);
  }, [setHasAnchor]);
  const setRef = (node: HTMLDivElement | null) => {
    if (context) context.anchor.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
  const Comp = asChild ? Slot : "div";
  return (
    <Comp data-slot="popover-anchor" ref={setRef} {...props}>
      {children}
    </Comp>
  );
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
