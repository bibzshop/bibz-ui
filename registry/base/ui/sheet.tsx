"use client";

import { Dialog as SheetPrimitive } from "radix-ui";
/**
 * Sheet — a dialog that slides in from an edge.
 * Parts: Sheet, Trigger, Content (`side`), Header, Body (scrolls between the two), Footer, Title, Description, Close.
 */
import * as React from "react";
import {
  ContainerContext,
  containedEdge,
  ModalBody,
  modalClose,
  modalScrim,
  sheetPanel,
  sheetSide,
  useReturnFocus,
} from "@/registry/base/lib/overlay";
import { XIcon } from "@/registry/core/lib/icons";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Sheet({
  container,
  modal = container === undefined,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Root> & {
  /** Keeps it inside this `relative` element instead of the window; the page around stays usable. */
  container?: HTMLElement | null;
}) {
  return (
    <ContainerContext.Provider value={container}>
      <SheetPrimitive.Root data-slot="sheet" modal={modal} {...props} />
    </ContainerContext.Provider>
  );
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({ ...props }: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  const container = React.useContext(ContainerContext);
  return <SheetPrimitive.Portal data-slot="sheet-portal" container={container} {...props} />;
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  // Radix draws no scrim around a panel that is not modal; one kept in a container still wants it.
  if (React.useContext(ContainerContext))
    return (
      <div
        data-slot="sheet-overlay"
        data-state="open"
        data-contained=""
        className={cn(modalScrim, "absolute", className)}
        {...props}
      />
    );
  return <SheetPrimitive.Overlay data-slot="sheet-overlay" className={cn(modalScrim, className)} {...props} />;
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  effect,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left";
  showCloseButton?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const contained = React.useContext(ContainerContext);
  const focus = useReturnFocus(onCloseAutoFocus);
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          sheetPanel,
          sheetSide[side],
          side === "bottom" && "rounded-t-(--overlay-radius)",
          side === "top" && "rounded-b-(--overlay-radius)",
          (side === "left" || side === "right") && "w-[calc(100%-3rem)]",
          contained && containedEdge,
          effectClass(effect),
          className,
        )}
        onCloseAutoFocus={focus.onCloseAutoFocus}
        {...props}
      >
        {focus.focusOrigin}
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close className={cn(modalClose, "top-[1.0625rem] right-3.5")}>
            <XIcon />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("flex shrink-0 flex-col gap-1 p-5", className)} {...props} />;
}

function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return <ModalBody data-slot="sheet-body" className={cn("px-5 py-1", className)} {...props} />;
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="sheet-footer" className={cn("mt-auto flex shrink-0 flex-col gap-2 p-5", className)} {...props} />
  );
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("type-display pr-8 text-base leading-snug font-heading text-balance text-foreground", className)}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
};
