"use client";

/**
 * Accordion — stacked sections that open and close with layout variants and material effects.
 * Parts: Accordion (`type` single | multiple, `collapsible`, `variant` default | bordered | separated, `effect`),
 * AccordionItem, AccordionTrigger, AccordionContent.
 *
 * UI SDK twin of `accordion.tsx` (docs/primitives.md): same parts, props, slots and classes.
 * Radix's `type`/`collapsible` and string vs string[] values, `data-state` on every part,
 * `--radix-accordion-content-height` and arrow-key focus between triggers are kept.
 */
import {
  AccordionHeader,
  AccordionItem as AccordionItemPrimitive,
  AccordionPanel,
  Accordion as AccordionPrimitive,
  AccordionTrigger as AccordionTriggerPrimitive,
} from "@ui-sdk/react/accordion";
import * as React from "react";

import { ChevronDownIcon } from "@/registry/core/lib/icons";
import { openState, renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type AccordionVariant = "default" | "bordered" | "separated";

const AccordionContext = React.createContext<{
  variant: AccordionVariant;
  effect?: EffectProp;
  /** Single and not collapsible: the open item's trigger cannot close it. */
  locked?: boolean;
  /**
   * The open items as React renders them. UI SDK starts the closing animation as soon as
   * its state changes, so `data-state="closed"` (which `animate-accordion-up` reads) must
   * already be in the DOM: the root holds the value and the parts read it from here.
   */
  open: string[];
  orientation: "horizontal" | "vertical";
}>({
  variant: "default",
  open: [],
  orientation: "vertical",
});

type ItemState = { open: boolean; orientation: "horizontal" | "vertical" };

/** The item's state, for its parts. */
const ItemContext = React.createContext<ItemState>({ open: false, orientation: "vertical" });

/** Radix's `data-state` and `data-orientation`, and our `data-slot` in place of UI SDK's. */
const stateAttrs = (item: ItemState, slot: string | undefined) => () => ({
  ...openState(item),
  "data-orientation": item.orientation,
  "data-slot": slot,
});

type AccordionSingleProps = {
  type: "single";
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The open item can be closed. */
  collapsible?: boolean;
};

type AccordionMultipleProps = {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  collapsible?: never;
};

export type AccordionProps = Omit<React.ComponentProps<"div">, "defaultValue" | "dir"> &
  (AccordionSingleProps | AccordionMultipleProps) & {
    asChild?: boolean;
    disabled?: boolean;
    dir?: "ltr" | "rtl";
    orientation?: "horizontal" | "vertical";
    /** Visual framing (`default` | `bordered` | `separated`). */
    variant?: AccordionVariant;
    /** Material surface effect modifier. */
    effect?: EffectProp;
  };

const asArray = (value: string | string[] | undefined) =>
  value === undefined ? undefined : Array.isArray(value) ? value : value ? [value] : [];

/** Radix's roving focus: arrow keys (by orientation), Home and End move between this accordion's triggers. */
function moveFocus(event: React.KeyboardEvent<HTMLElement>, orientation: "horizontal" | "vertical") {
  const root = event.currentTarget;
  const target = event.target as HTMLElement;
  if (target.dataset.slot !== "accordion-trigger" || target.closest('[data-slot="accordion"]') !== root) return;
  const triggers = [...root.querySelectorAll<HTMLButtonElement>('[data-slot="accordion-trigger"]')].filter(
    (t) => !t.disabled && t.closest('[data-slot="accordion"]') === root,
  );
  const i = triggers.indexOf(target as HTMLButtonElement);
  const [prev, next] = orientation === "vertical" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
  const to = {
    [prev]: triggers[(i - 1 + triggers.length) % triggers.length],
    [next]: triggers[(i + 1) % triggers.length],
    Home: triggers[0],
    End: triggers[triggers.length - 1],
  }[event.key];
  if (!to) return;
  event.preventDefault();
  to.focus();
}

function Accordion({
  className,
  variant = "default",
  effect,
  asChild,
  children,
  orientation = "vertical",
  onKeyDown,
  type,
  value,
  defaultValue,
  onValueChange,
  collapsible,
  ...props
}: AccordionProps) {
  const single = type === "single";
  const report = onValueChange as ((value: string | string[]) => void) | undefined;
  const [uncontrolled, setUncontrolled] = React.useState(() => asArray(defaultValue) ?? []);
  const open = asArray(value) ?? uncontrolled;
  return (
    <AccordionContext.Provider value={{ variant, effect, locked: single && !collapsible, open, orientation }}>
      <AccordionPrimitive
        data-variant={variant}
        data-orientation={orientation}
        {...(variant === "bordered" ? { "data-fx-surface": "", ...effectProps(effect) } : {})}
        multiple={!single}
        collapsible={!single || collapsible === true}
        value={open}
        onValueChange={(next) => {
          setUncontrolled(next);
          report?.(single ? (next[0] ?? "") : next);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!event.defaultPrevented) moveFocus(event, orientation);
        }}
        className={cn(
          "group/accordion",
          variant === "bordered" &&
            "overflow-hidden rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) surface-card",
          variant === "separated" && "flex flex-col gap-2",
          variant === "bordered" && effectClass(effect),
          className,
        )}
        render={renderPart("div", { asChild, children }, () => ({ "data-slot": "accordion" }))}
        {...props}
      >
        {asChild ? undefined : children}
      </AccordionPrimitive>
    </AccordionContext.Provider>
  );
}

export interface AccordionItemProps extends React.ComponentProps<"div"> {
  value: string;
  asChild?: boolean;
  disabled?: boolean;
  /** Override the accordion's material effect on this item. */
  effect?: EffectProp;
}

function AccordionItem({ className, effect: effectProp, asChild, children, value, ...props }: AccordionItemProps) {
  const ctx = React.useContext(AccordionContext);
  const effect = effectProp ?? (ctx.variant === "separated" ? ctx.effect : undefined);
  const item = { open: ctx.open.includes(value), orientation: ctx.orientation };
  return (
    <ItemContext.Provider value={item}>
      <AccordionItemPrimitive
        value={value}
        {...(ctx.variant === "separated" || effectProp ? { "data-fx-surface": "", ...effectProps(effect) } : {})}
        className={cn(
          "border-b border-line last:border-b-0",
          ctx.variant === "separated" &&
            "rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) surface-card last:border-b",
          effectClass(effect),
          className,
        )}
        render={renderPart("div", { asChild, children }, stateAttrs(item, "accordion-item"))}
        {...props}
      >
        {asChild ? undefined : children}
      </AccordionItemPrimitive>
    </ItemContext.Provider>
  );
}

function AccordionTrigger({
  className,
  children,
  asChild,
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & { asChild?: boolean }) {
  const { locked } = React.useContext(AccordionContext);
  const item = React.useContext(ItemContext);
  return (
    <AccordionHeader className="flex" render={renderPart("h3", {}, stateAttrs(item, undefined))}>
      <AccordionTriggerPrimitive
        className={cn(
          "flex flex-1 cursor-pointer items-start justify-between gap-4 rounded-md py-4 text-left text-sm font-medium transition-[color,background-color] duration-fast ease-standard outline-none hover:[&>svg]:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&[data-state=open]>svg]:rotate-180",
          // Framed, the whole row is the target: its ground reaches the frame, its ring stays inside.
          "group-data-[variant=bordered]/accordion:rounded-none group-data-[variant=bordered]/accordion:px-4 group-data-[variant=bordered]/accordion:ring-inset group-data-[variant=bordered]/accordion:hover:bg-accent/50",
          "group-data-[variant=separated]/accordion:rounded-[inherit] group-data-[variant=separated]/accordion:px-4",
          // A disabled trigger stays focusable here (no native `disabled`): the same look from `data-disabled`.
          "data-disabled:pointer-events-none data-disabled:opacity-50",
          className,
        )}
        render={renderPart("button", { asChild, children }, () => ({
          ...stateAttrs(item, "accordion-trigger")(),
          "aria-disabled": locked && item.open ? "true" : undefined,
        }))}
        {...props}
      >
        {asChild ? undefined : (
          <>
            {children}
            <ChevronDownIcon className="pointer-events-none size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-[rotate,color] duration-(--nerve-release) ease-(--nerve-ease-release) motion-reduced:transition-none" />
          </>
        )}
      </AccordionTriggerPrimitive>
    </AccordionHeader>
  );
}

function AccordionContent({
  className,
  children,
  style,
  forceMount,
  ...props
}: React.ComponentProps<"div"> & { forceMount?: true }) {
  const item = React.useContext(ItemContext);
  return (
    <AccordionPanel
      keepMounted={forceMount}
      className="overflow-hidden text-sm leading-relaxed text-pretty text-muted-foreground data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down motion-reduced:animate-none!"
      style={
        {
          "--radix-accordion-content-height": "var(--accordion-panel-height)",
          "--radix-accordion-content-width": "var(--accordion-panel-width)",
          ...style,
        } as React.CSSProperties
      }
      render={renderPart("div", {}, stateAttrs(item, "accordion-content"))}
      {...props}
    >
      <div
        className={cn(
          "animate-enter pt-0 pb-4 group-data-[variant=bordered]/accordion:px-4 group-data-[variant=separated]/accordion:px-4",
          className,
        )}
      >
        {children}
      </div>
    </AccordionPanel>
  );
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
