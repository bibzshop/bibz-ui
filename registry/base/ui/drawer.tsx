"use client";

/**
 * Drawer — a panel that slides in from an edge and can be dragged away (Vaul).
 * Props: `direction` (top | bottom | left | right). Parts: Drawer, Trigger, Content, Header, Body (scrolls between the two), Footer, Title, Description, Close.
 */
import * as React from "react";
import { Drawer as DrawerPrimitive } from "vaul";
import {
  ContainerContext,
  containedEdge,
  drawerHandle,
  drawerPanel,
  ModalBody,
  modalScrim,
  useReturnFocus,
} from "@/registry/base/lib/overlay";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Drawer({
  container,
  modal = container === undefined,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Root> & {
  /** Keeps it inside this `relative` element instead of the window; the page around stays usable. */
  container?: HTMLElement | null;
}) {
  return (
    <ContainerContext.Provider value={container}>
      <DrawerPrimitive.Root data-slot="drawer" container={container} modal={modal} {...props} />
    </ContainerContext.Provider>
  );
}

function DrawerTrigger({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Trigger>) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerPortal({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Portal>) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />;
}

function DrawerClose({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Close>) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

function DrawerOverlay({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  // Vaul draws no scrim around a panel that is not modal; one kept in a container still wants it.
  if (React.useContext(ContainerContext))
    return (
      <div
        data-slot="drawer-overlay"
        data-state="open"
        data-contained=""
        className={cn(modalScrim, "absolute", className)}
        {...props}
      />
    );
  return <DrawerPrimitive.Overlay data-slot="drawer-overlay" className={cn(modalScrim, className)} {...props} />;
}

function DrawerContent({
  className,
  children,
  effect,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Content> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const contained = React.useContext(ContainerContext);
  const focus = useReturnFocus(onCloseAutoFocus);
  return (
    <DrawerPortal data-slot="drawer-portal">
      <DrawerOverlay />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          drawerPanel,
          contained && containedEdge,
          // Vaul runs its slide over 500 ms.
          "[animation-duration:var(--motion-duration-slow)]!",
          effectClass(effect),
          className,
        )}
        onCloseAutoFocus={focus.onCloseAutoFocus}
        {...props}
      >
        {focus.focusOrigin}
        <div aria-hidden className={drawerHandle} />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "flex shrink-0 flex-col gap-1 p-5 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center group-data-[vaul-drawer-direction=top]/drawer-content:text-center md:text-left",
        className,
      )}
      {...props}
    />
  );
}

function DrawerBody({ className, ...props }: React.ComponentProps<"div">) {
  return <ModalBody data-slot="drawer-body" className={cn("px-5 py-1", className)} {...props} />;
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="drawer-footer" className={cn("mt-auto flex shrink-0 flex-col gap-2 p-5", className)} {...props} />
  );
}

function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn("type-display text-base leading-snug font-heading text-balance text-foreground", className)}
      {...props}
    />
  );
}

function DrawerDescription({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerPortal,
  DrawerTitle,
  DrawerTrigger,
};
