"use client";

/**
 * Dialog — a modal window.
 * Parts: Dialog, Trigger, Content (`showCloseButton`), Header, Body (scrolls between the two), Footer, Title, Description, Close.
 *
 * UI SDK twin of `dialog.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state` and content handlers (`onOpenAutoFocus`, `onCloseAutoFocus`,
 * `onEscapeKeyDown`, `onInteractOutside`, `onPointerDownOutside`) are kept. The content
 * opens in the browser's top layer, rendered into the body; `DialogPortal` only groups
 * its children.
 */
import {
  DialogBackdrop as DialogBackdropPrimitive,
  DialogClose as DialogClosePrimitive,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  Dialog as DialogPrimitive,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger as DialogTriggerPrimitive,
} from "@ui-sdk/react/dialog";
import * as React from "react";
import {
  ContainerContext,
  ContainerPortal,
  containedPanel,
  ModalBody,
  modalClose,
  modalPanel,
  modalScrim,
} from "@/registry/base/lib/overlay";
import { Button } from "@/registry/base/ui/button";
import { XIcon } from "@/registry/core/lib/icons";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** What Radix passes to `onInteractOutside` and `onEscapeKeyDown`: the outside target, cancellable. */
type DismissEvent = Event & { target: EventTarget | null };
interface DismissHandlers {
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onInteractOutside?: (event: DismissEvent) => void;
  onPointerDownOutside?: (event: DismissEvent) => void;
}

const DialogContext = React.createContext<{
  open: boolean;
  trigger: React.RefObject<HTMLElement | null>;
  dismiss: React.RefObject<DismissHandlers>;
} | null>(null);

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

const TABBABLE = "a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex]:not([tabindex='-1'])";

/** Radix's focus contract: the handler runs, and focus moves unless it called `preventDefault()`. */
function autoFocus(handler: ((event: Event) => void) | undefined, target: () => HTMLElement | null | undefined) {
  const event = new Event("bibz.focus", { cancelable: true });
  handler?.(event);
  if (!event.defaultPrevented) target()?.focus({ preventScroll: true });
}

function setRefs<T>(node: T, ...refs: (React.Ref<T> | undefined)[]) {
  for (const ref of refs) {
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }
}

const state = (s: { open?: boolean }) => (s.open ? "open" : "closed");

function Dialog({
  open: openProp,
  defaultOpen = false,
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
  const trigger = React.useRef<HTMLElement | null>(null);
  const dismiss = React.useRef<DismissHandlers>({});
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const context = React.useMemo(() => ({ open, trigger, dismiss }), [open]);
  return (
    <ContainerContext.Provider value={container}>
      <DialogContext.Provider value={context}>
        <DialogPrimitive
          open={open}
          // Into the body, as Radix's portal: nothing of the page around it is inherited.
          container={container || typeof document === "undefined" ? undefined : document.body}
          modal={modal}
          closeOnOutsidePress
          onOpenChange={(next, details) => {
            if (!next) {
              const { onEscapeKeyDown, onInteractOutside, onPointerDownOutside } = dismiss.current;
              if (details.reason === "escape-key" && onEscapeKeyDown) {
                onEscapeKeyDown(details.event as KeyboardEvent);
                if ((details.event as KeyboardEvent).defaultPrevented) return details.cancel();
              }
              if (details.reason === "outside-press") {
                const event = dismissEvent(details.event as Event | undefined);
                onPointerDownOutside?.(event);
                onInteractOutside?.(event);
                if (event.defaultPrevented) return details.cancel();
              }
            }
            setUncontrolled(next);
            onOpenChange?.(next);
          }}
        >
          {children}
        </DialogPrimitive>
      </DialogContext.Provider>
    </ContainerContext.Provider>
  );
}

function DialogTrigger({
  asChild,
  children,
  "data-slot": slot = "dialog-trigger",
  ref,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean; "data-slot"?: string }) {
  const context = React.useContext(DialogContext);
  return (
    <DialogTriggerPrimitive
      ref={(node: HTMLButtonElement | null) => setRefs(node, ref, context?.trigger)}
      render={renderPart("button", { asChild, children }, (s: { open: boolean }) => ({
        "data-slot": slot,
        "data-state": state(s),
      }))}
      {...props}
    >
      {asChild ? undefined : children}
    </DialogTriggerPrimitive>
  );
}

function DialogPortal({ children }: { children?: React.ReactNode; container?: Element | null; forceMount?: true }) {
  return <ContainerPortal>{children}</ContainerPortal>;
}

function DialogClose({
  asChild,
  children,
  "data-slot": slot = "dialog-close",
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & { asChild?: boolean; "data-slot"?: string }) {
  return (
    <DialogClosePrimitive
      render={renderPart("button", { asChild, children }, () => ({ "data-slot": slot }))}
      {...props}
    >
      {asChild ? undefined : children}
    </DialogClosePrimitive>
  );
}

function DialogOverlay({ className, ...props }: React.ComponentProps<"div">) {
  const contained = React.useContext(ContainerContext);
  return (
    <DialogBackdropPrimitive
      className={cn(
        modalScrim,
        // The scrim stays mounted until the panel has left: it holds its faded-out end.
        "data-[state=closed]:fill-mode-forwards",
        contained && "absolute",
        className,
      )}
      render={renderPart("div", {}, (s: { open: boolean }) => ({
        "data-slot": "dialog-overlay",
        "data-state": state(s),
      }))}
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
  "data-slot": slot = "dialog-content",
  ref,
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
  "data-slot"?: string;
} & DismissHandlers) {
  const context = React.useContext(DialogContext);
  if (context) context.dismiss.current = { onEscapeKeyDown, onInteractOutside, onPointerDownOutside };
  const content = React.useRef<HTMLDivElement | null>(null);
  const open = context?.open ?? false;
  const handlers = React.useRef({ onOpenAutoFocus, onCloseAutoFocus });
  handlers.current = { onOpenAutoFocus, onCloseAutoFocus };
  const ownsFocus = Boolean(onOpenAutoFocus || onCloseAutoFocus);
  const wasOpen = React.useRef(false);
  const opener = React.useRef<Element | null>(null);
  React.useEffect(() => {
    if (!ownsFocus || open === wasOpen.current) return;
    wasOpen.current = open;
    if (open) {
      opener.current = document.activeElement;
      autoFocus(
        handlers.current.onOpenAutoFocus,
        () => content.current?.querySelector<HTMLElement>(TABBABLE) ?? content.current,
      );
    } else
      autoFocus(
        handlers.current.onCloseAutoFocus,
        () => context?.trigger.current ?? (opener.current as HTMLElement | null),
      );
  }, [open, ownsFocus, context]);
  const contained = React.useContext(ContainerContext);
  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      <DialogContentPrimitive
        ref={(node: HTMLDivElement | null) => setRefs(node, ref, content)}
        data-fx-surface=""
        // Out of the top layer, or no frame could hold it.
        inline={contained ? true : undefined}
        keepMounted={forceMount}
        initialFocus={ownsFocus ? "none" : undefined}
        finalFocus={ownsFocus ? "none" : undefined}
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
        render={renderPart("div", {}, (s: { open: boolean }) => ({ "data-slot": slot, "data-state": state(s) }))}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogClosePrimitive
            data-slot="dialog-close"
            className={cn(modalClose, "top-[calc(var(--dialog-pad)-2px)] right-[calc(var(--dialog-pad)-6px)]")}
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogClosePrimitive>
        )}
      </DialogContentPrimitive>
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
      {showCloseButton && (
        <DialogClose asChild>
          <Button variant="outline">Close</Button>
        </DialogClose>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <DialogTitlePrimitive
      data-slot="dialog-title"
      className={cn("type-display pr-8 text-lg leading-snug font-heading text-balance", className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <DialogDescriptionPrimitive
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
