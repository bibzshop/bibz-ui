"use client";

import { Dialog as AlertDialogPrimitive } from "radix-ui";
/**
 * AlertDialog — a modal that asks to confirm or cancel an action.
 * Parts: AlertDialog, Trigger, Content (`size` default | sm), Header, Media, Title, Description, Footer, Action, Cancel.
 *
 * On Radix's Dialog: its AlertDialog is always modal, so it cannot live in a `container`. The rest of
 * its contract is here: the role, focus on Cancel at open, no closing by a press outside.
 */
import * as React from "react";
import { ContainerContext, containedPanel, modalPanel, modalScrim, useReturnFocus } from "@/registry/base/lib/overlay";
import { Button } from "@/registry/base/ui/button";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function AlertDialog({
  container,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.Root>, "modal"> & {
  /** Keeps it inside this `relative` element instead of the window; the page around stays usable. */
  container?: HTMLElement | null;
}) {
  return (
    <ContainerContext.Provider value={container}>
      <AlertDialogPrimitive.Root data-slot="alert-dialog" modal={container === undefined} {...props} />
    </ContainerContext.Provider>
  );
}

function AlertDialogTrigger({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
}

function AlertDialogPortal({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  const container = React.useContext(ContainerContext);
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" container={container} {...props} />;
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  // Radix draws no scrim around a panel that is not modal; one kept in a container still wants it.
  if (React.useContext(ContainerContext))
    return (
      <div
        data-slot="alert-dialog-overlay"
        data-state="open"
        data-contained=""
        className={cn(modalScrim, "absolute", className)}
        {...props}
      />
    );
  return (
    <AlertDialogPrimitive.Overlay data-slot="alert-dialog-overlay" className={cn(modalScrim, className)} {...props} />
  );
}

function AlertDialogContent({
  className,
  size = "default",
  effect,
  onOpenAutoFocus,
  onCloseAutoFocus,
  children,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.Content>, "onPointerDownOutside" | "onInteractOutside"> & {
  size?: "default" | "sm";
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const contained = React.useContext(ContainerContext);
  const focus = useReturnFocus(onCloseAutoFocus);
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        role="alertdialog"
        data-slot="alert-dialog-content"
        data-size={size}
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          modalPanel,
          contained && containedPanel,
          "group/alert-dialog-content grid gap-5 p-6 max-sm:p-5 data-[size=default]:max-sm:top-auto data-[size=default]:max-sm:bottom-[max(0.5rem,env(safe-area-inset-bottom))] data-[size=default]:max-sm:max-w-[calc(100%-1rem)] data-[size=default]:max-sm:translate-y-0 data-[size=default]:sm:max-w-lg data-[size=sm]:max-w-xs",
          effectClass(effect),
          className,
        )}
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event);
          const cancel = (event.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-alert-cancel]");
          if (event.defaultPrevented || !cancel) return;
          event.preventDefault();
          cancel.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={focus.onCloseAutoFocus}
        onInteractOutside={(event) => event.preventDefault()}
        {...props}
      >
        {focus.focusOrigin}
        {children}
      </AlertDialogPrimitive.Content>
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

function AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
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

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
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

function AlertDialogAction({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Close> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Close data-slot="alert-dialog-action" className={cn(className)} {...props} />
    </Button>
  );
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Close> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Close
        data-slot="alert-dialog-cancel"
        data-alert-cancel=""
        className={cn(className)}
        {...props}
      />
    </Button>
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
