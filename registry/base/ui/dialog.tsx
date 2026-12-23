"use client";

import { Dialog as DialogPrimitive } from "radix-ui";
/**
 * Dialog — a modal window.
 * Parts: Dialog, Trigger, Content (`showCloseButton`), Header, Body (scrolls between the two), Footer, Title, Description, Close.
 */
import * as React from "react";
import {
  ContainerContext,
  containedPanel,
  ModalBody,
  modalClose,
  modalPanel,
  modalScrim,
  useReturnFocus,
} from "@/registry/base/lib/overlay";
import { Button } from "@/registry/base/ui/button";
import { XIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Dialog({
  container,
  modal = container === undefined,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root> & {
  /** Keeps it inside this `relative` element instead of the window; the page around stays usable. */
  container?: HTMLElement | null;
}) {
  return (
    <ContainerContext.Provider value={container}>
      <DialogPrimitive.Root data-slot="dialog" modal={modal} {...props} />
    </ContainerContext.Provider>
  );
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  const container = React.useContext(ContainerContext);
  return <DialogPrimitive.Portal data-slot="dialog-portal" container={container} {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  // Radix draws no scrim around a panel that is not modal; one kept in a container still wants it.
  if (React.useContext(ContainerContext))
    return (
      <div
        data-slot="dialog-overlay"
        data-state="open"
        data-contained=""
        className={cn(modalScrim, "absolute", className)}
        {...props}
      />
    );
  return <DialogPrimitive.Overlay data-slot="dialog-overlay" className={cn(modalScrim, className)} {...props} />;
}

function DialogContent({
  className,
  overlayClassName,
  children,
  showCloseButton = true,
  effect,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
  /** Restyle the scrim — a panel-shaped dialog wants a lighter one than a modal. */
  overlayClassName?: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const contained = React.useContext(ContainerContext);
  const focus = useReturnFocus(onCloseAutoFocus);
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-fx-surface=""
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
        onCloseAutoFocus={focus.onCloseAutoFocus}
        {...props}
      >
        {focus.focusOrigin}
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
      </DialogPrimitive.Content>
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
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("type-display pr-8 text-lg leading-snug font-heading text-balance", className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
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
