"use client";

/**
 * AlertDialog — a modal that asks to confirm or cancel an action.
 * Parts: AlertDialog, Trigger, Content (`size` default | sm), Header, Media, Title, Description, Footer, Action, Cancel.
 *
 * Base UI twin of `alert-dialog.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state`, its focus on Cancel at open and the content handlers
 * (`onOpenAutoFocus`, `onCloseAutoFocus`, `onEscapeKeyDown`) are kept.
 */
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const AlertDialogContext = React.createContext<{
  cancel: React.RefObject<HTMLElement | null>;
  onEscapeKeyDown: React.RefObject<((event: KeyboardEvent) => void) | undefined>;
} | null>(null);

/** A Base UI button part renders a native button unless `asChild` puts it on another tag. */
const nativeButton = (asChild: boolean | undefined, children: React.ReactNode) =>
  !asChild || !React.isValidElement(children) || typeof children.type !== "string" || children.type === "button";

/** Runs a Radix-style focus handler: `preventDefault()` in it means "leave focus alone". */
function runFocusHandler(handler: ((event: Event) => void) | undefined) {
  const event = new Event("bibz.focus", { cancelable: true });
  handler?.(event);
  return !event.defaultPrevented;
}

function setRefs<T>(node: T, ...refs: (React.Ref<T> | undefined)[]) {
  for (const ref of refs) {
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }
}

function AlertDialog({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  const cancel = React.useRef<HTMLElement | null>(null);
  const onEscapeKeyDown = React.useRef<((event: KeyboardEvent) => void) | undefined>(undefined);
  const context = React.useMemo(() => ({ cancel, onEscapeKeyDown }), []);
  return (
    <AlertDialogContext.Provider value={context}>
      <AlertDialogPrimitive.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next, details) => {
          if (!next && details.reason === "escape-key" && onEscapeKeyDown.current) {
            onEscapeKeyDown.current(details.event);
            if (details.event.defaultPrevented) return details.cancel();
          }
          onOpenChange?.(next);
        }}
      >
        {children}
      </AlertDialogPrimitive.Root>
    </AlertDialogContext.Provider>
  );
}

function AlertDialogTrigger({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <AlertDialogPrimitive.Trigger
      data-slot="alert-dialog-trigger"
      nativeButton={nativeButton(asChild, children)}
      render={renderPart("button", { asChild, children }, openState)}
      {...props}
    >
      {asChild ? undefined : children}
    </AlertDialogPrimitive.Trigger>
  );
}

function AlertDialogPortal({
  forceMount,
  ...props
}: {
  children?: React.ReactNode;
  container?: HTMLElement | null;
  forceMount?: true;
}) {
  return <AlertDialogPrimitive.Portal keepMounted={forceMount} {...props} />;
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <AlertDialogPrimitive.Backdrop
      data-slot="alert-dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-scrim surface-scrim data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0",
        // The scrim stays mounted until the panel has left: it holds its faded-out end.
        "data-[state=closed]:fill-mode-forwards",
        className,
      )}
      render={renderPart("div", {}, openState)}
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
  ...props
}: React.ComponentProps<"div"> & {
  size?: "default" | "sm";
  /** Material surface effect modifier. */
  effect?: EffectProp;
  forceMount?: true;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
}) {
  const context = React.useContext(AlertDialogContext);
  if (context) context.onEscapeKeyDown.current = onEscapeKeyDown;
  return (
    <AlertDialogPortal forceMount={forceMount}>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Popup
        data-slot="alert-dialog-content"
        data-size={size}
        data-fx-surface=""
        initialFocus={() => runFocusHandler(onOpenAutoFocus) && (context?.cancel.current ?? null)}
        finalFocus={onCloseAutoFocus ? () => runFocusHandler(onCloseAutoFocus) : undefined}
        {...effectProps(effect)}
        className={cn(
          "group/alert-dialog-content fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-(--overlay-radius) border bg-surface-floating p-6 shadow-floating surface-floating duration-base data-[size=sm]:max-w-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[size=default]:sm:max-w-lg",
          effectClass(effect),
          className,
        )}
        render={renderPart("div", {}, openState)}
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
    <AlertDialogPrimitive.Title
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
    <AlertDialogPrimitive.Description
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

type ButtonPartProps = React.ComponentProps<"button"> & { asChild?: boolean } & Pick<
    React.ComponentProps<typeof Button>,
    "variant" | "size"
  >;

function AlertDialogAction({
  className,
  variant = "default",
  size = "default",
  asChild,
  children,
  ...props
}: ButtonPartProps) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-action"
      nativeButton={nativeButton(asChild, children)}
      render={<Button variant={variant} size={size} asChild={asChild} />}
      className={cn(className)}
      {...props}
    >
      {children}
    </AlertDialogPrimitive.Close>
  );
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  asChild,
  children,
  ref,
  ...props
}: ButtonPartProps) {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogPrimitive.Close
      ref={(node: HTMLButtonElement | null) => setRefs(node, ref, context?.cancel)}
      data-slot="alert-dialog-cancel"
      nativeButton={nativeButton(asChild, children)}
      render={<Button variant={variant} size={size} asChild={asChild} />}
      className={cn(className)}
      {...props}
    >
      {children}
    </AlertDialogPrimitive.Close>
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
