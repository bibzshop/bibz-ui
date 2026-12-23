"use client";

/**
 * Collapsible — a region that shows and hides.
 * Parts: Collapsible (`open`, `onOpenChange`), CollapsibleTrigger, CollapsibleContent.
 *
 * Base UI twin of `collapsible.tsx` (docs/primitives.md): same parts, props and slots.
 * Radix's `data-state` on every part and `--radix-collapsible-content-height/width`
 * on the content are kept, so `animate-collapsible-down/up` work unchanged.
 */
import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible";
import * as React from "react";

import { openState, renderPart } from "@/registry/core/lib/render-part";

type State = { open: boolean; disabled: boolean };

/** A Base UI trigger renders a native button unless `asChild` puts it on another tag. */
const nativeButton = (asChild: boolean | undefined, children: React.ReactNode) =>
  !asChild || !React.isValidElement(children) || typeof children.type !== "string" || children.type === "button";

const stateAttrs = (state: State) => ({
  ...openState(state),
  "data-disabled": state.disabled ? "" : undefined,
});

function Collapsible({
  asChild,
  children,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue"> & {
  asChild?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <CollapsiblePrimitive.Root
      data-slot="collapsible"
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
      disabled={disabled}
      render={renderPart("div", { asChild, children }, stateAttrs)}
      {...props}
    >
      {asChild ? undefined : children}
    </CollapsiblePrimitive.Root>
  );
}

function CollapsibleTrigger({ asChild, children, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return (
    <CollapsiblePrimitive.Trigger
      data-slot="collapsible-trigger"
      nativeButton={nativeButton(asChild, children)}
      render={renderPart("button", { asChild, children }, stateAttrs)}
      {...props}
    >
      {asChild ? undefined : children}
    </CollapsiblePrimitive.Trigger>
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
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean; forceMount?: true }) {
  return (
    <CollapsiblePrimitive.Panel
      data-slot="collapsible-content"
      keepMounted={forceMount}
      className={className ? `${PANEL} ${className}` : PANEL}
      style={
        {
          "--radix-collapsible-content-height": "var(--collapsible-panel-height)",
          "--radix-collapsible-content-width": "var(--collapsible-panel-width)",
          ...style,
        } as React.CSSProperties
      }
      render={renderPart("div", { asChild, children }, stateAttrs)}
      {...props}
    >
      {asChild ? undefined : children}
    </CollapsiblePrimitive.Panel>
  );
}

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
