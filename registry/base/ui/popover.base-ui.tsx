"use client";

/**
 * Popover — floating content anchored to a trigger.
 * Parts: Popover, PopoverTrigger, PopoverAnchor, PopoverContent (`align`, `sideOffset`), PopoverHeader, PopoverTitle, PopoverDescription.
 *
 * Base UI twin of `popover.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state`, `--radix-popover-*` variables and content handlers
 * (`onOpenAutoFocus`, `onCloseAutoFocus`, `onEscapeKeyDown`, `onInteractOutside`,
 * `onPointerDownOutside`) are kept, so code written for Radix works unchanged.
 */
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import * as React from "react";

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
  anchor: React.RefObject<HTMLElement | null>;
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

/** Runs a Radix-style focus handler; `preventDefault()` in it means "leave focus alone". */
function focusHandler(handler: ((event: Event) => void) | undefined) {
  if (!handler) return undefined;
  return () => {
    const event = new Event("bibz.focus", { cancelable: true });
    handler(event);
    return !event.defaultPrevented;
  };
}

function Popover({
  open,
  defaultOpen,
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
  const dismiss = React.useRef<DismissHandlers>({});
  const [hasAnchor, setHasAnchor] = React.useState(false);
  const context = React.useMemo(() => ({ anchor, hasAnchor, setHasAnchor, dismiss }), [hasAnchor]);
  return (
    <PopoverContext.Provider value={context}>
      <PopoverPrimitive.Root
        data-slot="popover"
        open={open}
        defaultOpen={defaultOpen}
        modal={modal}
        onOpenChange={(next, details) => {
          if (!next) {
            const { onEscapeKeyDown, onInteractOutside, onPointerDownOutside } = dismiss.current;
            if (details.reason === "escape-key" && onEscapeKeyDown) {
              onEscapeKeyDown(details.event as KeyboardEvent);
              if ((details.event as KeyboardEvent).defaultPrevented) return details.cancel();
            }
            if (details.reason === "outside-press" || details.reason === "focus-out") {
              const event = dismissEvent(details.event);
              if (details.reason === "outside-press") onPointerDownOutside?.(event);
              onInteractOutside?.(event);
              if (event.defaultPrevented) return details.cancel();
            }
          }
          onOpenChange?.(next);
        }}
      >
        {children}
      </PopoverPrimitive.Root>
    </PopoverContext.Provider>
  );
}

function PopoverTrigger({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <PopoverPrimitive.Trigger
      data-slot="popover-trigger"
      render={renderPart("button", { asChild, children }, openState)}
      {...props}
    >
      {asChild ? undefined : children}
    </PopoverPrimitive.Trigger>
  );
}

function PopoverContent({
  className,
  style,
  align = "center",
  side = "bottom",
  sideOffset = 4,
  alignOffset = 0,
  collisionPadding,
  avoidCollisions = true,
  forceMount,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onInteractOutside,
  onPointerDownOutside,
  effect,
  ...props
}: Omit<React.ComponentProps<"div">, "onPointerDownOutside"> & {
  align?: Align;
  side?: Side;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number | Partial<Record<Side, number>>;
  avoidCollisions?: boolean;
  forceMount?: true;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  /** Material surface effect modifier. */
  effect?: EffectProp;
} & DismissHandlers) {
  const context = React.useContext(PopoverContext);
  if (context) context.dismiss.current = { onEscapeKeyDown, onInteractOutside, onPointerDownOutside };
  return (
    <PopoverPrimitive.Portal keepMounted={forceMount}>
      <PopoverPrimitive.Positioner
        className="z-50"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionAvoidance={avoidCollisions ? undefined : { side: "none", align: "none" }}
        anchor={context?.hasAnchor ? context.anchor : undefined}
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          data-fx-surface=""
          initialFocus={focusHandler(onOpenAutoFocus)}
          finalFocus={focusHandler(onCloseAutoFocus)}
          {...effectProps(effect)}
          className={cn(
            "z-50 w-72 max-w-[calc(100vw-1rem)] origin-(--radix-popover-content-transform-origin) rounded-(--overlay-radius) border bg-popover p-4 text-popover-foreground shadow-(--overlay-shadow) surface-overlay outline-hidden data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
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
          render={renderPart("div", {}, openState)}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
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

function PopoverTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <div data-slot="popover-title" className={cn("font-medium", className)} {...props} />;
}

function PopoverDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="popover-description" className={cn("text-muted-foreground", className)} {...props} />;
}

export { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger };
