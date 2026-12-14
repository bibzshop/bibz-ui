"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
/**
 * RadioGroup — one choice among options.
 * Parts: RadioGroup (`value`, `onValueChange`), RadioGroupItem (`value`).
 */
import * as React from "react";

import { CircleIcon } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const RadioGroupEffectContext = React.createContext<EffectProp | undefined>(undefined);

function RadioGroup({
  className,
  effect,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root> & {
  /** Material surface effect modifier propagated to items. */
  effect?: EffectProp;
}) {
  return (
    <RadioGroupEffectContext.Provider value={effect}>
      <RadioGroupPrimitive.Root data-slot="radio-group" className={cn("grid gap-3", className)} {...props} />
    </RadioGroupEffectContext.Provider>
  );
}

function RadioGroupItem({
  className,
  effect: effectProp,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item> & {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const groupEffect = React.useContext(RadioGroupEffectContext);
  const effect = effectProp ?? groupEffect;
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      {...effectProps(effect)}
      className={cn(
        "aspect-square size-4 shrink-0 cursor-pointer rounded-full border border-input bg-field text-primary shadow-(--field-shadow) transition-[border-color,color,box-shadow,background-color] duration-fast ease-standard outline-none hover:border-line-strong focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="relative flex items-center justify-center animate-in fade-in-0 zoom-in-60 duration-base ease-spring motion-reduced:animate-none"
      >
        <CircleIcon className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 fill-primary" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}

export { RadioGroup, RadioGroupItem };
