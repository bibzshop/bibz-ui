"use client";

/**
 * Sheet — a dialog that slides in from an edge.
 * Parts: Sheet, Trigger, Content (`side`), Header, Body (scrolls between the two), Footer, Title, Description, Close.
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
import {
  ContainerContext,
  ContainerPortal,
  containedEdge,
  ModalBody,
  modalClose,
  modalScrim,
  sheetPanel,
  sheetSide,
} from "@/registry/base/lib/overlay";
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
      <SheetContext.Provider value={context}>
        <SheetPrimitive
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
        </SheetPrimitive>
      </SheetContext.Provider>
    </ContainerContext.Provider>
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
    <ContainerPortal>
      <SheetBackdropPrimitive
        className={cn(
          modalScrim,
          // The scrim stays mounted until the panel has left: it holds its faded-out end.
          "data-[state=closed]:fill-mode-forwards",
          contained && "absolute",
        )}
        render={renderPart("div", {}, (s: { open: boolean }) => ({
          "data-slot": "sheet-overlay",
          "data-state": state(s),
        }))}
      />
      <SheetContentPrimitive
        ref={(node: HTMLDivElement | null) => setRefs(node, ref, content)}
        data-fx-surface=""
        // Out of the top layer, or no frame could hold it.
        inline={contained ? true : undefined}
        keepMounted={forceMount}
        initialFocus={ownsFocus ? "none" : undefined}
        finalFocus={ownsFocus ? "none" : undefined}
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
        render={renderPart("div", {}, (s: { open: boolean }) => ({ "data-slot": slot, "data-state": state(s) }))}
        data-side={side}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetClosePrimitive
            className={cn(modalClose, "top-[1.0625rem] right-3.5")}
            render={renderPart("button", {}, () => ({ "data-slot": undefined }))}
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </SheetClosePrimitive>
        )}
      </SheetContentPrimitive>
    </ContainerPortal>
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
    <SheetTitlePrimitive
      className={cn("type-display pr-8 text-base leading-snug font-heading text-balance text-foreground", className)}
      render={renderPart("h2", {}, () => ({ "data-slot": "sheet-title" }))}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <SheetDescriptionPrimitive
      className={cn("text-sm text-pretty text-muted-foreground", className)}
      render={renderPart("p", {}, () => ({ "data-slot": "sheet-description" }))}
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
