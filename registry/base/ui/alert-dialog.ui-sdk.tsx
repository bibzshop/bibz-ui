"use client";

/**
 * AlertDialog — a modal that asks to confirm or cancel an action.
 * Parts: AlertDialog, Trigger, Content (`size` default | sm), Header, Media, Title, Description, Footer, Action, Cancel.
 *
 * UI SDK twin of `alert-dialog.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state`, its focus on Cancel at open and the content handlers
 * (`onOpenAutoFocus`, `onCloseAutoFocus`, `onEscapeKeyDown`) are kept. The content opens
 * in the browser's top layer, rendered into the body; `AlertDialogPortal` only groups its children.
 */
import {
  AlertDialogBackdrop as AlertDialogBackdropPrimitive,
  AlertDialogClose as AlertDialogClosePrimitive,
  AlertDialogContent as AlertDialogContentPrimitive,
  AlertDialogDescription as AlertDialogDescriptionPrimitive,
  AlertDialog as AlertDialogPrimitive,
  AlertDialogTitle as AlertDialogTitlePrimitive,
  AlertDialogTrigger as AlertDialogTriggerPrimitive,
} from "@ui-sdk/react/alert-dialog";
import * as React from "react";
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
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  const trigger = React.useRef<HTMLElement | null>(null);
  const cancel = React.useRef<HTMLElement | null>(null);
  const onEscapeKeyDown = React.useRef<((event: KeyboardEvent) => void) | undefined>(undefined);
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const context = React.useMemo(() => ({ open, trigger, cancel, onEscapeKeyDown }), [open]);
  return (
    <AlertDialogContext.Provider value={context}>
      <AlertDialogPrimitive
        open={open}
        // Into the body, as Radix's portal: nothing of the page around it is inherited.
        container={typeof document === "undefined" ? undefined : document.body}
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
  return <>{children}</>;
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <AlertDialogBackdropPrimitive
      className={cn(
        "fixed inset-0 z-50 bg-scrim surface-scrim data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0",
        // The scrim stays mounted until the panel has left: it holds its faded-out end.
        "data-[state=closed]:fill-mode-forwards",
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
  const content = React.useRef<HTMLDivElement | null>(null);
  const open = context?.open ?? false;
  const handlers = React.useRef({ onOpenAutoFocus, onCloseAutoFocus });
  handlers.current = { onOpenAutoFocus, onCloseAutoFocus };
  // Starts closed, so a dialog mounted open (a confirm host) still takes focus.
  const wasOpen = React.useRef(false);
  // Radix's contract: the handler runs, then focus goes to Cancel (or the first
  // tabbable) at open and back to the trigger at close, unless it was prevented.
  React.useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    if (open)
      autoFocus(
        handlers.current.onOpenAutoFocus,
        () =>
          context?.cancel.current ??
          content.current?.querySelector<HTMLElement>(
            "a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex]:not([tabindex='-1'])",
          ) ??
          content.current,
      );
    else if (handlers.current.onCloseAutoFocus)
      autoFocus(handlers.current.onCloseAutoFocus, () => context?.trigger.current);
  }, [open, context]);
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogContentPrimitive
        ref={(node: HTMLDivElement | null) => setRefs(node, ref, content)}
        data-size={size}
        data-fx-surface=""
        keepMounted={forceMount}
        initialFocus="none"
        finalFocus={onCloseAutoFocus ? "none" : undefined}
        {...effectProps(effect)}
        className={cn(
          "group/alert-dialog-content fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-(--overlay-radius) border bg-surface-floating p-6 shadow-floating surface-floating duration-base data-[size=sm]:max-w-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[size=default]:sm:max-w-lg",
          effectClass(effect),
          className,
        )}
        render={renderPart("div", {}, (s: { open: boolean }) => ({ "data-slot": slot, "data-state": state(s) }))}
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
        "grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-6 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]",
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
        "text-lg font-semibold sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2",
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
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

function AlertDialogMedia({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        "mb-2 inline-flex size-16 items-center justify-center rounded-md bg-muted sm:group-data-[size=default]/alert-dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-8",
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
