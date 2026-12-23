"use client";

/**
 * Collapsible — a region that shows and hides.
 * Parts: Collapsible (`open`, `onOpenChange`), CollapsibleTrigger, CollapsibleContent.
 *
 * UI SDK twin of `collapsible.tsx` (docs/primitives.md): same parts, props and slots.
 * Radix's `data-state` on every part and `--radix-collapsible-content-height/width`
 * on the content are kept, so `animate-collapsible-down/up` work unchanged.
 */
import {
  CollapsiblePanel,
  Collapsible as CollapsiblePrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from "@ui-sdk/react/collapsible";
import * as React from "react";

import { openState, renderPart } from "@/registry/core/lib/render-part";

type SlotProps = { "data-slot"?: string };

/**
 * The open state as React renders it. UI SDK starts the closing animation as soon as its
 * state changes, so `data-state="closed"` (which the `animate-collapsible-up` classes
 * read) must already be in the DOM: the root holds the state and passes it down.
 */
const OpenContext = React.createContext(false);

/** Radix's attributes, and the part's `data-slot` (ours, or the caller's), which UI SDK would replace. */
const stateAttrs = (open: boolean, slot: string) => (state: { disabled: boolean }) => ({
  ...openState({ open }),
  "data-disabled": state.disabled ? "" : undefined,
  "data-slot": slot,
});

const useStateAttrs = (slot: string) => stateAttrs(React.useContext(OpenContext), slot);

function Collapsible({
  asChild,
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled,
  "data-slot": slot = "collapsible",
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue"> &
  SlotProps & {
    asChild?: boolean;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
  }) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  return (
    <OpenContext.Provider value={open}>
      <CollapsiblePrimitive
        open={open}
        onOpenChange={(next) => {
          setUncontrolled(next);
          onOpenChange?.(next);
        }}
        disabled={disabled}
        render={renderPart("div", { asChild, children }, stateAttrs(open, slot))}
        {...props}
      >
        {asChild ? undefined : children}
      </CollapsiblePrimitive>
    </OpenContext.Provider>
  );
}

function CollapsibleTrigger({
  asChild,
  children,
  "data-slot": slot = "collapsible-trigger",
  ...props
}: React.ComponentProps<"button"> & SlotProps & { asChild?: boolean }) {
  return (
    <CollapsibleTriggerPrimitive render={renderPart("button", { asChild, children }, useStateAttrs(slot))} {...props}>
      {asChild ? undefined : children}
    </CollapsibleTriggerPrimitive>
  );
}

const PANEL =
  "overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down motion-reduced:animate-none!";

function CollapsibleContent({
  asChild,
  children,
  forceMount,
  style,
  className,
  "data-slot": slot = "collapsible-content",
  ...props
}: React.ComponentProps<"div"> & SlotProps & { asChild?: boolean; forceMount?: true }) {
  return (
    <CollapsiblePanel
      keepMounted={forceMount}
      className={className ? `${PANEL} ${className}` : PANEL}
      style={
        {
          "--radix-collapsible-content-height": "var(--collapsible-panel-height)",
          "--radix-collapsible-content-width": "var(--collapsible-panel-width)",
          ...style,
        } as React.CSSProperties
      }
      render={renderPart("div", { asChild, children }, useStateAttrs(slot))}
      {...props}
    >
      {asChild ? undefined : children}
    </CollapsiblePanel>
  );
}

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
