"use client";

/**
 * Drawer — a panel that slides in from an edge and can be dragged away (Vaul).
 * Props: `direction` (top | bottom | left | right). Parts: Drawer, Trigger, Content, Header, Footer, Title, Description, Close.
 *
 * UI SDK twin of `drawer.tsx` (docs/primitives.md), on UI SDK's Drawer instead of Vaul:
 * same parts, classes and `data-state` / `data-vaul-drawer-direction` attributes, drag
 * to dismiss toward `direction` (UI SDK moves the sheet itself, with its own spring). Of
 * Vaul's root props, `open`, `defaultOpen`, `onOpenChange`, `direction`, `modal` and
 * `dismissible` are kept; snap points are not. The content opens in the browser's top
 * layer, rendered into the body; `DrawerPortal` only groups its children.
 */
import {
  DrawerBackdrop as DrawerBackdropPrimitive,
  DrawerClose as DrawerClosePrimitive,
  DrawerContent as DrawerContentPrimitive,
  DrawerDescription as DrawerDescriptionPrimitive,
  Drawer as DrawerPrimitive,
  DrawerTitle as DrawerTitlePrimitive,
  DrawerTrigger as DrawerTriggerPrimitive,
} from "@ui-sdk/react/drawer";
import * as React from "react";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Direction = "top" | "bottom" | "left" | "right";

const DirectionContext = React.createContext<Direction>("bottom");

const state = (s: { open?: boolean }) => (s.open ? "open" : "closed");

function Drawer({
  open,
  defaultOpen,
  onOpenChange,
  direction = "bottom",
  modal = true,
  dismissible = true,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  direction?: Direction;
  modal?: boolean;
  /** `false`: only a Close part or the controlled `open` closes it (no Escape, outside press or drag). */
  dismissible?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <DirectionContext.Provider value={direction}>
      <DrawerPrimitive
        open={open}
        defaultOpen={defaultOpen}
        side={direction}
        // Into the body, as Vaul's portal: in place, inside the page, the drag does not start.
        container={typeof document === "undefined" ? undefined : document.body}
        modal={modal}
        dismissible={dismissible}
        onOpenChange={(next) => onOpenChange?.(next)}
      >
        {children}
      </DrawerPrimitive>
    </DirectionContext.Provider>
  );
}

function DrawerTrigger({
  asChild,
  children,
  "data-slot": slot = "drawer-trigger",
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean; "data-slot"?: string }) {
  return (
    <DrawerTriggerPrimitive
      render={renderPart("button", { asChild, children }, (s: { open: boolean }) => ({
        "data-slot": slot,
        "data-state": state(s),
      }))}
      {...props}
    >
      {asChild ? undefined : children}
    </DrawerTriggerPrimitive>
  );
}

function DrawerPortal({ children }: { children?: React.ReactNode; container?: Element | null; forceMount?: true }) {
  return <>{children}</>;
}

function DrawerClose({
  asChild,
  children,
  "data-slot": slot = "drawer-close",
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & { asChild?: boolean; "data-slot"?: string }) {
  return (
    <DrawerClosePrimitive
      render={renderPart("button", { asChild, children }, () => ({ "data-slot": slot }))}
      {...props}
    >
      {asChild ? undefined : children}
    </DrawerClosePrimitive>
  );
}

function DrawerOverlay({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <DrawerBackdropPrimitive
      className={cn(
        "fixed inset-0 z-50 bg-scrim surface-scrim data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0",
        // The scrim stays mounted until the panel has left: it holds its faded-out end.
        "data-[state=closed]:fill-mode-forwards",
        className,
      )}
      render={renderPart("div", {}, (s: { open: boolean }) => ({
        "data-slot": "drawer-overlay",
        "data-state": state(s),
      }))}
      {...props}
    />
  );
}

function DrawerContent({
  className,
  children,
  effect,
  "data-slot": slot = "drawer-content",
  ...props
}: React.ComponentProps<"div"> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
  "data-slot"?: string;
}) {
  const direction = React.useContext(DirectionContext);
  return (
    <DrawerPortal>
      <DrawerOverlay />
      <DrawerContentPrimitive
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          "group/drawer-content fixed z-50 flex h-auto flex-col bg-surface-floating shadow-floating surface-floating",
          "data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:max-h-[80vh] data-[vaul-drawer-direction=top]:rounded-b-(--overlay-radius) data-[vaul-drawer-direction=top]:border-b",
          "data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:max-h-[80vh] data-[vaul-drawer-direction=bottom]:rounded-t-(--overlay-radius) data-[vaul-drawer-direction=bottom]:border-t",
          "data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:border-l data-[vaul-drawer-direction=right]:sm:max-w-sm",
          "data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=left]:border-r data-[vaul-drawer-direction=left]:sm:max-w-sm",
          effectClass(effect),
          className,
        )}
        render={renderPart("div", {}, (s: { open: boolean }) => ({
          "data-slot": slot,
          "data-state": state(s),
          "data-vaul-drawer-direction": direction,
        }))}
        {...props}
      >
        <div className="mx-auto mt-4 hidden h-2 w-[100px] shrink-0 rounded-full bg-muted group-data-[vaul-drawer-direction=bottom]/drawer-content:block" />
        {children}
      </DrawerContentPrimitive>
    </DrawerPortal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "flex flex-col gap-0.5 p-4 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center group-data-[vaul-drawer-direction=top]/drawer-content:text-center md:gap-1.5 md:text-left",
        className,
      )}
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="drawer-footer" className={cn("mt-auto flex flex-col gap-2 p-4", className)} {...props} />;
}

function DrawerTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <DrawerTitlePrimitive
      data-slot="drawer-title"
      className={cn("font-semibold text-foreground", className)}
      {...props}
    />
  );
}

function DrawerDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <DrawerDescriptionPrimitive
      data-slot="drawer-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Drawer,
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
