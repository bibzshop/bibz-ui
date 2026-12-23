"use client";

/**
 * Select — pick one value from a list.
 * Parts: Select, SelectTrigger (`size`: sm | default | lg), SelectValue, SelectContent, SelectGroup, SelectLabel, SelectItem, SelectSeparator.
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

import {
  type FieldSize,
  fieldHeight,
  fieldOptionCheck,
  fieldTrigger,
  fieldValue,
} from "@/registry/base/lib/field-styles";
import { floatingMotion, floatingSurface, menuLabel, menuRow, menuSeparator } from "@/registry/base/lib/overlay";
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
  /** Height, on the scale shared by every control. */
  size?: FieldSize;
  effect?: EffectProp;
  asChild?: boolean;
}) {
  const context = React.useContext(SelectContext);
  return (
    <SelectTriggerPrimitive
      data-size={size}
      data-field=""
      {...effectProps(effect)}
      className={cn(
        fieldTrigger,
        "group/select-trigger",
        fieldHeight[size],
        fieldValue,
        "w-fit data-[placeholder]:text-muted-foreground",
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
          <ChevronDownIcon
            aria-hidden
            className="-mr-0.5 size-4 transition-[rotate] duration-(--nerve-trail) ease-(--nerve-ease-trail) motion-reduced:transition-none group-data-[state=open]/select-trigger:rotate-180"
          />
        </>
      )}
    </SelectTriggerPrimitive>
  );
}

function SelectContent({
  className,
  style,
  children,
  position = "popper",
  side = "bottom",
  align = "start",
  sideOffset = 4,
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
          floatingSurface,
          floatingMotion,
          "relative max-h-(--radix-select-content-available-height) min-w-[max(8rem,var(--radix-select-trigger-width,0px))] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto",
          position === "popper" && "max-h-[min(20.5rem,var(--radix-select-content-available-height))]",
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
          className={cn("p-1", position === "popper" && "h-[var(--radix-select-trigger-height)] w-full scroll-my-1")}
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
      className={cn(menuLabel, className)}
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
        menuRow,
        "w-full pr-8 data-[state=checked]:font-medium *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className,
      )}
      render={renderPart("div", {}, (s: { selected: boolean }) => ({
        "data-state": s.selected ? "checked" : "unchecked",
      }))}
      {...props}
    >
      <span data-slot="select-item-indicator" className={fieldOptionCheck}>
        <SelectItemIndicatorPrimitive render={renderPart("span", {}, () => ({ "data-slot": undefined }))}>
          <CheckIcon />
        </SelectItemIndicatorPrimitive>
      </span>
      <SelectItemTextPrimitive>{children}</SelectItemTextPrimitive>
    </SelectItemPrimitive>
  );
}

function SelectSeparator({ className, ...props }: React.ComponentProps<"div">) {
  if (React.useContext(CollectContext)) return null;
  return <SelectSeparatorPrimitive className={cn("pointer-events-none", menuSeparator, className)} {...props} />;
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
      className={cn("flex h-6 cursor-default items-center justify-center text-muted-foreground", className)}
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
      className={cn("flex h-6 cursor-default items-center justify-center text-muted-foreground", className)}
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
