"use client";

/**
 * Checkbox — a tick box whose mark is drawn as it fills; a dash for the mixed state.
 * Props: Radix Checkbox's (`checked`, `defaultChecked`, `onCheckedChange`, `disabled`) plus `effect`.
 */
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import type * as React from "react";

import { CheckboxMark, checkboxBox, checkboxIndicator } from "@/registry/base/lib/control-styles";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

const CHECKBOX_EFFECT_POLISH: Record<ComponentEffect, string> = {
  none: "",
  glass: "data-[state=checked]:!bg-primary/75 data-[state=checked]:!border-primary/60",
  dither: "",
  afterglow: "data-[state=checked]:shadow-[0_0_14px_-2px_color-mix(in_oklab,var(--primary)_70%,transparent)]",
  grainient: "",
  shimmer: "",
  dot: "",
};

export interface CheckboxProps extends React.ComponentProps<typeof CheckboxPrimitive.Root> {
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
}

function Checkbox({ className, effect, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      {...effectProps(effect)}
      className={cn(checkboxBox, effect && CHECKBOX_EFFECT_POLISH[effect], effectClass(effect), className)}
      {...props}
    >
      <CheckboxPrimitive.Indicator forceMount data-slot="checkbox-indicator" className={checkboxIndicator}>
        <CheckboxMark />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
