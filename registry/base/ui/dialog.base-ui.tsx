"use client";

/**
 * Dialog — a modal window.
 * Parts: Dialog, Trigger, Content (`showCloseButton`), Header, Body (scrolls between the two), Footer, Title, Description, Close.
 *
 * Base UI twin of `dialog.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state` and content handlers (`onOpenAutoFocus`, `onCloseAutoFocus`,
 * `onEscapeKeyDown`, `onInteractOutside`, `onPointerDownOutside`) are kept.
 */
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import * as React from "react";
import {
  ContainerContext,
  containedPanel,
  ModalBody,
  modalClose,
  modalPanel,
  modalScrim,
} from "@/registry/base/lib/overlay";
import { Button } from "@/registry/base/ui/button";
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

/** A cancellable stand-in for Radix's custom events: `preventDefault()` keeps the dialog open. */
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

function Dialog({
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
        <DialogPrimitive.Root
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
        </DialogPrimitive.Root>
      </DismissContext.Provider>
    </ContainerContext.Provider>
  );
}

function DialogTrigger({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <DialogPrimitive.Trigger
      data-slot="dialog-trigger"
      nativeButton={nativeButton(asChild, children)}
      render={renderPart("button", { asChild, children }, openState)}
      {...props}
    >
      {asChild ? undefined : children}
    </DialogPrimitive.Trigger>
  );
}

function DialogPortal({
  forceMount,
  ...props
}: {
  children?: React.ReactNode;
  container?: HTMLElement | null;
  forceMount?: true;
}) {
  const container = React.useContext(ContainerContext);
  return <DialogPrimitive.Portal keepMounted={forceMount} container={container} {...props} />;
}

function DialogClose({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <DialogPrimitive.Close
      data-slot="dialog-close"
      nativeButton={nativeButton(asChild, children)}
      render={renderPart("button", { asChild, children })}
      {...props}
    >
      {asChild ? undefined : children}
    </DialogPrimitive.Close>
  );
}

function DialogOverlay({ className, ...props }: React.ComponentProps<"div">) {
  const contained = React.useContext(ContainerContext);
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        modalScrim,
        // The scrim stays mounted until the panel has left: it holds its faded-out end.
        "data-[state=closed]:fill-mode-forwards",
        contained && "absolute",
        className,
      )}
      render={renderPart("div", {}, openState)}
      {...props}
    />
  );
}

function DialogContent({
  className,
  overlayClassName,
  children,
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
  showCloseButton?: boolean;
  /** Restyle the scrim — a panel-shaped dialog wants a lighter one than a modal. */
  overlayClassName?: string;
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
    <DialogPortal forceMount={forceMount}>
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        data-fx-surface=""
        initialFocus={focusHandler(onOpenAutoFocus)}
        finalFocus={focusHandler(onCloseAutoFocus)}
        {...effectProps(effect)}
        className={cn(
          // Override the width with `sm:max-w-*`, not `max-w-*`: the responsive class wins.
          // Too tall for the window, the panel scrolls; with a DialogBody only the body does.
          modalPanel,
          contained && containedPanel,
          "grid gap-5 p-(--dialog-pad) [--dialog-pad:1.5rem] max-sm:[--dialog-pad:1.25rem] has-data-[slot=dialog-body]:flex has-data-[slot=dialog-body]:flex-col has-data-[slot=dialog-body]:overflow-hidden sm:max-w-lg",
          // On a phone it rests above the bottom edge, under the thumb.
          "max-sm:top-auto max-sm:bottom-[max(0.5rem,env(safe-area-inset-bottom))] max-sm:max-w-[calc(100%-1rem)] max-sm:translate-y-0",
          effectClass(effect),
          className,
        )}
        render={renderPart("div", {}, openState)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className={cn(modalClose, "top-[calc(var(--dialog-pad)-2px)] right-[calc(var(--dialog-pad)-6px)]")}
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn("flex flex-col gap-1.5", className)} {...props} />;
}

function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <ModalBody data-slot="dialog-body" className={cn("-mx-(--dialog-pad) px-(--dialog-pad)", className)} {...props} />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-end", className)}
      {...props}
    >
      {children}
      {showCloseButton && <DialogPrimitive.Close render={<Button variant="outline" />}>Close</DialogPrimitive.Close>}
    </div>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("type-display pr-8 text-lg leading-snug font-heading text-balance", className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
