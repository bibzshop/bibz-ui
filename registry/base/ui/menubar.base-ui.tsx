"use client";

/**
 * Menubar — a row of menus, as in a desktop app.
 * Parts: Menubar, MenubarMenu, Trigger, Content, Item, CheckboxItem, RadioGroup, RadioItem, Label, Separator, Shortcut, Sub, SubTrigger, SubContent.
 *
 * Base UI twin of `menubar.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `data-state`, `--radix-menubar-*` variables, item `onSelect` (`preventDefault()`
 * keeps the menu open), `textValue` and content handlers (`onCloseAutoFocus`, `onEscapeKeyDown`,
 * `onInteractOutside`, `onPointerDownOutside`) are kept. `dir` is ignored, and the root's
 * `value`/`defaultValue`/`onValueChange` (which menu is open) are not supported: each
 * MenubarMenu keeps its own open state.
 */
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Menubar as MenubarPrimitive } from "@base-ui/react/menubar";
import * as React from "react";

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
type ItemProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  asChild?: boolean;
  disabled?: boolean;
  textValue?: string;
  onSelect?: (event: Event) => void;
};

const MenuContext = React.createContext<{
  keepOpen: React.RefObject<boolean>;
  dismiss: React.RefObject<DismissHandlers>;
} | null>(null);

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

/** Runs a Radix-style focus handler; `preventDefault()` in it means "leave focus alone". */
function focusHandler(handler: ((event: Event) => void) | undefined) {
  if (!handler) return undefined;
  return () => {
    const event = new Event("bibz.focus", { cancelable: true });
    handler(event);
    return !event.defaultPrevented;
  };
}

/**
 * Radix's `onSelect`: a cancellable `menu.itemSelect` event dispatched on the item. When the
 * handler prevents it, the close the click asks for is cancelled in the root's `onOpenChange`.
 */
function useSelect(onSelect: ((event: Event) => void) | undefined, disabled: boolean | undefined) {
  const context = React.useContext(MenuContext);
  if (!onSelect || disabled) return undefined;
  return (event: React.MouseEvent<HTMLElement>) => {
    const item = event.currentTarget;
    const select = new CustomEvent("menu.itemSelect", {
      bubbles: true,
      cancelable: true,
      detail: { originalEvent: event.nativeEvent },
    });
    item.addEventListener("menu.itemSelect", onSelect, { once: true });
    item.dispatchEvent(select);
    if (select.defaultPrevented && context) {
      context.keepOpen.current = true;
      setTimeout(() => {
        context.keepOpen.current = false;
      });
    }
  };
}

/**
 * Radix's typeahead text: `textValue`, else the item's trimmed text (Base UI would match the
 * untrimmed text, so an item starting with an icon and a space would never match).
 */
function useLabel(textValue: string | undefined, ref: React.Ref<HTMLDivElement> | undefined) {
  const node = React.useRef<HTMLDivElement | null>(null);
  const [text, setText] = React.useState<string>();
  React.useLayoutEffect(() => {
    if (textValue === undefined) setText(node.current?.textContent?.trim());
  });
  const setRef = (element: HTMLDivElement | null) => {
    node.current = element;
    if (typeof ref === "function") ref(element);
    else if (ref) ref.current = element;
  };
  return { label: textValue ?? text, ref: setRef };
}

/**
 * Radix's initial focus: a pointer open focuses the content itself (Base UI would focus its first
 * tabbable element, like a button inside it), a key open the first item. `initialFocus` is a
 * Popup prop Base UI does not type yet, so it is spread.
 */
function useInitialFocus(ref: React.Ref<HTMLDivElement> | undefined) {
  const node = React.useRef<HTMLDivElement | null>(null);
  return {
    ref: (element: HTMLDivElement | null) => {
      node.current = element;
      if (typeof ref === "function") ref(element);
      else if (ref) ref.current = element;
    },
    initialFocus: (type: string) => (type === "keyboard" ? false : node.current),
  };
}

/** Radix's menu content swallows Tab: focus stays in the menu. */
const trapTab = (event: React.KeyboardEvent) => {
  if (event.key === "Tab") event.preventDefault();
};

/** Radix flips the side and shifts along it; Base UI flips the alignment by default. */
const SHIFT = { side: "flip", align: "shift" } as const;
const NO_COLLISIONS = { side: "none", align: "none" } as const;

const radixSide = (side: string) => (side === "inline-end" ? "right" : side === "inline-start" ? "left" : side);

const contentState = (state: { open: boolean; side: string; align: string }) => ({
  ...openState(state),
  "data-side": radixSide(state.side),
  "data-align": state.align,
});

/** Radix's content style: no focus outline (the content takes focus when opened by pointer). */
const contentStyle = (style: React.CSSProperties | undefined) =>
  ({
    outline: "none",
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
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "dir" | "defaultValue"> & {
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
      data-slot="menubar"
      data-fx-surface=""
      modal={false}
      loopFocus={loop}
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
    </MenubarPrimitive>
  );
}

function MenubarMenu({
  open,
  defaultOpen,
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
  const keepOpen = React.useRef(false);
  const dismiss = React.useRef<DismissHandlers>({});
  const context = React.useMemo(() => ({ keepOpen, dismiss }), []);
  return (
    <MenuContext.Provider value={context}>
      <MenuPrimitive.Root
        open={open}
        defaultOpen={defaultOpen}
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
              const event = dismissEvent(details.event);
              if (details.reason === "outside-press") onPointerDownOutside?.(event);
              onInteractOutside?.(event);
              if (event.defaultPrevented) return details.cancel();
            }
          }
          onOpenChange?.(next);
        }}
      >
        {children}
      </MenuPrimitive.Root>
    </MenuContext.Provider>
  );
}

/** Content already renders in a portal: this part only keeps Radix's composition valid. */
function MenubarPortal({ children }: { children?: React.ReactNode; container?: Element | null; forceMount?: true }) {
  return <>{children}</>;
}

function MenubarTrigger({
  className,
  asChild,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const nativeButton = !(
    asChild &&
    React.isValidElement(children) &&
    typeof children.type === "string" &&
    children.type !== "button"
  );
  return (
    <MenuPrimitive.Trigger
      data-slot="menubar-trigger"
      nativeButton={nativeButton}
      className={cn(
        "relative flex h-full cursor-default items-center rounded-[max(0px,calc(var(--nav-radius)-4px))] px-2.5 text-sm font-medium outline-hidden select-none transition-colors duration-fast hover:bg-accent/60 focus-visible:bg-accent focus-visible:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground group-data-indicator/menubar:data-[state=open]:bg-transparent disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
      render={renderPart("button", { asChild, children }, openState)}
      {...props}
    >
      {asChild ? undefined : children}
    </MenuPrimitive.Trigger>
  );
}

function MenubarContent({
  className,
  style,
  side = "bottom",
  align = "start",
  sideOffset = 8,
  alignOffset = -4,
  collisionPadding = 8,
  avoidCollisions = true,
  sticky,
  hideWhenDetached: _hideWhenDetached,
  arrowPadding,
  loop: _loop,
  forceMount,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onInteractOutside,
  onPointerDownOutside,
  effect,
  ref,
  ...props
}: ContentProps) {
  const context = React.useContext(MenuContext);
  const focus = useInitialFocus(ref);
  if (context) context.dismiss.current = { onEscapeKeyDown, onInteractOutside, onPointerDownOutside };
  return (
    <MenuPrimitive.Portal keepMounted={forceMount}>
      <MenuPrimitive.Positioner
        className="z-50"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionAvoidance={avoidCollisions ? SHIFT : NO_COLLISIONS}
        sticky={sticky === "always"}
        arrowPadding={arrowPadding}
      >
        <MenuPrimitive.Popup
          data-slot="menubar-content"
          data-fx-surface=""
          {...focus}
          finalFocus={focusHandler(onCloseAutoFocus)}
          onKeyDownCapture={trapTab}
          {...effectProps(effect)}
          className={cn(
            menuSurface,
            "min-w-48 max-h-(--radix-menubar-content-available-height) origin-(--radix-menubar-content-transform-origin)",
            effectClass(effect),
            className,
          )}
          style={contentStyle(style)}
          render={renderPart("div", {}, contentState)}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

function MenubarGroup({ asChild, children, ...props }: React.ComponentProps<"div"> & { asChild?: boolean }) {
  return (
    <MenuPrimitive.Group data-slot="menubar-group" render={renderPart("div", { asChild, children })} {...props}>
      {asChild ? undefined : children}
    </MenuPrimitive.Group>
  );
}

function MenubarItem({
  className,
  inset,
  variant = "default",
  asChild,
  children,
  disabled,
  textValue,
  onSelect,
  onClickCapture,
  ref,
  ...props
}: ItemProps & {
  inset?: boolean;
  variant?: "default" | "destructive";
}) {
  const select = useSelect(onSelect, disabled);
  const label = useLabel(textValue, ref);
  return (
    <MenuPrimitive.Item
      data-slot="menubar-item"
      data-inset={inset}
      data-variant={variant}
      disabled={disabled}
      ref={label.ref}
      label={label.label}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        select?.(event);
      }}
      className={cn(menuRow, menuRowDestructive, className)}
      render={renderPart("div", { asChild, children })}
      {...props}
    >
      {asChild ? undefined : children}
    </MenuPrimitive.Item>
  );
}

const checkedState = (state: { checked: boolean }) => ({ "data-state": state.checked ? "checked" : "unchecked" });

function MenubarCheckboxItem({
  className,
  children,
  checked,
  onCheckedChange,
  disabled,
  textValue,
  onSelect,
  onClickCapture,
  asChild: _asChild,
  ref,
  ...props
}: ItemProps & {
  checked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
}) {
  const select = useSelect(onSelect, disabled);
  const label = useLabel(textValue, ref);
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="menubar-checkbox-item"
      checked={checked === undefined ? undefined : checked === true}
      onCheckedChange={(next) => onCheckedChange?.(next)}
      closeOnClick
      disabled={disabled}
      ref={label.ref}
      label={label.label}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        select?.(event);
      }}
      className={cn(menuRow, "pl-8", className)}
      render={renderPart("div", {}, checkedState)}
      {...props}
    >
      <span className={menuIndicator}>
        <MenuPrimitive.CheckboxItemIndicator render={renderPart("span", {}, checkedState)}>
          <CheckIcon className="size-4" />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  );
}

function MenubarRadioGroup({
  value,
  onValueChange,
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue"> & {
  value?: string;
  onValueChange?: (value: string) => void;
}) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="menubar-radio-group"
      value={value}
      onValueChange={(next: string) => onValueChange?.(next)}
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
  onClickCapture,
  asChild: _asChild,
  ref,
  ...props
}: ItemProps & { value: string }) {
  const select = useSelect(onSelect, disabled);
  const label = useLabel(textValue, ref);
  return (
    <MenuPrimitive.RadioItem
      data-slot="menubar-radio-item"
      value={value}
      closeOnClick
      disabled={disabled}
      ref={label.ref}
      label={label.label}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        select?.(event);
      }}
      className={cn(menuRow, "pl-8", className)}
      render={renderPart("div", {}, checkedState)}
      {...props}
    >
      <span className={menuIndicator}>
        <MenuPrimitive.RadioItemIndicator render={renderPart("span", {}, checkedState)}>
          <CircleIcon className="size-2 fill-current" />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </MenuPrimitive.RadioItem>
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
  return <div data-slot="menubar-label" data-inset={inset} className={cn(menuLabel, className)} {...props} />;
}

function MenubarSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return <MenuPrimitive.Separator data-slot="menubar-separator" className={cn(menuSeparator, className)} {...props} />;
}

function MenubarShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="menubar-shortcut" className={cn(menuShortcut, className)} {...props} />;
}

function MenubarSub({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <MenuPrimitive.SubmenuRoot open={open} defaultOpen={defaultOpen} onOpenChange={(next) => onOpenChange?.(next)}>
      {children}
    </MenuPrimitive.SubmenuRoot>
  );
}

function MenubarSubTrigger({
  className,
  inset,
  children,
  disabled,
  textValue,
  asChild: _asChild,
  ref,
  ...props
}: Omit<ItemProps, "onSelect"> & {
  inset?: boolean;
}) {
  const label = useLabel(textValue, ref);
  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="menubar-sub-trigger"
      data-inset={inset}
      disabled={disabled}
      ref={label.ref}
      label={label.label}
      className={cn(menuRow, className)}
      render={renderPart("div", {}, openState)}
      {...props}
    >
      {children}
      <ChevronRightIcon className={menuChevron} />
    </MenuPrimitive.SubmenuTrigger>
  );
}

function MenubarSubContent({
  className,
  style,
  sideOffset = 0,
  alignOffset = -5,
  collisionPadding = 8,
  avoidCollisions = true,
  sticky,
  hideWhenDetached: _hideWhenDetached,
  arrowPadding,
  loop: _loop,
  forceMount,
  onEscapeKeyDown: _onEscapeKeyDown,
  onInteractOutside: _onInteractOutside,
  onPointerDownOutside: _onPointerDownOutside,
  effect,
  ...props
}: Omit<ContentProps, "side" | "align" | "onCloseAutoFocus">) {
  return (
    <MenuPrimitive.Portal keepMounted={forceMount}>
      <MenuPrimitive.Positioner
        className="z-50"
        side="right"
        align="start"
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        collisionAvoidance={avoidCollisions ? SHIFT : NO_COLLISIONS}
        sticky={sticky === "always"}
        arrowPadding={arrowPadding}
      >
        <MenuPrimitive.Popup
          data-slot="menubar-sub-content"
          data-fx-surface=""
          onKeyDownCapture={trapTab}
          {...effectProps(effect)}
          className={cn(
            menuSurface,
            "max-h-(--radix-menubar-content-available-height) origin-(--radix-menubar-content-transform-origin)",
            effectClass(effect),
            className,
          )}
          style={contentStyle(style)}
          render={renderPart("div", {}, contentState)}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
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
