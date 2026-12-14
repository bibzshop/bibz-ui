"use client";

/**
 * Sheet — a dialog that slides in from an edge.
 * Parts: Sheet, Trigger, Content (`side`), Header, Footer, Title, Description, Close.
 *
 * Base UI twin of `sheet.tsx` (docs/primitives.md), on Base UI's Dialog: same parts,
 * props and classes. Radix's `data-state` and content handlers (`onOpenAutoFocus`,
 * `onCloseAutoFocus`, `onEscapeKeyDown`, `onInteractOutside`, `onPointerDownOutside`) are kept.
 */
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import * as React from "react";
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
  modal,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  children?: React.ReactNode;
}) {
  const dismiss = React.useRef<DismissHandlers>({});
  return (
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
  return (
    <SheetPrimitive.Portal keepMounted={forceMount}>
      <SheetPrimitive.Backdrop
        data-slot="sheet-overlay"
        className={cn(
          "fixed inset-0 z-50 bg-scrim surface-scrim data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0",
          // The scrim stays mounted until the panel has left: it holds its faded-out end.
          "data-[state=closed]:fill-mode-forwards",
        )}
        render={renderPart("div", {}, openState)}
      />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-fx-surface=""
        initialFocus={focusHandler(onOpenAutoFocus)}
        finalFocus={focusHandler(onCloseAutoFocus)}
        {...effectProps(effect)}
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-surface-floating shadow-floating surface-floating transition ease-emphasized data-[state=closed]:animate-out data-[state=closed]:duration-slow data-[state=closed]:ease-exit data-[state=open]:animate-in data-[state=open]:duration-slower data-[state=open]:ease-emphasized",
          side === "right" &&
            "inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm",
          side === "left" &&
            "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
          side === "top" &&
            "inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
          side === "bottom" &&
            "inset-x-0 bottom-0 h-auto border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
          effectClass(effect),
          className,
        )}
        render={renderPart("div", {}, openState)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close className="absolute top-3 right-3 grid size-7 cursor-pointer place-items-center rounded-md opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden disabled:pointer-events-none data-[state=open]:bg-secondary">
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("flex flex-col gap-1.5 p-4", className)} {...props} />;
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-footer" className={cn("mt-auto flex flex-col gap-2 p-4", className)} {...props} />;
}

function SheetTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("type-display font-heading text-foreground", className)}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger };
