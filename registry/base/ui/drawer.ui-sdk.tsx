"use client";

/**
 * Drawer — a panel that slides in from an edge and can be dragged away (Vaul).
 * Props: `direction` (top | bottom | left | right). Parts: Drawer, Trigger, Content, Header, Body (scrolls between the two), Footer, Title, Description, Close.
 *
 * UI SDK twin of `drawer.tsx` (docs/primitives.md), on UI SDK's Drawer instead of Vaul:
 * same parts, classes and `data-state` / `data-vaul-drawer-direction` attributes, drag
 * to dismiss toward `direction` (UI SDK moves the sheet itself, with its own spring). Of
 * Vaul's root props, `open`, `defaultOpen`, `onOpenChange`, `direction`, `modal` and
 * `dismissible` are kept; snap points are not. The content opens in the browser's top
 * layer, rendered into the body; `DrawerPortal` only groups its children. No element can hold that
 * layer: with a `container`, the same parts run on UI SDK's Dialog, inline, without the drag.
 */
import * as dialogKit from "@ui-sdk/react/dialog";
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
import {
  ContainerContext,
  ContainerPortal,
  containedEdge,
  drawerHandle,
  drawerPanel,
  ModalBody,
  modalScrim,
  sheetPanel,
  sheetSide,
} from "@/registry/base/lib/overlay";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Direction = "top" | "bottom" | "left" | "right";

const DirectionContext = React.createContext<Direction>("bottom");

/** The parts of UI SDK's Drawer, or of its Dialog when the drawer lives in a container. */
const drawerKit = {
  Backdrop: DrawerBackdropPrimitive,
  Close: DrawerClosePrimitive,
  Content: DrawerContentPrimitive,
  Description: DrawerDescriptionPrimitive,
  Title: DrawerTitlePrimitive,
  Trigger: DrawerTriggerPrimitive,
};
const containedKit = {
  Backdrop: dialogKit.DialogBackdrop,
  Close: dialogKit.DialogClose,
  Content: dialogKit.DialogContent,
  Description: dialogKit.DialogDescription,
  Title: dialogKit.DialogTitle,
  Trigger: dialogKit.DialogTrigger,
} as unknown as typeof drawerKit;
const useKit = () => (React.useContext(ContainerContext) === undefined ? drawerKit : containedKit);

const state = (s: { open?: boolean }) => (s.open ? "open" : "closed");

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
  /** `false`: only a Close part or the controlled `open` closes it (no Escape, outside press or drag). */
  dismissible?: boolean;
  children?: React.ReactNode;
}) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen ?? false);
  if (container !== undefined)
    return (
      <ContainerContext.Provider value={container}>
        <DirectionContext.Provider value={direction}>
          <dialogKit.Dialog
            open={open ?? uncontrolled}
            modal={modal}
            closeOnOutsidePress
            dismissible={dismissible}
            onOpenChange={(next) => {
              setUncontrolled(next);
              onOpenChange?.(next);
            }}
          >
            {children}
          </dialogKit.Dialog>
        </DirectionContext.Provider>
      </ContainerContext.Provider>
    );
  return (
    <DirectionContext.Provider value={direction}>
      <DrawerPrimitive
        open={open}
        defaultOpen={defaultOpen}
        side={direction}
        // Its touch driver scrolls the panel in a viewport this drawer does not have: it showed nothing.
        driver="pointer"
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
  const Kit = useKit();
  return (
    <Kit.Trigger
      render={renderPart("button", { asChild, children }, (s: { open: boolean }) => ({
        "data-slot": slot,
        "data-state": state(s),
      }))}
      {...props}
    >
      {asChild ? undefined : children}
    </Kit.Trigger>
  );
}

function DrawerPortal({ children }: { children?: React.ReactNode; container?: Element | null; forceMount?: true }) {
  return <ContainerPortal>{children}</ContainerPortal>;
}

function DrawerClose({
  asChild,
  children,
  "data-slot": slot = "drawer-close",
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & { asChild?: boolean; "data-slot"?: string }) {
  const Kit = useKit();
  return (
    <Kit.Close render={renderPart("button", { asChild, children }, () => ({ "data-slot": slot }))} {...props}>
      {asChild ? undefined : children}
    </Kit.Close>
  );
}

function DrawerOverlay({ className, ...props }: React.ComponentProps<"div">) {
  const contained = React.useContext(ContainerContext);
  const Kit = useKit();
  return (
    <Kit.Backdrop
      className={cn(
        modalScrim,
        // The scrim stays mounted until the panel has left: it holds its faded-out end.
        "data-[state=closed]:fill-mode-forwards",
        contained && "absolute",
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
  const contained = React.useContext(ContainerContext);
  const Kit = useKit();
  return (
    <DrawerPortal>
      <DrawerOverlay />
      <Kit.Content
        data-fx-surface=""
        {...effectProps(effect)}
        // Out of the top layer, or no frame could hold it. It has no drawer to slide it: the sheet's motion does.
        // As Vaul, it leaves focus on what opened it.
        {...(contained ? { inline: true, initialFocus: "none" } : null)}
        className={cn(
          contained && [sheetPanel, sheetSide[direction]],
          drawerPanel,
          contained && containedEdge,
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
        <div aria-hidden className={drawerHandle} />
        {children}
      </Kit.Content>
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
  const Kit = useKit();
  return (
    <Kit.Title
      data-slot="drawer-title"
      className={cn("type-display leading-snug font-heading text-balance text-foreground", className)}
      {...props}
    />
  );
}

function DrawerDescription({ className, ...props }: React.ComponentProps<"p">) {
  const Kit = useKit();
  return (
    <Kit.Description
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
