"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
/**
 * RadioGroup — one choice among options.
 * Parts: RadioGroup (`value`, `onValueChange`), RadioGroupItem (`value`).
 */
import * as React from "react";

import { radioBox, radioDot } from "@/registry/base/lib/control-styles";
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
      className={cn(radioBox, effectClass(effect), className)}
      {...props}
    >
      <RadioGroupPrimitive.Indicator forceMount data-slot="radio-group-indicator" className={radioDot} />
    </RadioGroupPrimitive.Item>
  );
}

export { RadioGroup, RadioGroupItem };
