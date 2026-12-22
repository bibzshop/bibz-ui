"use client";

/**
 * Drawer — a panel that slides in from an edge and can be dragged away (Vaul).
 * Props: `direction` (top | bottom | left | right). Parts: Drawer, Trigger, Content, Header, Body (scrolls between the two), Footer, Title, Description, Close.
 *
 * Base UI twin of `drawer.tsx` (docs/primitives.md), on Base UI's Drawer instead of Vaul:
 * same parts, classes and `data-state` / `data-vaul-drawer-direction` attributes, swipe
 * to dismiss toward `direction`. Of Vaul's root props, `open`, `defaultOpen`,
 * `onOpenChange`, `direction`, `modal` and `dismissible` are kept; snap points are not.
 */
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import * as React from "react";
import {
  ContainerContext,
  containedEdge,
  drawerHandle,
  drawerPanel,
  ModalBody,
  modalScrim,
} from "@/registry/base/lib/overlay";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Direction = "top" | "bottom" | "left" | "right";

const SWIPE = { top: "up", bottom: "down", left: "left", right: "right" } as const;

const DirectionContext = React.createContext<Direction>("bottom");

/** A Base UI button part renders a native button unless `asChild` puts it on another tag. */
const nativeButton = (asChild: boolean | undefined, children: React.ReactNode) =>
  !asChild || !React.isValidElement(children) || typeof children.type !== "string" || children.type === "button";

function Drawer({
  open,
  defaultOpen,
  onOpenChange,
  direction = "bottom",
  container,
  modal = container === undefined,
  dismissible = true,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  direction?: Direction;
  modal?: boolean;
  /** Keeps it inside this `relative` element instead of the window; the page around stays usable. */
  container?: HTMLElement | null;
  /** `false`: only a Close part or the controlled `open` closes it (no Escape, outside press or swipe). */
  dismissible?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <ContainerContext.Provider value={container}>
      <DirectionContext.Provider value={direction}>
        <DrawerPrimitive.Root
          open={open}
          defaultOpen={defaultOpen}
          modal={modal}
          swipeDirection={SWIPE[direction]}
          disablePointerDismissal={!dismissible}
          onOpenChange={(next, details) => {
            if (!next && !dismissible && details.reason !== "close-press") return details.cancel();
            onOpenChange?.(next);
          }}
        >
          {children}
        </DrawerPrimitive.Root>
      </DirectionContext.Provider>
    </ContainerContext.Provider>
  );
}

function DrawerTrigger({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <DrawerPrimitive.Trigger
      data-slot="drawer-trigger"
      nativeButton={nativeButton(asChild, children)}
      render={renderPart("button", { asChild, children }, openState)}
      {...props}
    >
      {asChild ? undefined : children}
    </DrawerPrimitive.Trigger>
  );
}

function DrawerPortal({
  forceMount,
  ...props
}: {
  children?: React.ReactNode;
  container?: HTMLElement | null;
  forceMount?: true;
}) {
  const container = React.useContext(ContainerContext);
  return <DrawerPrimitive.Portal keepMounted={forceMount} container={container} {...props} />;
}

function DrawerClose({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <DrawerPrimitive.Close
      data-slot="drawer-close"
      nativeButton={nativeButton(asChild, children)}
      render={renderPart("button", { asChild, children })}
      {...props}
    >
      {asChild ? undefined : children}
    </DrawerPrimitive.Close>
  );
}

function DrawerOverlay({ className, ...props }: React.ComponentProps<"div">) {
  const contained = React.useContext(ContainerContext);
  return (
    <DrawerPrimitive.Backdrop
      data-slot="drawer-overlay"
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

function DrawerContent({
  className,
  children,
  effect,
  ...props
}: React.ComponentProps<"div"> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const direction = React.useContext(DirectionContext);
  const contained = React.useContext(ContainerContext);
  return (
    <DrawerPortal>
      <DrawerOverlay />
      <DrawerPrimitive.Viewport className={cn("fixed inset-0 z-50", contained && "absolute")}>
        <DrawerPrimitive.Popup
          data-slot="drawer-content"
          data-fx-surface=""
          {...effectProps(effect)}
          className={cn(
            drawerPanel,
            contained && containedEdge,
            // Vaul's own stylesheet: the slide in and out, and the drag.
            "touch-none transition-transform duration-slow ease-[cubic-bezier(0.32,0.72,0,1)] select-none [transform:translate3d(var(--drawer-swipe-movement-x,0),var(--drawer-swipe-movement-y,0),0)] data-swiping:duration-0",
            "data-[vaul-drawer-direction=bottom]:data-starting-style:[transform:translate3d(0,100%,0)] data-[vaul-drawer-direction=bottom]:data-ending-style:[transform:translate3d(0,100%,0)]",
            "data-[vaul-drawer-direction=top]:data-starting-style:[transform:translate3d(0,-100%,0)] data-[vaul-drawer-direction=top]:data-ending-style:[transform:translate3d(0,-100%,0)]",
            "data-[vaul-drawer-direction=left]:data-starting-style:[transform:translate3d(-100%,0,0)] data-[vaul-drawer-direction=left]:data-ending-style:[transform:translate3d(-100%,0,0)]",
            "data-[vaul-drawer-direction=right]:data-starting-style:[transform:translate3d(100%,0,0)] data-[vaul-drawer-direction=right]:data-ending-style:[transform:translate3d(100%,0,0)]",
            effectClass(effect),
            className,
          )}
          render={renderPart("div", {}, (state: { open: boolean }) => ({
            ...openState(state),
            "data-vaul-drawer-direction": direction,
          }))}
          {...props}
        >
          <div aria-hidden className={drawerHandle} />
          {children}
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPortal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "flex shrink-0 flex-col gap-0.5 p-4 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center group-data-[vaul-drawer-direction=top]/drawer-content:text-center md:gap-1.5 md:text-left",
        className,
      )}
      {...props}
    />
  );
}

function DrawerBody({ className, ...props }: React.ComponentProps<"div">) {
  return <ModalBody data-slot="drawer-body" className={cn("px-4 py-1", className)} {...props} />;
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="drawer-footer" className={cn("mt-auto flex shrink-0 flex-col gap-2 p-4", className)} {...props} />
  );
}

function DrawerTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn("type-display leading-snug font-heading text-balance text-foreground", className)}
      {...props}
    />
  );
}

function DrawerDescription({ className, ...props }: React.ComponentProps<"p">) {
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
