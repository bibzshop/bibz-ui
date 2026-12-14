"use client";

/**
 * Sheet — a dialog that slides in from an edge.
 * Parts: Sheet, Trigger, Content (`side`), Header, Footer, Title, Description, Close.
 *
 * UI SDK twin of `sheet.tsx` (docs/primitives.md), on UI SDK's Dialog: same parts,
 * props, classes and `sheet-*` slots. Radix's `data-state` and content handlers
 * (`onOpenAutoFocus`, `onCloseAutoFocus`, `onEscapeKeyDown`, `onInteractOutside`,
 * `onPointerDownOutside`) are kept. The content opens in the browser's top layer, rendered into the body.
 */
import {
  DialogBackdrop as SheetBackdropPrimitive,
  DialogClose as SheetClosePrimitive,
  DialogContent as SheetContentPrimitive,
  DialogDescription as SheetDescriptionPrimitive,
  Dialog as SheetPrimitive,
  DialogTitle as SheetTitlePrimitive,
  DialogTrigger as SheetTriggerPrimitive,
} from "@ui-sdk/react/dialog";
import * as React from "react";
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

const SheetContext = React.createContext<{
  open: boolean;
  trigger: React.RefObject<HTMLElement | null>;
  dismiss: React.RefObject<DismissHandlers>;
} | null>(null);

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

function Sheet({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  modal = true,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  children?: React.ReactNode;
}) {
  const trigger = React.useRef<HTMLElement | null>(null);
  const dismiss = React.useRef<DismissHandlers>({});
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const context = React.useMemo(() => ({ open, trigger, dismiss }), [open]);
  return (
    <SheetContext.Provider value={context}>
      <SheetPrimitive
        open={open}
        // Into the body, as Radix's portal: nothing of the page around it is inherited.
        container={typeof document === "undefined" ? undefined : document.body}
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
      </SheetPrimitive>
    </SheetContext.Provider>
  );
}

function SheetTrigger({
  asChild,
  children,
  "data-slot": slot = "sheet-trigger",
  ref,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean; "data-slot"?: string }) {
  const context = React.useContext(SheetContext);
  return (
    <SheetTriggerPrimitive
      ref={(node: HTMLButtonElement | null) => setRefs(node, ref, context?.trigger)}
      render={renderPart("button", { asChild, children }, (s: { open: boolean }) => ({
        "data-slot": slot,
        "data-state": state(s),
      }))}
      {...props}
    >
      {asChild ? undefined : children}
    </SheetTriggerPrimitive>
  );
}

function SheetClose({
  asChild,
  children,
  "data-slot": slot = "sheet-close",
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & { asChild?: boolean; "data-slot"?: string }) {
  return (
    <SheetClosePrimitive render={renderPart("button", { asChild, children }, () => ({ "data-slot": slot }))} {...props}>
      {asChild ? undefined : children}
    </SheetClosePrimitive>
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
  "data-slot": slot = "sheet-content",
  ref,
  ...props
}: Omit<React.ComponentProps<"div">, "onPointerDownOutside"> & {
  side?: "top" | "right" | "bottom" | "left";
  showCloseButton?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  forceMount?: true;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  "data-slot"?: string;
} & DismissHandlers) {
  const context = React.useContext(SheetContext);
  if (context) context.dismiss.current = { onEscapeKeyDown, onInteractOutside, onPointerDownOutside };
  const content = React.useRef<HTMLDivElement | null>(null);
  const open = context?.open ?? false;
  const handlers = React.useRef({ onOpenAutoFocus, onCloseAutoFocus });
  handlers.current = { onOpenAutoFocus, onCloseAutoFocus };
  const ownsFocus = Boolean(onOpenAutoFocus || onCloseAutoFocus);
  const wasOpen = React.useRef(false);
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
  return (
    <>
      <SheetBackdropPrimitive
        className={cn(
          "fixed inset-0 z-50 bg-scrim surface-scrim data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0",
          // The scrim stays mounted until the panel has left: it holds its faded-out end.
          "data-[state=closed]:fill-mode-forwards",
        )}
        render={renderPart("div", {}, (s: { open: boolean }) => ({
          "data-slot": "sheet-overlay",
          "data-state": state(s),
        }))}
      />
      <SheetContentPrimitive
        ref={(node: HTMLDivElement | null) => setRefs(node, ref, content)}
        data-fx-surface=""
        keepMounted={forceMount}
        initialFocus={ownsFocus ? "none" : undefined}
        finalFocus={ownsFocus ? "none" : undefined}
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
        render={renderPart("div", {}, (s: { open: boolean }) => ({ "data-slot": slot, "data-state": state(s) }))}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetClosePrimitive
            className="absolute top-3 right-3 grid size-7 cursor-pointer place-items-center rounded-md opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden disabled:pointer-events-none data-[state=open]:bg-secondary"
            render={renderPart("button", {}, () => ({ "data-slot": undefined }))}
          >
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </SheetClosePrimitive>
        )}
      </SheetContentPrimitive>
    </>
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
    <SheetTitlePrimitive
      className={cn("type-display font-heading text-foreground", className)}
      render={renderPart("h2", {}, () => ({ "data-slot": "sheet-title" }))}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <SheetDescriptionPrimitive
      className={cn("text-sm text-muted-foreground", className)}
      render={renderPart("p", {}, () => ({ "data-slot": "sheet-description" }))}
      {...props}
    />
  );
}

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger };
