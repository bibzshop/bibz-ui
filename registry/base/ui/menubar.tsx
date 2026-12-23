"use client";

import { Menubar as MenubarPrimitive } from "radix-ui";
/**
 * Menubar — a row of menus, as in a desktop app.
 * Parts: Menubar, MenubarMenu, Trigger, Content, Item, CheckboxItem, RadioGroup, RadioItem, Label, Separator, Shortcut, Sub, SubTrigger, SubContent.
 */
import type * as React from "react";
import {
  menuChevron,
  menuIndicator,
  menuLabel,
  menuRow,
  menuRowDestructive,
  menuSeparator,
  menuShortcut,
  menuSurface,
} from "@/registry/base/lib/overlay";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { CheckIcon, ChevronRightIcon, CircleIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Menubar({
  className,
  effect,
  children,
  ...props
}: React.ComponentProps<typeof MenubarPrimitive.Root> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <MenubarPrimitive.Root
      data-slot="menubar"
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "group/menubar relative flex h-9 items-center gap-1 rounded-(--nav-radius) border bg-surface-raised p-1 shadow-(--nav-shadow) surface-raised",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <SelectionMark
        data-slot="menubar-indicator"
        active='[data-slot="menubar-trigger"][data-state="open"]'
        follow={false}
        className="rounded-[max(0px,calc(var(--nav-radius)-4px))] bg-accent"
      />
      {children}
    </MenubarPrimitive.Root>
  );
}

function MenubarMenu({ ...props }: React.ComponentProps<typeof MenubarPrimitive.Menu>) {
  return <MenubarPrimitive.Menu data-slot="menubar-menu" {...props} />;
}

function MenubarGroup({ ...props }: React.ComponentProps<typeof MenubarPrimitive.Group>) {
  return <MenubarPrimitive.Group data-slot="menubar-group" {...props} />;
}

function MenubarPortal({ ...props }: React.ComponentProps<typeof MenubarPrimitive.Portal>) {
  return <MenubarPrimitive.Portal data-slot="menubar-portal" {...props} />;
}

function MenubarRadioGroup({ ...props }: React.ComponentProps<typeof MenubarPrimitive.RadioGroup>) {
  return <MenubarPrimitive.RadioGroup data-slot="menubar-radio-group" {...props} />;
}

function MenubarTrigger({ className, ...props }: React.ComponentProps<typeof MenubarPrimitive.Trigger>) {
  return (
    <MenubarPrimitive.Trigger
      data-slot="menubar-trigger"
      className={cn(
        "relative flex h-full cursor-default items-center rounded-[max(0px,calc(var(--nav-radius)-4px))] px-2.5 text-sm font-medium outline-hidden select-none transition-colors duration-fast hover:bg-accent/60 focus-visible:bg-accent focus-visible:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground group-data-indicator/menubar:data-[state=open]:bg-transparent disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

function MenubarContent({
  className,
  align = "start",
  alignOffset = -4,
  sideOffset = 8,
  collisionPadding = 8,
  effect,
  onFocusOutside,
  ...props
}: React.ComponentProps<typeof MenubarPrimitive.Content> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <MenubarPortal>
      <MenubarPrimitive.Content
        data-slot="menubar-content"
        data-fx-surface=""
        align={align}
        alignOffset={alignOffset}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        {...effectProps(effect)}
        className={cn(
          menuSurface,
          "min-w-48 max-h-(--radix-menubar-content-available-height) origin-(--radix-menubar-content-transform-origin)",
          effectClass(effect),
          className,
        )}
        onFocusOutside={(event) => {
          onFocusOutside?.(event);
          // The menu next door has just taken focus: the one still leaving must not close the whole bar.
          if (event.target instanceof Element && event.target.closest('[data-slot="menubar-content"]'))
            event.preventDefault();
        }}
        {...props}
      />
    </MenubarPortal>
  );
}

function MenubarItem({
  className,
  inset,
  variant = "default",
  ...props
}: React.ComponentProps<typeof MenubarPrimitive.Item> & {
  inset?: boolean;
  variant?: "default" | "destructive";
}) {
  return (
    <MenubarPrimitive.Item
      data-slot="menubar-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(menuRow, menuRowDestructive, className)}
      {...props}
    />
  );
}

function MenubarCheckboxItem({
  className,
  children,
  checked,
  ...props
}: React.ComponentProps<typeof MenubarPrimitive.CheckboxItem>) {
  return (
    <MenubarPrimitive.CheckboxItem
      data-slot="menubar-checkbox-item"
      className={cn(menuRow, "pl-8", className)}
      checked={checked}
      {...props}
    >
      <span className={menuIndicator}>
        <MenubarPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </MenubarPrimitive.ItemIndicator>
      </span>
      {children}
    </MenubarPrimitive.CheckboxItem>
  );
}

function MenubarRadioItem({ className, children, ...props }: React.ComponentProps<typeof MenubarPrimitive.RadioItem>) {
  return (
    <MenubarPrimitive.RadioItem data-slot="menubar-radio-item" className={cn(menuRow, "pl-8", className)} {...props}>
      <span className={menuIndicator}>
        <MenubarPrimitive.ItemIndicator>
          <CircleIcon className="size-2 fill-current" />
        </MenubarPrimitive.ItemIndicator>
      </span>
      {children}
    </MenubarPrimitive.RadioItem>
  );
}

function MenubarLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof MenubarPrimitive.Label> & {
  inset?: boolean;
}) {
  return (
    <MenubarPrimitive.Label
      data-slot="menubar-label"
      data-inset={inset}
      className={cn(menuLabel, className)}
      {...props}
    />
  );
}

function MenubarSeparator({ className, ...props }: React.ComponentProps<typeof MenubarPrimitive.Separator>) {
  return (
    <MenubarPrimitive.Separator data-slot="menubar-separator" className={cn(menuSeparator, className)} {...props} />
  );
}

function MenubarShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="menubar-shortcut" className={cn(menuShortcut, className)} {...props} />;
}

function MenubarSub({ ...props }: React.ComponentProps<typeof MenubarPrimitive.Sub>) {
  return <MenubarPrimitive.Sub data-slot="menubar-sub" {...props} />;
}

function MenubarSubTrigger({
  className,
  inset,
  children,
  ...props
}: React.ComponentProps<typeof MenubarPrimitive.SubTrigger> & {
  inset?: boolean;
}) {
  return (
    <MenubarPrimitive.SubTrigger
      data-slot="menubar-sub-trigger"
      data-inset={inset}
      className={cn(menuRow, className)}
      {...props}
    >
      {children}
      <ChevronRightIcon className={menuChevron} />
    </MenubarPrimitive.SubTrigger>
  );
}

function MenubarSubContent({
  className,
  alignOffset = -5,
  collisionPadding = 8,
  effect,
  ...props
}: React.ComponentProps<typeof MenubarPrimitive.SubContent> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    // Portalled: a translucent style's backdrop filter would trap it inside its parent menu.
    <MenubarPrimitive.Portal forceMount={props.forceMount}>
      <MenubarPrimitive.SubContent
        data-slot="menubar-sub-content"
        data-fx-surface=""
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        {...effectProps(effect)}
        className={cn(
          menuSurface,
          "max-h-(--radix-menubar-content-available-height) origin-(--radix-menubar-content-transform-origin)",
          effectClass(effect),
          className,
        )}
        {...props}
      />
    </MenubarPrimitive.Portal>
  );
}

export {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarPortal,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
};
