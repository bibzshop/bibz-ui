"use client";

/**
 * AlertDialog — a modal that asks to confirm or cancel an action.
 * Parts: AlertDialog, Trigger, Content (`size` default | sm), Header, Media, Title, Description, Footer, Action, Cancel.
 *
 * Base UI twin of `alert-dialog.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state`, its focus on Cancel at open and the content handlers
 * (`onOpenAutoFocus`, `onCloseAutoFocus`, `onEscapeKeyDown`) are kept. On Base UI's Dialog: its
 * AlertDialog is always modal, so it cannot live in a `container`.
 */
import { Dialog as AlertDialogPrimitive } from "@base-ui/react/dialog";
import * as React from "react";
import { ContainerContext, containedPanel, modalPanel, modalScrim } from "@/registry/base/lib/overlay";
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
  const cancel = React.useRef<HTMLElement | null>(null);
  const onEscapeKeyDown = React.useRef<((event: KeyboardEvent) => void) | undefined>(undefined);
  const context = React.useMemo(() => ({ cancel, onEscapeKeyDown }), []);
  return (
    <ContainerContext.Provider value={container}>
      <AlertDialogContext.Provider value={context}>
        <AlertDialogPrimitive.Root
          open={open}
          modal={container === undefined}
          disablePointerDismissal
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
    </ContainerContext.Provider>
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
  const container = React.useContext(ContainerContext);
  return <AlertDialogPrimitive.Portal keepMounted={forceMount} container={container} {...props} />;
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<"div">) {
  const contained = React.useContext(ContainerContext);
  return (
    <AlertDialogPrimitive.Backdrop
      data-slot="alert-dialog-overlay"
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
  const contained = React.useContext(ContainerContext);
  return (
    <AlertDialogPortal forceMount={forceMount}>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Popup
        role="alertdialog"
        data-slot="alert-dialog-content"
        data-size={size}
        data-fx-surface=""
        initialFocus={() => runFocusHandler(onOpenAutoFocus) && (context?.cancel.current ?? null)}
        finalFocus={onCloseAutoFocus ? () => runFocusHandler(onCloseAutoFocus) : undefined}
        {...effectProps(effect)}
        className={cn(
          modalPanel,
          contained && containedPanel,
          "group/alert-dialog-content grid gap-5 p-6 max-sm:p-5 data-[size=default]:max-sm:top-auto data-[size=default]:max-sm:bottom-[max(0.5rem,env(safe-area-inset-bottom))] data-[size=default]:max-sm:max-w-[calc(100%-1rem)] data-[size=default]:max-sm:translate-y-0 data-[size=default]:sm:max-w-lg data-[size=sm]:max-w-xs",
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
    <AlertDialogPrimitive.Title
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
    <AlertDialogPrimitive.Description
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
