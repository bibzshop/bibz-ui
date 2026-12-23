"use client";

/**
 * Toolbar — a row (or column) of controls with one tab stop: arrow keys move
 * between them, Home/End jump to the ends.
 * Props: `orientation` (horizontal | vertical), `loop` (default true), `dir`, `effect`.
 * Parts: Toolbar, ToolbarButton (`variant`, `size`, `asChild`), ToolbarLink,
 * ToolbarSeparator, ToolbarGroup, ToolbarToggleGroup (`type`, `value`,
 * `onValueChange`) and ToolbarToggleItem (`value`, `variant`, `size`).
 *
 * Base UI twin of `toolbar.tsx` (docs/primitives.md): Toolbar, with ToggleGroup and
 * Toggle for the toggle parts; Radix's props and `data-state="on" | "off"` are kept.
 */
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import type { VariantProps } from "class-variance-authority";
import type * as React from "react";

import { buttonVariants } from "@/registry/base/ui/button";
import { toggleVariants } from "@/registry/base/ui/toggle";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Orientation = "horizontal" | "vertical";

const ITEMS = "button:not(:disabled),a[href],input:not(:disabled)";

/** Home and End, which Base UI's toolbar leaves to the browser: the first or last control (not inside a field). */
function focusEnd(event: React.KeyboardEvent<HTMLDivElement>) {
  if ((event.key !== "Home" && event.key !== "End") || event.target instanceof HTMLInputElement) return;
  const toolbar = event.currentTarget;
  const items = [...toolbar.querySelectorAll<HTMLElement>(ITEMS)].filter(
    (item) => item.closest("[data-slot=toolbar]") === toolbar,
  );
  const target = event.key === "Home" ? items[0] : items.at(-1);
  if (!target) return;
  event.preventDefault();
  target.focus();
}

function Toolbar({
  className,
  orientation = "horizontal",
  loop = true,
  dir,
  asChild,
  children,
  effect,
  onKeyDown,
  ...props
}: Omit<React.ComponentProps<"div">, "dir"> & {
  orientation?: Orientation;
  loop?: boolean;
  dir?: "ltr" | "rtl";
  asChild?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <ToolbarPrimitive.Root
      data-slot="toolbar"
      orientation={orientation}
      loopFocus={loop}
      dir={dir}
      {...effectProps(effect)}
      className={cn(
        "group/toolbar flex w-fit max-w-full items-center gap-1 overflow-x-auto [scrollbar-width:none] *:shrink-0 rounded-(--card-radius) border border-line bg-surface-raised surface-raised p-1 text-foreground shadow-(--card-shadow) data-[orientation=vertical]:flex-col",
        effectClass(effect),
        className,
      )}
      onKeyDown={(event: React.KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) focusEnd(event);
      }}
      render={renderPart("div", { asChild, children })}
      {...props}
    >
      {asChild ? undefined : children}
    </ToolbarPrimitive.Root>
  );
}

function ToolbarButton({
  className,
  variant = "ghost",
  size = "sm",
  asChild,
  children,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  return (
    <ToolbarPrimitive.Button
      data-slot="toolbar-button"
      data-variant={variant}
      data-size={size}
      focusableWhenDisabled={false}
      nativeButton={!asChild}
      className={cn(buttonVariants({ variant, size }), className)}
      render={renderPart("button", { asChild, children })}
      {...props}
    >
      {asChild ? undefined : children}
    </ToolbarPrimitive.Button>
  );
}

function ToolbarLink({ className, asChild, children, ...props }: React.ComponentProps<"a"> & { asChild?: boolean }) {
  return (
    <ToolbarPrimitive.Link
      data-slot="toolbar-link"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-(--button-radius) px-2 text-sm font-medium text-muted-foreground underline-offset-4 transition-colors duration-fast outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      render={renderPart("a", { asChild, children })}
      {...props}
    >
      {asChild ? undefined : children}
    </ToolbarPrimitive.Link>
  );
}

function ToolbarSeparator({
  className,
  decorative: _decorative,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & { orientation?: Orientation; decorative?: boolean }) {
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
    <ToolbarPrimitive.Group
      data-slot="toolbar-group"
      className={cn("flex items-center gap-1 group-data-[orientation=vertical]/toolbar:flex-col", className)}
      {...props}
    />
  );
}

type ToggleGroupValue =
  | { type: "single"; value?: string; defaultValue?: string; onValueChange?(value: string): void }
  | { type: "multiple"; value?: string[]; defaultValue?: string[]; onValueChange?(value: string[]): void };

const asArray = (value: string | string[] | undefined) =>
  value === undefined ? undefined : Array.isArray(value) ? value : value === "" ? [] : [value];

function ToolbarToggleGroup({
  className,
  type,
  value,
  defaultValue,
  onValueChange,
  disabled,
  rovingFocus: _rovingFocus,
  loop: _loop,
  orientation: _orientation,
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue" | "dir"> &
  ToggleGroupValue & {
    disabled?: boolean;
    rovingFocus?: boolean;
    loop?: boolean;
    orientation?: Orientation;
    dir?: "ltr" | "rtl";
  }) {
  return (
    <ToggleGroup
      data-slot="toolbar-toggle-group"
      multiple={type === "multiple"}
      value={asArray(value)}
      defaultValue={asArray(defaultValue)}
      onValueChange={(next: string[]) => {
        if (type === "multiple") (onValueChange as ((value: string[]) => void) | undefined)?.(next);
        else (onValueChange as ((value: string) => void) | undefined)?.(next[0] ?? "");
      }}
      disabled={disabled}
      className={cn("flex items-center gap-1 group-data-[orientation=vertical]/toolbar:flex-col", className)}
      {...props}
    />
  );
}

function ToolbarToggleItem({
  className,
  variant,
  size = "sm",
  value,
  disabled,
  asChild,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof toggleVariants> & { value: string; disabled?: boolean; asChild?: boolean }) {
  return (
    <ToolbarPrimitive.Button
      data-slot="toolbar-toggle-item"
      focusableWhenDisabled={false}
      disabled={disabled}
      className={cn(toggleVariants({ variant, size }), className)}
      render={
        <Toggle
          value={value}
          render={renderPart("button", { asChild, children }, (state: { pressed: boolean }) => ({
            "data-state": state.pressed ? "on" : "off",
          }))}
        />
      }
      {...props}
    >
      {asChild ? undefined : children}
    </ToolbarPrimitive.Button>
  );
}

export { Toolbar, ToolbarButton, ToolbarGroup, ToolbarLink, ToolbarSeparator, ToolbarToggleGroup, ToolbarToggleItem };
