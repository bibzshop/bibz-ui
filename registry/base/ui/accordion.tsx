"use client";

import { Accordion as AccordionPrimitive } from "radix-ui";
/**
 * Accordion — stacked sections that open and close with layout variants and material effects.
 * Parts: Accordion (`type` single | multiple, `collapsible`, `variant` default | bordered | separated, `effect`),
 * AccordionItem, AccordionTrigger, AccordionContent.
 */
import * as React from "react";

import { ChevronDownIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type AccordionVariant = "default" | "bordered" | "separated";

const AccordionContext = React.createContext<{ variant: AccordionVariant; effect?: EffectProp }>({
  variant: "default",
});

export type AccordionProps = React.ComponentProps<typeof AccordionPrimitive.Root> & {
  /** Visual framing (`default` | `bordered` | `separated`). */
  variant?: AccordionVariant;
  /** Material surface effect modifier. */
  effect?: EffectProp;
};

function Accordion({ className, variant = "default", effect, ...props }: AccordionProps) {
  return (
    <AccordionContext.Provider value={{ variant, effect }}>
      <AccordionPrimitive.Root
        data-slot="accordion"
        data-variant={variant}
        {...(variant === "bordered" ? { "data-fx-surface": "", ...effectProps(effect) } : {})}
        className={cn(
          "group/accordion",
          variant === "bordered" &&
            "overflow-hidden rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) surface-card",
          variant === "separated" && "flex flex-col gap-2",
          variant === "bordered" && effectClass(effect),
          className,
        )}
        {...props}
      />
    </AccordionContext.Provider>
  );
}

export interface AccordionItemProps extends React.ComponentProps<typeof AccordionPrimitive.Item> {
  /** Override the accordion's material effect on this item. */
  effect?: EffectProp;
}

function AccordionItem({ className, effect: effectProp, ...props }: AccordionItemProps) {
  const ctx = React.useContext(AccordionContext);
  const effect = effectProp ?? (ctx.variant === "separated" ? ctx.effect : undefined);
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      {...(ctx.variant === "separated" || effectProp ? { "data-fx-surface": "", ...effectProps(effect) } : {})}
      className={cn(
        "border-b border-line transition-[border-color,box-shadow,background-color] duration-fast ease-standard last:border-b-0",
        ctx.variant === "bordered" && "px-4",
        ctx.variant === "separated" &&
          "rounded-(--card-radius) border border-line bg-card px-4 shadow-(--card-shadow) surface-card last:border-b",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "flex flex-1 cursor-pointer items-start justify-between gap-4 rounded-md py-4 text-left text-sm font-medium transition-[color,box-shadow] duration-fast ease-standard underline-offset-4 outline-none hover:underline hover:decoration-line-strong hover:[&>svg]:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&[data-state=open]>svg]:rotate-180",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDownIcon className="pointer-events-none size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-[transform,color] duration-base ease-standard motion-reduced:transition-none" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="overflow-hidden text-sm text-pretty data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down motion-reduced:animate-none!"
      {...props}
    >
      <div className={cn("pt-0 pb-4", className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
