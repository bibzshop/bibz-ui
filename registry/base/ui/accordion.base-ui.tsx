"use client";

/**
 * Accordion — stacked sections that open and close with layout variants and material effects.
 * Parts: Accordion (`type` single | multiple, `collapsible`, `variant` default | bordered | separated, `effect`),
 * AccordionItem, AccordionTrigger, AccordionContent.
 *
 * Base UI twin of `accordion.tsx` (docs/primitives.md): same parts, props and classes.
 * Radix's `type`/`collapsible` and string vs string[] values, `data-state` on every part,
 * `--radix-accordion-content-height` and arrow-key focus between triggers are kept.
 */
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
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
}>({
  variant: "default",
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
  const locked = single && !collapsible;
  return (
    <AccordionContext.Provider value={{ variant, effect, locked }}>
      <AccordionPrimitive.Root
        data-slot="accordion"
        data-variant={variant}
        {...(variant === "bordered" ? { "data-fx-surface": "", ...effectProps(effect) } : {})}
        multiple={!single}
        orientation={orientation}
        value={asArray(value)}
        defaultValue={asArray(defaultValue)}
        onValueChange={(next, details) => {
          const values = next as string[];
          if (locked && values.length === 0) return details.cancel();
          report?.(single ? (values[0] ?? "") : values);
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
        render={renderPart("div", { asChild, children })}
        {...props}
      >
        {asChild ? undefined : children}
      </AccordionPrimitive.Root>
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

function AccordionItem({ className, effect: effectProp, asChild, children, ...props }: AccordionItemProps) {
  const ctx = React.useContext(AccordionContext);
  const effect = effectProp ?? (ctx.variant === "separated" ? ctx.effect : undefined);
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      {...(ctx.variant === "separated" || effectProp ? { "data-fx-surface": "", ...effectProps(effect) } : {})}
      className={cn(
        "border-b border-line last:border-b-0",
        ctx.variant === "separated" &&
          "rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) surface-card last:border-b",
        effectClass(effect),
        className,
      )}
      render={renderPart("div", { asChild, children }, openState)}
      {...props}
    >
      {asChild ? undefined : children}
    </AccordionPrimitive.Item>
  );
}

function AccordionTrigger({
  className,
  children,
  asChild,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { locked } = React.useContext(AccordionContext);
  return (
    <AccordionPrimitive.Header className="flex" render={renderPart("h3", {}, openState)}>
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        nativeButton={
          !asChild || !React.isValidElement(children) || typeof children.type !== "string" || children.type === "button"
        }
        className={cn(
          "flex flex-1 cursor-pointer items-start justify-between gap-4 rounded-md py-4 text-left text-sm font-medium transition-[color,background-color] duration-fast ease-standard outline-none hover:[&>svg]:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&[data-state=open]>svg]:rotate-180",
          // Framed, the whole row is the target: its ground reaches the frame, its ring stays inside.
          "group-data-[variant=bordered]/accordion:rounded-none group-data-[variant=bordered]/accordion:px-4 group-data-[variant=bordered]/accordion:ring-inset group-data-[variant=bordered]/accordion:hover:bg-accent/50",
          "group-data-[variant=separated]/accordion:rounded-[inherit] group-data-[variant=separated]/accordion:px-4",
          className,
        )}
        render={renderPart("button", { asChild, children }, (state: { open: boolean }) => ({
          ...openState(state),
          "aria-disabled": locked && state.open ? "true" : undefined,
        }))}
        {...props}
      >
        {asChild ? undefined : (
          <>
            {children}
            <ChevronDownIcon className="pointer-events-none size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-[rotate,color] duration-(--nerve-release) ease-(--nerve-ease-release) motion-reduced:transition-none" />
          </>
        )}
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({
  className,
  children,
  style,
  forceMount,
  ...props
}: React.ComponentProps<"div"> & { forceMount?: true }) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      keepMounted={forceMount}
      className="overflow-hidden text-sm leading-relaxed text-pretty text-muted-foreground data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down motion-reduced:animate-none!"
      style={
        {
          "--radix-accordion-content-height": "var(--accordion-panel-height)",
          "--radix-accordion-content-width": "var(--accordion-panel-width)",
          ...style,
        } as React.CSSProperties
      }
      render={renderPart("div", {}, openState)}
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
    </AccordionPrimitive.Panel>
  );
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
