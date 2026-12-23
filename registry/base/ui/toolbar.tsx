"use client";

/**
 * Toolbar — a row (or column) of controls with one tab stop: arrow keys move
 * between them, Home/End jump to the ends.
 * Props: `orientation` (horizontal | vertical), `loop` (default true), `dir`, `effect`.
 * Parts: Toolbar, ToolbarButton (`variant`, `size`, `asChild`), ToolbarLink,
 * ToolbarSeparator, ToolbarGroup, ToolbarToggleGroup (`type`, `value`,
 * `onValueChange`) and ToolbarToggleItem (`value`, `variant`, `size`).
 *
 *   <Toolbar aria-label="Formatting">
 *     <ToolbarToggleGroup type="multiple" aria-label="Style">
 *       <ToolbarToggleItem value="bold" aria-label="Bold"><Bold /></ToolbarToggleItem>
 *     </ToolbarToggleGroup>
 *     <ToolbarSeparator />
 *     <ToolbarButton>Share</ToolbarButton>
 *   </Toolbar>
 */
import type { VariantProps } from "class-variance-authority";
import { Toolbar as ToolbarPrimitive } from "radix-ui";
import type * as React from "react";

import { buttonVariants } from "@/registry/base/ui/button";
import { toggleVariants } from "@/registry/base/ui/toggle";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Toolbar({
  className,
  effect,
  ...props
}: React.ComponentProps<typeof ToolbarPrimitive.Root> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <ToolbarPrimitive.Root
      data-slot="toolbar"
      {...effectProps(effect)}
      className={cn(
        "group/toolbar flex w-fit max-w-full items-center gap-1 overflow-x-auto [scrollbar-width:none] *:shrink-0 rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-1 text-foreground shadow-(--card-shadow) data-[orientation=vertical]:flex-col",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function ToolbarButton({
  className,
  variant = "ghost",
  size = "sm",
  ...props
}: React.ComponentProps<typeof ToolbarPrimitive.Button> & VariantProps<typeof buttonVariants>) {
  return (
    <ToolbarPrimitive.Button
      data-slot="toolbar-button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

function ToolbarLink({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive.Link>) {
  return (
    <ToolbarPrimitive.Link
      data-slot="toolbar-link"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-(--button-radius) px-2 text-sm font-medium text-muted-foreground underline-offset-4 transition-colors duration-fast outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function ToolbarSeparator({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive.Separator>) {
  return (
    <ToolbarPrimitive.Separator
      data-slot="toolbar-separator"
      className={cn(
        "shrink-0 bg-border data-[orientation=horizontal]:mx-1 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-5 data-[orientation=vertical]:my-1 data-[orientation=vertical]:h-5 data-[orientation=vertical]:w-px",
        className,
      )}
      {...props}
    />
  );
}

/** Names a set of related controls (`aria-label`); arrow keys go through it like the rest. */
function ToolbarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="toolbar-group"
      className={cn("flex items-center gap-1 group-data-[orientation=vertical]/toolbar:flex-col", className)}
      {...props}
    />
  );
}

function ToolbarToggleGroup({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive.ToggleGroup>) {
  return (
    <ToolbarPrimitive.ToggleGroup
      data-slot="toolbar-toggle-group"
      className={cn("flex items-center gap-1 group-data-[orientation=vertical]/toolbar:flex-col", className)}
      {...props}
    />
  );
}

function ToolbarToggleItem({
  className,
  variant,
  size = "sm",
  ...props
}: React.ComponentProps<typeof ToolbarPrimitive.ToggleItem> & VariantProps<typeof toggleVariants>) {
  return (
    <ToolbarPrimitive.ToggleItem
      data-slot="toolbar-toggle-item"
      className={cn(toggleVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Toolbar, ToolbarButton, ToolbarGroup, ToolbarLink, ToolbarSeparator, ToolbarToggleGroup, ToolbarToggleItem };
