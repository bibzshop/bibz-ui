"use client";

/**
 * Menubar — a row of menus, as in a desktop app.
 * Parts: Menubar, MenubarMenu, Trigger, Content, Item, CheckboxItem, RadioGroup, RadioItem, Label, Separator, Shortcut, Sub, SubTrigger, SubContent.
 *
 * UI SDK twin of `menubar.tsx` (docs/primitives.md): same parts, props, classes and
 * `data-slot`s. Radix's `data-state`, `--radix-menubar-*` variables, item `onSelect`
 * (`preventDefault()` keeps the menu open), `textValue` and content handlers (`onCloseAutoFocus`,
 * `onEscapeKeyDown`, `onInteractOutside`, `onPointerDownOutside`) are kept. `dir` and
 * `avoidCollisions` are ignored; a per-side `collisionPadding` is not supported. The root's
 * `value`/`defaultValue`/`onValueChange` (which menu is open) are not supported: each
 * MenubarMenu keeps its own open state.
 */
import {
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuItemIndicator,
  Menu as MenuPrimitive,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { Menubar as MenubarPrimitive } from "@ui-sdk/react/menubar";
import * as React from "react";

import { CheckIcon, ChevronRightIcon, CircleIcon } from "@/registry/core/lib/icons";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";
/** What Radix passes to `onInteractOutside` and `onPointerDownOutside`: the outside target, cancellable. */
type DismissEvent = Event & { target: EventTarget | null };
interface DismissHandlers {
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onInteractOutside?: (event: DismissEvent) => void;
  onPointerDownOutside?: (event: DismissEvent) => void;
}
interface ContentProps extends Omit<React.ComponentProps<"div">, "dir">, DismissHandlers {
  "data-slot"?: string;
  side?: Side;
  align?: Align;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number | Partial<Record<Side, number>>;
  avoidCollisions?: boolean;
  sticky?: "partial" | "always";
  hideWhenDetached?: boolean;
  arrowPadding?: number;
  loop?: boolean;
  forceMount?: true;
  onCloseAutoFocus?: (event: Event) => void;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}
type ItemProps = Omit<React.ComponentProps<"div">, "onSelect" | "defaultValue"> & {
  "data-slot"?: string;
  asChild?: boolean;
  disabled?: boolean;
  textValue?: string;
  onSelect?: (event: Event) => void;
};

const MenuContext = React.createContext<{
  open: boolean;
  trigger: React.RefObject<HTMLElement | null>;
  keepOpen: React.RefObject<boolean>;
  dismiss: React.RefObject<DismissHandlers>;
} | null>(null);

/**
 * Whether the nearest Sub is open. Content takes `data-state` from the twin's own open state,
 * not UI SDK's: UI SDK starts waiting for the exit animation as its state flips, before React
 * would write `data-state="closed"` from it, and the content would vanish without animating.
 */
const SubContext = React.createContext(false);

/** A cancellable stand-in for Radix's custom events: `preventDefault()` keeps the menu open. */
function dismissEvent(source: Event | undefined): DismissEvent {
  let prevented = false;
  return {
    target: source?.target ?? null,
    detail: { originalEvent: source },
    get defaultPrevented() {
      return prevented;
    },
    preventDefault() {
      prevented = true;
    },
  } as unknown as DismissEvent;
}

/** Radix's `onSelect` event: `menu.itemSelect`, dispatched on the item, cancellable. */
function selectEvent(item: HTMLElement, originalEvent: Event, onSelect: (event: Event) => void) {
  const event = new CustomEvent("menu.itemSelect", { bubbles: true, cancelable: true, detail: { originalEvent } });
  item.addEventListener("menu.itemSelect", onSelect, { once: true });
  item.dispatchEvent(event);
  return event.defaultPrevented;
}

/** Radix's `onSelect` on a plain item, from UI SDK's: the handler gets Radix's event, not the press itself. */
function itemSelect(onSelect: ((event: Event) => void) | undefined) {
  if (!onSelect) return undefined;
  return (event: Event) => {
    const item = event.target instanceof Element ? event.target.closest<HTMLElement>("[role^='menuitem']") : null;
    if (!item) onSelect(event);
    else if (selectEvent(item, event, onSelect)) event.preventDefault();
  };
}

/**
 * `onSelect` for checkbox and radio items, which UI SDK gives none: it runs on the press, before
 * the item toggles, and `preventDefault()` cancels the close in the root's `onOpenChange`.
 */
function useSelect(onSelect: ((event: Event) => void) | undefined, disabled: boolean | undefined) {
  const context = React.useContext(MenuContext);
  if (!onSelect || disabled) return {};
  const run = (event: React.MouseEvent<HTMLElement>) => {
    if (selectEvent(event.currentTarget, event.nativeEvent, onSelect) && context) {
      context.keepOpen.current = true;
      setTimeout(() => {
        context.keepOpen.current = false;
      });
    }
  };
  // A key press reaches the item as a click too.
  return { onClickCapture: run };
}

/** Radix's content swallows Tab: focus stays in the menu. */
const trapTab = (event: React.KeyboardEvent) => {
  if (event.key === "Tab") event.preventDefault();
};

const slot = (name: string) => () => ({ "data-slot": name });

const checkedState = (state: { checked: boolean }) => ({ "data-state": state.checked ? "checked" : "unchecked" });

/**
 * Radix's content style: no focus outline (the content takes focus when opened by pointer). The
 * exit animation holds its last frame: UI SDK removes the content a frame after it ends.
 */
const contentStyle = (style: React.CSSProperties | undefined) =>
  ({
    outline: "none",
    animationFillMode: "forwards",
    "--radix-menubar-content-transform-origin": "var(--transform-origin)",
    "--radix-menubar-content-available-height": "var(--available-height)",
    "--radix-menubar-content-available-width": "var(--available-width)",
    "--radix-menubar-trigger-width": "var(--anchor-width)",
    "--radix-menubar-trigger-height": "var(--anchor-height)",
    ...style,
  }) as React.CSSProperties;

function Menubar({
  className,
  effect,
  loop = true,
  dir: _dir,
  value: _value,
  defaultValue: _defaultValue,
  onValueChange: _onValueChange,
  "data-slot": dataSlot = "menubar",
  ...props
}: Omit<React.ComponentProps<"div">, "dir" | "defaultValue"> & {
  "data-slot"?: string;
  loop?: boolean;
  dir?: "ltr" | "rtl";
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  return (
    <MenubarPrimitive
      data-fx-surface=""
      modal={false}
      loop={loop}
      {...effectProps(effect)}
      className={cn(
        "flex h-9 items-center gap-1 rounded-(--nav-radius) border bg-surface-raised p-1 shadow-(--nav-shadow) surface-raised",
        effectClass(effect),
        className,
      )}
      render={renderPart("div", {}, slot(dataSlot))}
      {...props}
    />
  );
}

function MenubarMenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  value: _value,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  value?: string;
  children?: React.ReactNode;
}) {
  const trigger = React.useRef<HTMLElement | null>(null);
  const keepOpen = React.useRef(false);
  const dismiss = React.useRef<DismissHandlers>({});
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const context = React.useMemo(() => ({ open, trigger, keepOpen, dismiss }), [open]);
  return (
    <MenuContext.Provider value={context}>
      <MenuPrimitive
        open={open}
        onOpenChange={(next, details) => {
          if (!next) {
            const { onEscapeKeyDown, onInteractOutside, onPointerDownOutside } = dismiss.current;
            if (details.reason === "item-press" && keepOpen.current) {
              keepOpen.current = false;
              return details.cancel();
            }
            if (details.reason === "escape-key" && onEscapeKeyDown) {
              onEscapeKeyDown(details.event as KeyboardEvent);
              if ((details.event as KeyboardEvent).defaultPrevented) return details.cancel();
            }
            if (details.reason === "outside-press" || details.reason === "focus-out") {
              const event = dismissEvent(details.event as Event | undefined);
              if (details.reason === "outside-press") onPointerDownOutside?.(event);
              onInteractOutside?.(event);
              if (event.defaultPrevented) return details.cancel();
            }
          }
          setUncontrolled(next);
          onOpenChange?.(next);
        }}
      >
        {children}
      </MenuPrimitive>
    </MenuContext.Provider>
  );
}

/** Content renders in the top layer: this part only keeps Radix's composition valid. */
function MenubarPortal({ children }: { children?: React.ReactNode; container?: Element | null; forceMount?: true }) {
  return <>{children}</>;
}

function MenubarTrigger({
  className,
  asChild,
  children,
  ref,
  "data-slot": dataSlot = "menubar-trigger",
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean; "data-slot"?: string }) {
  const context = React.useContext(MenuContext);
  const setRef = (node: HTMLButtonElement | null) => {
    if (context) context.trigger.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
  return (
    <MenuTrigger
      ref={setRef}
      className={cn(
        "flex items-center rounded-sm px-2 py-1 text-sm font-medium outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground",
        className,
      )}
      render={renderPart("button", { asChild, children }, (state: { open: boolean }) => ({
        ...openState(state),
        "data-slot": dataSlot,
      }))}
      {...props}
    >
      {asChild ? undefined : children}
    </MenuTrigger>
  );
}

/** Radix's focus contract on close: the handler runs, and focus returns to the trigger unless it called `preventDefault()`. */
function useCloseAutoFocus(onCloseAutoFocus: ((event: Event) => void) | undefined) {
  const context = React.useContext(MenuContext);
  const open = context?.open ?? false;
  const handler = React.useRef(onCloseAutoFocus);
  handler.current = onCloseAutoFocus;
  const wasOpen = React.useRef(open);
  React.useEffect(() => {
    if (!handler.current || open === wasOpen.current) return;
    wasOpen.current = open;
    if (open) return;
    const event = new Event("bibz.focus", { cancelable: true });
    handler.current(event);
    if (!event.defaultPrevented) context?.trigger.current?.focus({ preventScroll: true });
  }, [open, context]);
  return onCloseAutoFocus ? "none" : undefined;
}

function MenubarContent({
  className,
  style,
  side = "bottom",
  align = "start",
  sideOffset = 8,
  alignOffset = -4,
  collisionPadding = 0,
  avoidCollisions: _avoidCollisions,
  sticky: _sticky,
  hideWhenDetached: _hideWhenDetached,
  arrowPadding,
  loop: _loop,
  forceMount,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onInteractOutside,
  onPointerDownOutside,
  effect,
  "data-slot": dataSlot = "menubar-content",
  ...props
}: ContentProps) {
  const context = React.useContext(MenuContext);
  if (context) context.dismiss.current = { onEscapeKeyDown, onInteractOutside, onPointerDownOutside };
  const finalFocus = useCloseAutoFocus(onCloseAutoFocus);
  return (
    <MenuContent
      data-fx-surface=""
      side={side}
      align={align}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      collisionPadding={typeof collisionPadding === "number" ? collisionPadding : undefined}
      arrowPadding={arrowPadding}
      keepMounted={forceMount}
      finalFocus={finalFocus}
      onKeyDownCapture={trapTab}
      {...effectProps(effect)}
      className={cn(
        "z-50 min-w-[12rem] origin-(--radix-menubar-content-transform-origin) overflow-hidden rounded-(--overlay-radius) border bg-popover p-1 text-popover-foreground shadow-(--overlay-shadow) surface-overlay data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        effectClass(effect),
        className,
      )}
      style={contentStyle(style)}
      render={renderPart("div", {}, () => ({ ...openState({ open: context?.open }), "data-slot": dataSlot }))}
      {...props}
    />
  );
}

function MenubarGroup({
  asChild,
  children,
  "data-slot": dataSlot = "menubar-group",
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean; "data-slot"?: string }) {
  return (
    <MenuGroup render={renderPart("div", { asChild, children }, slot(dataSlot))} {...props}>
      {asChild ? undefined : children}
    </MenuGroup>
  );
}

function MenubarItem({
  className,
  inset,
  variant = "default",
  asChild,
  children,
  textValue,
  onSelect,
  "data-slot": dataSlot = "menubar-item",
  ...props
}: ItemProps & {
  inset?: boolean;
  variant?: "default" | "destructive";
}) {
  return (
    <MenuItem
      data-inset={inset}
      data-variant={variant}
      label={textValue}
      onSelect={itemSelect(onSelect)}
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[inset]:pl-8 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground data-[variant=destructive]:*:[svg]:text-destructive!",
        className,
      )}
      render={renderPart("div", { asChild, children }, slot(dataSlot))}
      {...props}
    >
      {asChild ? undefined : children}
    </MenuItem>
  );
}

function MenubarCheckboxItem({
  className,
  children,
  checked,
  onCheckedChange,
  disabled,
  textValue,
  onSelect,
  asChild: _asChild,
  "data-slot": dataSlot = "menubar-checkbox-item",
  ...props
}: ItemProps & {
  checked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
}) {
  const value = React.useId();
  return (
    <MenuCheckboxItem
      value={value}
      checked={checked === undefined ? undefined : checked === true}
      onCheckedChange={(next) => onCheckedChange?.(next)}
      closeOnSelect
      disabled={disabled}
      label={textValue}
      {...useSelect(onSelect, disabled)}
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-xs py-1.5 pr-2 pl-8 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      render={renderPart("div", {}, (state: { checked: boolean }) => ({
        ...checkedState(state),
        "data-slot": dataSlot,
      }))}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <MenuItemIndicator render={renderPart("span", {}, checkedState)}>
          <CheckIcon className="size-4" />
        </MenuItemIndicator>
      </span>
      {children}
    </MenuCheckboxItem>
  );
}

function MenubarRadioGroup({
  value,
  onValueChange,
  "data-slot": dataSlot = "menubar-radio-group",
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue"> & {
  "data-slot"?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}) {
  return (
    <MenuRadioGroup
      value={value}
      onValueChange={(next) => onValueChange?.(next)}
      render={renderPart("div", {}, slot(dataSlot))}
      {...props}
    />
  );
}

function MenubarRadioItem({
  className,
  children,
  value,
  disabled,
  textValue,
  onSelect,
  asChild: _asChild,
  "data-slot": dataSlot = "menubar-radio-item",
  ...props
}: ItemProps & { value: string }) {
  return (
    <MenuRadioItem
      value={value}
      closeOnSelect
      disabled={disabled}
      label={textValue}
      {...useSelect(onSelect, disabled)}
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-xs py-1.5 pr-2 pl-8 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      render={renderPart("div", {}, (state: { checked: boolean }) => ({
        ...checkedState(state),
        "data-slot": dataSlot,
      }))}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <MenuItemIndicator render={renderPart("span", {}, checkedState)}>
          <CircleIcon className="size-2 fill-current" />
        </MenuItemIndicator>
      </span>
      {children}
    </MenuRadioItem>
  );
}

/** Radix's Label is a plain element (not tied to a group), so it is one here too. */
function MenubarLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<"div"> & {
  inset?: boolean;
}) {
  return (
    <div
      data-slot="menubar-label"
      data-inset={inset}
      className={cn("px-2 py-1.5 text-sm font-medium data-[inset]:pl-8", className)}
      {...props}
    />
  );
}

function MenubarSeparator({
  className,
  "data-slot": dataSlot = "menubar-separator",
  ...props
}: React.ComponentProps<"div"> & { "data-slot"?: string }) {
  return (
    <MenuSeparator
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      render={renderPart("div", {}, slot(dataSlot))}
      {...props}
    />
  );
}

function MenubarShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="menubar-shortcut"
      className={cn("ml-auto text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    />
  );
}

function MenubarSub({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  return (
    <SubContext.Provider value={open}>
      <MenuSub
        open={open}
        onOpenChange={(next) => {
          setUncontrolled(next);
          onOpenChange?.(next);
        }}
      >
        {children}
      </MenuSub>
    </SubContext.Provider>
  );
}

function MenubarSubTrigger({
  className,
  inset,
  children,
  disabled,
  textValue: _textValue,
  asChild: _asChild,
  "data-slot": dataSlot = "menubar-sub-trigger",
  ...props
}: Omit<ItemProps, "onSelect"> & {
  inset?: boolean;
}) {
  return (
    <MenuSubTrigger
      data-inset={inset}
      disabled={disabled}
      className={cn(
        "flex cursor-default items-center rounded-sm px-2 py-1.5 text-sm outline-none select-none focus:bg-accent focus:text-accent-foreground data-[inset]:pl-8 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground",
        className,
      )}
      render={renderPart("div", {}, (state: { open: boolean }) => ({ ...openState(state), "data-slot": dataSlot }))}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto h-4 w-4" />
    </MenuSubTrigger>
  );
}

function MenubarSubContent({
  className,
  style,
  sideOffset = 0,
  alignOffset = 0,
  collisionPadding = 0,
  avoidCollisions: _avoidCollisions,
  sticky: _sticky,
  hideWhenDetached: _hideWhenDetached,
  arrowPadding,
  loop: _loop,
  forceMount,
  onEscapeKeyDown: _onEscapeKeyDown,
  onInteractOutside: _onInteractOutside,
  onPointerDownOutside: _onPointerDownOutside,
  effect,
  "data-slot": dataSlot = "menubar-sub-content",
  ...props
}: Omit<ContentProps, "side" | "align" | "onCloseAutoFocus">) {
  const subOpen = React.useContext(SubContext);
  return (
    <MenuSubContent
      data-fx-surface=""
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      collisionPadding={typeof collisionPadding === "number" ? collisionPadding : undefined}
      arrowPadding={arrowPadding}
      keepMounted={forceMount}
      onKeyDownCapture={trapTab}
      {...effectProps(effect)}
      className={cn(
        "z-50 min-w-[8rem] origin-(--radix-menubar-content-transform-origin) overflow-hidden rounded-(--overlay-radius) border bg-popover p-1 text-popover-foreground shadow-(--overlay-shadow) surface-overlay data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        effectClass(effect),
        className,
      )}
      style={contentStyle(style)}
      render={renderPart("div", {}, () => ({ ...openState({ open: subOpen }), "data-slot": dataSlot }))}
      {...props}
    />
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
