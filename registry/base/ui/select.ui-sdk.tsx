"use client";

/**
 * Select — pick one value from a list.
 * Parts: Select, SelectTrigger (`size`), SelectValue, SelectContent, SelectGroup, SelectLabel, SelectItem, SelectSeparator.
 *
 * UI SDK twin of `select.tsx` (docs/primitives.md): same parts, props and classes, with Radix's
 * `data-state`, `--radix-select-*` variables and both positions (`item-aligned` is UI SDK's
 * `alignItemWithTrigger`). As on Radix, `SelectValue` shows the selected item's text, markup
 * included, from a detached copy of the items while the list is closed (as Radix does).
 */
import {
  SelectContent as SelectContentPrimitive,
  SelectGroupLabel as SelectGroupLabelPrimitive,
  SelectGroup as SelectGroupPrimitive,
  SelectItemIndicator as SelectItemIndicatorPrimitive,
  SelectItem as SelectItemPrimitive,
  SelectItemText as SelectItemTextPrimitive,
  SelectList as SelectListPrimitive,
  Select as SelectPrimitive,
  SelectScrollDownArrow as SelectScrollDownArrowPrimitive,
  SelectScrollUpArrow as SelectScrollUpArrowPrimitive,
  SelectSeparator as SelectSeparatorPrimitive,
  SelectTrigger as SelectTriggerPrimitive,
  SelectValue as SelectValuePrimitive,
} from "@ui-sdk/react/select";
import * as React from "react";
import { createPortal } from "react-dom";

import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "@/registry/core/lib/icons";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type Side = "top" | "right" | "bottom" | "left";
type Align = "start" | "center" | "end";

const SelectContext = React.createContext<{
  value: string | undefined;
  /** The element `SelectValue` renders the selected item's text into, unless it has children of its own. */
  valueNode: HTMLElement | null;
  setValueNode: (node: HTMLElement | null) => void;
  /**
   * Held here and passed to UI SDK controlled, so `data-state="closed"` is written in the same
   * commit that starts UI SDK's exit: its wait then sees Radix's exit animation.
   */
  open: boolean;
  dir?: "ltr" | "rtl";
} | null>(null);

/**
 * True inside the copy of the content's children that `SelectContent` keeps in a detached
 * fragment, as Radix does: there the selected item renders its text into `SelectValue`, so the
 * trigger shows it while the list is closed. Everything else renders nothing there.
 */
const CollectContext = React.createContext(false);

function Select({
  value: valueProp,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  dir,
  name,
  autoComplete,
  disabled,
  required,
  form,
  children,
}: {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  dir?: "ltr" | "rtl";
  name?: string;
  autoComplete?: string;
  disabled?: boolean;
  required?: boolean;
  form?: string;
  children?: React.ReactNode;
}) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const [valueNode, setValueNode] = React.useState<HTMLElement | null>(null);
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  const context = React.useMemo(() => ({ value, valueNode, setValueNode, open, dir }), [value, valueNode, open, dir]);
  return (
    <SelectContext.Provider value={context}>
      <SelectPrimitive
        value={value || null}
        onValueChange={(next) => {
          if (next === null) return;
          setUncontrolled(next as string);
          onValueChange?.(next as string);
        }}
        open={open}
        onOpenChange={(next) => {
          setUncontrolledOpen(next);
          onOpenChange?.(next);
        }}
        name={name}
        autoComplete={autoComplete}
        disabled={disabled}
        required={required}
        form={form}
      >
        {children}
      </SelectPrimitive>
    </SelectContext.Provider>
  );
}

function SelectGroup({ children, ...props }: React.ComponentProps<"div">) {
  if (React.useContext(CollectContext)) return children;
  return <SelectGroupPrimitive {...props}>{children}</SelectGroupPrimitive>;
}

function SelectValue({
  placeholder,
  children,
  ...props
}: Omit<React.ComponentProps<"span">, "placeholder"> & { placeholder?: React.ReactNode }) {
  const context = React.useContext(SelectContext);
  return (
    <SelectValuePrimitive {...props}>
      {context?.value
        ? (children ?? (
            // The selected item renders its text in here (`SelectItem`), into a node React leaves empty.
            <span ref={context.setValueNode} style={{ display: "contents" }} />
          ))
        : placeholder}
    </SelectValuePrimitive>
  );
}

function SelectTrigger({
  className,
  size = "default",
  effect,
  asChild,
  children,
  ...props
}: React.ComponentProps<"button"> & {
  size?: "sm" | "default";
  effect?: EffectProp;
  asChild?: boolean;
}) {
  const context = React.useContext(SelectContext);
  return (
    <SelectTriggerPrimitive
      data-size={size}
      {...effectProps(effect)}
      className={cn(
        "flex w-fit cursor-pointer items-center justify-between gap-2 rounded-(--field-radius) border border-input bg-field px-3 py-2 text-sm whitespace-nowrap shadow-(--field-shadow) transition-[border-color,color,box-shadow,background-color] duration-fast ease-standard outline-none hover:border-line-strong focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        effectClass(effect),
        className,
      )}
      render={renderPart("button", { asChild, children }, () => ({
        ...openState({ open: context?.open }),
        dir: context?.dir,
      }))}
      {...props}
    >
      {asChild ? undefined : (
        <>
          {children}
          <ChevronDownIcon aria-hidden className="size-4 opacity-50" />
        </>
      )}
    </SelectTriggerPrimitive>
  );
}

function SelectContent({
  className,
  style,
  children,
  position = "item-aligned",
  side = "bottom",
  align = "center",
  sideOffset = 0,
  alignOffset = 0,
  collisionPadding = 10,
  avoidCollisions: _avoidCollisions,
  effect,
  ...props
}: React.ComponentProps<"div"> & {
  position?: "item-aligned" | "popper";
  side?: Side;
  align?: Align;
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number | Partial<Record<Side, number>>;
  avoidCollisions?: boolean;
  effect?: EffectProp;
}) {
  const context = React.useContext(SelectContext);
  const [fragment] = React.useState(() => (typeof document === "undefined" ? null : document.createDocumentFragment()));
  return (
    <>
      {fragment ? createPortal(<CollectContext.Provider value>{children}</CollectContext.Provider>, fragment) : null}
      <SelectContentPrimitive
        alignItemWithTrigger={position === "item-aligned"}
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={typeof collisionPadding === "number" ? collisionPadding : undefined}
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          "relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-(--overlay-radius) border bg-popover text-popover-foreground shadow-(--overlay-shadow) surface-overlay data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:ease-exit data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:duration-base data-[state=open]:ease-enter data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          effectClass(effect),
          className,
        )}
        style={
          {
            display: "flex",
            flexDirection: "column",
            boxSizing: "border-box",
            // Radix's item-aligned content is at least as wide as the trigger.
            minWidth: position === "item-aligned" ? "var(--anchor-width)" : undefined,
            "--radix-select-content-transform-origin": "var(--transform-origin)",
            "--radix-select-content-available-width": "var(--available-width)",
            "--radix-select-content-available-height": "var(--available-height)",
            "--radix-select-trigger-width": "var(--anchor-width)",
            "--radix-select-trigger-height": "var(--anchor-height)",
            ...style,
          } as React.CSSProperties
        }
        render={renderPart("div", {}, () => ({ ...openState({ open: context?.open }), dir: context?.dir }))}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectListPrimitive
          className={cn(
            "p-1",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1",
          )}
          style={{ position: "relative", flex: 1, overflowX: "hidden", overflowY: "auto" }}
        >
          {children}
        </SelectListPrimitive>
        <SelectScrollDownButton />
      </SelectContentPrimitive>
    </>
  );
}

function SelectLabel({ className, ...props }: React.ComponentProps<"div">) {
  if (React.useContext(CollectContext)) return null;
  return (
    <SelectGroupLabelPrimitive
      className={cn("px-2 py-1.5 text-xs text-muted-foreground", className)}
      render={renderPart("div", {}, () => ({ "data-slot": "select-label" }))}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  value,
  disabled,
  textValue,
  ...props
}: React.ComponentProps<"div"> & { value: string; disabled?: boolean; textValue?: string }) {
  const context = React.useContext(SelectContext);
  if (React.useContext(CollectContext))
    return context?.value === value && context.valueNode ? createPortal(children, context.valueNode) : null;
  return (
    <SelectItemPrimitive
      value={value}
      disabled={disabled}
      label={textValue}
      className={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className,
      )}
      render={renderPart("div", {}, (s: { selected: boolean }) => ({
        "data-state": s.selected ? "checked" : "unchecked",
      }))}
      {...props}
    >
      <span data-slot="select-item-indicator" className="absolute right-2 flex size-3.5 items-center justify-center">
        <SelectItemIndicatorPrimitive render={renderPart("span", {}, () => ({ "data-slot": undefined }))}>
          <CheckIcon className="size-4" />
        </SelectItemIndicatorPrimitive>
      </span>
      <SelectItemTextPrimitive>{children}</SelectItemTextPrimitive>
    </SelectItemPrimitive>
  );
}

function SelectSeparator({ className, ...props }: React.ComponentProps<"div">) {
  if (React.useContext(CollectContext)) return null;
  return (
    <SelectSeparatorPrimitive className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)} {...props} />
  );
}

/**
 * Laid over the ends of the list, where Radix puts them in the flow: UI SDK measures the list for
 * `alignItemWithTrigger` before it hides a scroll button it does not need, so one in the flow
 * would shift the selected item off the trigger. They cover the first or last row while shown.
 */
const SCROLL_BUTTON_STYLE: React.CSSProperties = {
  position: "absolute",
  insetInline: 0,
  zIndex: 1,
  background: "inherit",
};

function SelectScrollUpButton({ className, style, ...props }: React.ComponentProps<"div">) {
  return (
    <SelectScrollUpArrowPrimitive
      className={cn("flex cursor-default items-center justify-center py-1", className)}
      style={{ ...SCROLL_BUTTON_STYLE, top: 0, ...style }}
      render={renderPart("div", {}, () => ({ "data-slot": "select-scroll-up-button" }))}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectScrollUpArrowPrimitive>
  );
}

function SelectScrollDownButton({ className, style, ...props }: React.ComponentProps<"div">) {
  return (
    <SelectScrollDownArrowPrimitive
      className={cn("flex cursor-default items-center justify-center py-1", className)}
      style={{ ...SCROLL_BUTTON_STYLE, bottom: 0, ...style }}
      render={renderPart("div", {}, () => ({ "data-slot": "select-scroll-down-button" }))}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectScrollDownArrowPrimitive>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
