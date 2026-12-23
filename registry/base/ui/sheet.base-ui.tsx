"use client";

/**
 * Sheet — a dialog that slides in from an edge.
 * Parts: Sheet, Trigger, Content (`side`), Header, Body (scrolls between the two), Footer, Title, Description, Close.
 *
 * Base UI twin of `sheet.tsx` (docs/primitives.md), on Base UI's Dialog: same parts,
 * props and classes. Radix's `data-state` and content handlers (`onOpenAutoFocus`,
 * `onCloseAutoFocus`, `onEscapeKeyDown`, `onInteractOutside`, `onPointerDownOutside`) are kept.
 */
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import * as React from "react";
import {
  ContainerContext,
  containedEdge,
  ModalBody,
  modalClose,
  modalScrim,
  sheetPanel,
  sheetSide,
} from "@/registry/base/lib/overlay";
import { XIcon } from "@/registry/core/lib/icons";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** What Radix passes to `onInteractOutside` and `onEscapeKeyDown`: the outside target, cancellable. */
type DismissEvent = Event & { target: EventTarget | null };
interface DismissHandlers {
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onInteractOutside?: (event: DismissEvent) => void;
  onPointerDownOutside?: (event: DismissEvent) => void;
}

const DismissContext = React.createContext<React.RefObject<DismissHandlers> | null>(null);

/** A cancellable stand-in for Radix's custom events: `preventDefault()` keeps the sheet open. */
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

/** A Base UI button part renders a native button unless `asChild` puts it on another tag. */
const nativeButton = (asChild: boolean | undefined, children: React.ReactNode) =>
  !asChild || !React.isValidElement(children) || typeof children.type !== "string" || children.type === "button";

function Sheet({
  open,
  defaultOpen,
  onOpenChange,
  container,
  modal = container === undefined,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  /** Keeps it inside this `relative` element instead of the window; the page around stays usable. */
  container?: HTMLElement | null;
  children?: React.ReactNode;
}) {
  const dismiss = React.useRef<DismissHandlers>({});
  return (
    <ContainerContext.Provider value={container}>
      <DismissContext.Provider value={dismiss}>
        <SheetPrimitive.Root
          open={open}
          defaultOpen={defaultOpen}
          modal={modal}
          onOpenChange={(next, details) => {
            if (!next) {
              const { onEscapeKeyDown, onInteractOutside, onPointerDownOutside } = dismiss.current;
              if (details.reason === "escape-key" && onEscapeKeyDown) {
                onEscapeKeyDown(details.event);
                if (details.event.defaultPrevented) return details.cancel();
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
        </SheetPrimitive.Root>
      </DismissContext.Provider>
    </ContainerContext.Provider>
  );
}

function SheetTrigger({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <SheetPrimitive.Trigger
      data-slot="sheet-trigger"
      nativeButton={nativeButton(asChild, children)}
      render={renderPart("button", { asChild, children }, openState)}
      {...props}
    >
      {asChild ? undefined : children}
    </SheetPrimitive.Trigger>
  );
}

function SheetClose({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <SheetPrimitive.Close
      data-slot="sheet-close"
      nativeButton={nativeButton(asChild, children)}
      render={renderPart("button", { asChild, children })}
      {...props}
    >
      {asChild ? undefined : children}
    </SheetPrimitive.Close>
  );
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  effect,
  forceMount,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onInteractOutside,
  onPointerDownOutside,
  ...props
}: Omit<React.ComponentProps<"div">, "onPointerDownOutside"> & {
  side?: "top" | "right" | "bottom" | "left";
  showCloseButton?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  forceMount?: true;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
} & DismissHandlers) {
  const dismiss = React.useContext(DismissContext);
  if (dismiss) dismiss.current = { onEscapeKeyDown, onInteractOutside, onPointerDownOutside };
  const contained = React.useContext(ContainerContext);
  return (
    <SheetPrimitive.Portal keepMounted={forceMount} container={contained}>
      <SheetPrimitive.Backdrop
        data-slot="sheet-overlay"
        className={cn(
          modalScrim,
          // The scrim stays mounted until the panel has left: it holds its faded-out end.
          "data-[state=closed]:fill-mode-forwards",
          contained && "absolute",
        )}
        render={renderPart("div", {}, openState)}
      />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        data-fx-surface=""
        initialFocus={focusHandler(onOpenAutoFocus)}
        finalFocus={focusHandler(onCloseAutoFocus)}
        {...effectProps(effect)}
        className={cn(
          sheetPanel,
          sheetSide[side],
          side === "bottom" && "rounded-t-(--overlay-radius)",
          side === "top" && "rounded-b-(--overlay-radius)",
          (side === "left" || side === "right") && "w-[calc(100%-3rem)]",
          contained && containedEdge,
          effectClass(effect),
          className,
        )}
        render={renderPart("div", {}, openState)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close className={cn(modalClose, "top-[1.0625rem] right-3.5")}>
            <XIcon />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("flex shrink-0 flex-col gap-1 p-5", className)} {...props} />;
}

function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <ModalBody data-slot="sheet-body" className={cn("px-5 py-1", className)} {...props} />;
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="sheet-footer" className={cn("mt-auto flex shrink-0 flex-col gap-2 p-5", className)} {...props} />
  );
}

function SheetTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("type-display pr-8 text-base leading-snug font-heading text-balance text-foreground", className)}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
};
