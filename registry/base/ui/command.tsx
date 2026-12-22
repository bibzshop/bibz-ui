"use client";

import { Command as CommandPrimitive } from "cmdk";
/**
 * Command — a searchable list of commands (cmdk), inline or in a dialog.
 * Parts: Command, CommandDialog, Input, List, Empty, Group, Item, Separator, Shortcut.
 */
import type * as React from "react";
import { menuShortcut } from "@/registry/base/lib/overlay";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/registry/base/ui/dialog";
import { SearchIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

function Command({
  className,
  effect,
  ...props
}: React.ComponentProps<typeof CommandPrimitive> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <CommandPrimitive
      data-slot="command"
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "flex h-full w-full flex-col overflow-hidden rounded-[max(0px,calc(var(--overlay-radius)-1px))] bg-popover text-popover-foreground surface-overlay",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

/** What the list inside a `CommandDialog` takes: its filter, the highlighted value, how the keys move. */
type CommandBehaviour = Pick<
  React.ComponentProps<typeof CommandPrimitive>,
  | "label"
  | "shouldFilter"
  | "filter"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "loop"
  | "disablePointerSelection"
  | "vimBindings"
>;

function CommandDialog({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  className,
  showCloseButton = true,
  effect,
  label,
  shouldFilter,
  filter,
  value,
  defaultValue,
  onValueChange,
  loop,
  disablePointerSelection,
  vimBindings,
  ...props
}: React.ComponentProps<typeof Dialog> &
  CommandBehaviour & {
    title?: string;
    description?: string;
    className?: string;
    showCloseButton?: boolean;
    /** Material surface effect modifier. */
    effect?: EffectProp;
  }) {
  return (
    <Dialog {...props}>
      {/* Held near the top: the palette does not jump when the results get fewer. */}
      <DialogContent
        className={cn("top-4 translate-y-0 gap-0 overflow-hidden p-0 sm:top-[14vh] sm:max-w-xl", className)}
        showCloseButton={showCloseButton}
        effect={effect}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {/* Transparent: the palette IS the dialog's floating pane, so a
            translucent style frosts it instead of a popover-grey card sitting
            inside the pane. */}
        <Command
          {...{ label, shouldFilter, filter, value, defaultValue, onValueChange, loop, vimBindings }}
          disablePointerSelection={disablePointerSelection}
          className={cn(
            "bg-transparent **:data-[slot=command-input-wrapper]:h-13 **:data-[slot=command-input-wrapper]:px-4 **:data-[slot=command-item]:min-h-10 **:data-[slot=command-item]:px-3 **:data-[slot=command-list]:max-h-[min(24rem,60dvh)] [&_[cmdk-group-heading]]:px-3",
            showCloseButton && "**:data-[slot=command-input-wrapper]:pr-12",
          )}
        >
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
      <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
      <CommandPrimitive.Input
        data-slot="command-input"
        className={cn(
          "h-full w-full min-w-0 bg-transparent text-sm outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
    </div>
  );
}

function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn("max-h-80 scroll-py-1 overflow-x-hidden overflow-y-auto overscroll-contain", className)}
      {...props}
    />
  );
}

function CommandEmpty({ ...props }: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className="py-8 text-center text-sm text-muted-foreground"
      {...props}
    />
  );
}

function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        "overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function CommandSeparator({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Separator>) {
  return (
    // Hidden from assistive tech: a listbox may only hold options and groups.
    <CommandPrimitive.Separator
      aria-hidden
      data-slot="command-separator"
      className={cn("-mx-1 h-px bg-border", className)}
      {...props}
    />
  );
}

function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "relative flex min-h-8 cursor-default items-center gap-2 rounded-[max(0px,calc(var(--overlay-radius)-4px))] px-2 py-1.5 text-sm pointer-coarse:min-h-10 outline-hidden select-none data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function CommandShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="command-shortcut" className={cn(menuShortcut, className)} {...props} />;
}

export {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
};
