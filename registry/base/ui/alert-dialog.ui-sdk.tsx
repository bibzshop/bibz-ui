"use client";

/**
 * AlertDialog — a modal that asks to confirm or cancel an action.
 * Parts: AlertDialog, Trigger, Content (`size` default | sm), Header, Media, Title, Description, Footer, Action, Cancel.
 *
 * UI SDK twin of `alert-dialog.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state`, its focus on Cancel at open and the content handlers
 * (`onOpenAutoFocus`, `onCloseAutoFocus`, `onEscapeKeyDown`) are kept. The content opens
 * in the browser's top layer, rendered into the body; `AlertDialogPortal` only groups its children.
 * On UI SDK's Dialog: its AlertDialog is always modal, so it cannot live in a `container`.
 */
import {
  DialogBackdrop as AlertDialogBackdropPrimitive,
  DialogClose as AlertDialogClosePrimitive,
  DialogContent as AlertDialogContentPrimitive,
  DialogDescription as AlertDialogDescriptionPrimitive,
  Dialog as AlertDialogPrimitive,
  DialogTitle as AlertDialogTitlePrimitive,
  DialogTrigger as AlertDialogTriggerPrimitive,
} from "@ui-sdk/react/dialog";
import * as React from "react";
import { ContainerContext, ContainerPortal, containedPanel, modalPanel, modalScrim } from "@/registry/base/lib/overlay";
import { Button } from "@/registry/base/ui/button";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const AlertDialogContext = React.createContext<{
  open: boolean;
  trigger: React.RefObject<HTMLElement | null>;
  cancel: React.RefObject<HTMLElement | null>;
  onEscapeKeyDown: React.RefObject<((event: KeyboardEvent) => void) | undefined>;
} | null>(null);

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

function AlertDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  container,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Keeps it inside this `relative` element instead of the window; the page around stays usable. */
  container?: HTMLElement | null;
  children?: React.ReactNode;
}) {
  const trigger = React.useRef<HTMLElement | null>(null);
  const cancel = React.useRef<HTMLElement | null>(null);
  const onEscapeKeyDown = React.useRef<((event: KeyboardEvent) => void) | undefined>(undefined);
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const context = React.useMemo(() => ({ open, trigger, cancel, onEscapeKeyDown }), [open]);
  return (
    <ContainerContext.Provider value={container}>
      <AlertDialogContext.Provider value={context}>
        <AlertDialogPrimitive
          open={open}
          // Into the body, as Radix's portal: nothing of the page around it is inherited.
          container={container || typeof document === "undefined" ? undefined : document.body}
          modal={container === undefined}
          closeOnOutsidePress={false}
          onOpenChange={(next, details) => {
            if (!next && details.reason === "escape-key" && onEscapeKeyDown.current) {
              onEscapeKeyDown.current(details.event as KeyboardEvent);
              if ((details.event as KeyboardEvent).defaultPrevented) return details.cancel();
            }
            setUncontrolled(next);
            onOpenChange?.(next);
          }}
        >
          {children}
        </AlertDialogPrimitive>
      </AlertDialogContext.Provider>
    </ContainerContext.Provider>
  );
}

function AlertDialogTrigger({
  asChild,
  children,
  "data-slot": slot = "alert-dialog-trigger",
  ref,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean; "data-slot"?: string }) {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogTriggerPrimitive
      ref={(node: HTMLButtonElement | null) => setRefs(node, ref, context?.trigger)}
      render={renderPart("button", { asChild, children }, (s: { open: boolean }) => ({
        "data-slot": slot,
        "data-state": state(s),
      }))}
      {...props}
    >
      {asChild ? undefined : children}
    </AlertDialogTriggerPrimitive>
  );
}

function AlertDialogPortal({
  children,
}: {
  children?: React.ReactNode;
  container?: Element | null;
  forceMount?: true;
}) {
  return <ContainerPortal>{children}</ContainerPortal>;
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<"div">) {
  const contained = React.useContext(ContainerContext);
  return (
    <AlertDialogBackdropPrimitive
      className={cn(
        modalScrim,
        // The scrim stays mounted until the panel has left: it holds its faded-out end.
        "data-[state=closed]:fill-mode-forwards",
        contained && "absolute",
        className,
      )}
      render={renderPart("div", {}, (s: { open: boolean }) => ({
        "data-slot": "alert-dialog-overlay",
        "data-state": state(s),
      }))}
      {...props}
    />
  );
}

function AlertDialogContent({
  className,
  size = "default",
  effect,
  forceMount,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  "data-slot": slot = "alert-dialog-content",
  ref,
  ...props
}: React.ComponentProps<"div"> & {
  size?: "default" | "sm";
  /** Material surface effect modifier. */
  effect?: EffectProp;
  forceMount?: true;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  "data-slot"?: string;
}) {
  const context = React.useContext(AlertDialogContext);
  if (context) context.onEscapeKeyDown.current = onEscapeKeyDown;
  const contained = React.useContext(ContainerContext);
  const content = React.useRef<HTMLDivElement | null>(null);
  const open = context?.open ?? false;
  const handlers = React.useRef({ onOpenAutoFocus, onCloseAutoFocus });
  handlers.current = { onOpenAutoFocus, onCloseAutoFocus };
  // Starts closed, so a dialog mounted open (a confirm host) still takes focus.
  const wasOpen = React.useRef(false);
  const opener = React.useRef<Element | null>(null);
  // Radix's contract: the handler runs, then focus goes to Cancel (or the first
  // tabbable) at open and back to the trigger at close, unless it was prevented.
  React.useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    if (open) {
      opener.current = document.activeElement;
      autoFocus(
        handlers.current.onOpenAutoFocus,
        () =>
          context?.cancel.current ??
          content.current?.querySelector<HTMLElement>(
            "a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex]:not([tabindex='-1'])",
          ) ??
          content.current,
      );
    } else if (handlers.current.onCloseAutoFocus)
      autoFocus(
        handlers.current.onCloseAutoFocus,
        () => context?.trigger.current ?? (opener.current as HTMLElement | null),
      );
  }, [open, context]);
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogContentPrimitive
        ref={(node: HTMLDivElement | null) => setRefs(node, ref, content)}
        data-size={size}
        data-fx-surface=""
        // Out of the top layer, or no frame could hold it.
        inline={contained ? true : undefined}
        keepMounted={forceMount}
        initialFocus="none"
        finalFocus={onCloseAutoFocus ? "none" : undefined}
        {...effectProps(effect)}
        className={cn(
          modalPanel,
          contained && containedPanel,
          "group/alert-dialog-content grid gap-5 p-6 max-sm:p-5 data-[size=default]:max-sm:top-auto data-[size=default]:max-sm:bottom-[max(0.5rem,env(safe-area-inset-bottom))] data-[size=default]:max-sm:max-w-[calc(100%-1rem)] data-[size=default]:max-sm:translate-y-0 data-[size=default]:sm:max-w-lg data-[size=sm]:max-w-xs",
          effectClass(effect),
          className,
        )}
        render={renderPart("div", {}, (s: { open: boolean }) => ({
          role: "alertdialog",
          "data-slot": slot,
          "data-state": state(s),
        }))}
        {...props}
      />
    </AlertDialogPortal>
  );
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        "grid gap-1.5 group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-cols-[auto_1fr] group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:gap-x-4 group-data-[size=sm]/alert-dialog-content:justify-items-center group-data-[size=sm]/alert-dialog-content:text-center",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <AlertDialogTitlePrimitive
      data-slot="alert-dialog-title"
      className={cn(
        "type-display text-lg leading-snug font-heading text-balance group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <AlertDialogDescriptionPrimitive
      data-slot="alert-dialog-description"
      className={cn("text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

function AlertDialogMedia({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-(--nav-radius) bg-muted group-data-[size=default]/alert-dialog-content:row-span-2 group-data-[size=sm]/alert-dialog-content:mb-1.5 *:[svg:not([class*='size-'])]:size-5",
        className,
      )}
      {...props}
    />
  );
}

type ButtonPartProps = Omit<React.ComponentProps<"button">, "value"> & {
  asChild?: boolean;
  "data-slot"?: string;
} & Pick<React.ComponentProps<typeof Button>, "variant" | "size">;

/** A Close part drawn as our Button, with our `data-slot` back over UI SDK's `alert-dialog-close`. */
function closeButton(slot: string, { variant, size, asChild, children }: ButtonPartProps) {
  return renderPart(
    "button",
    {
      asChild: true,
      children: (
        <Button variant={variant} size={size} asChild={asChild}>
          {children}
        </Button>
      ),
    },
    () => ({ "data-slot": slot }),
  );
}

function AlertDialogAction({
  className,
  variant = "default",
  size = "default",
  asChild,
  children,
  "data-slot": slot = "alert-dialog-action",
  ...props
}: ButtonPartProps) {
  return (
    <AlertDialogClosePrimitive
      render={closeButton(slot, { variant, size, asChild, children })}
      className={cn(className)}
      {...props}
    />
  );
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  asChild,
  children,
  "data-slot": slot = "alert-dialog-cancel",
  ref,
  ...props
}: ButtonPartProps) {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogClosePrimitive
      ref={(node: HTMLButtonElement | null) => setRefs(node, ref, context?.cancel)}
      render={closeButton(slot, { variant, size, asChild, children })}
      className={cn(className)}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
};
