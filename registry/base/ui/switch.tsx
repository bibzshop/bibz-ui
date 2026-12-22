"use client";

/**
 * Switch — an on/off setting that applies at once; the thumb stretches under the press, then slides.
 * Props: `checked`, `defaultChecked`, `onCheckedChange`, `effect`, `disabled`.
 */
import { Switch as SwitchPrimitive } from "radix-ui";
import type * as React from "react";

import { switchPress, switchThumb, switchTrack } from "@/registry/base/lib/control-styles";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

const SWITCH_EFFECT_POLISH: Record<ComponentEffect, string> = {
  none: "",
  glass: "border-line data-[state=checked]:!bg-primary/65 data-[state=checked]:!border-primary/50",
  dither: "border-line",
  afterglow: "data-[state=checked]:shadow-[0_0_16px_-2px_color-mix(in_oklab,var(--primary)_70%,transparent)]",
  grainient: "border-line",
  shimmer: "",
  dot: "border-line",
};

export interface SwitchProps extends React.ComponentProps<typeof SwitchPrimitive.Root> {
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
}

/** An on/off control. The track reads the field roles, the thumb the thumb
 *  role, so a style restyles it like it does a Checkbox. */
function Switch({ className, effect, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      {...effectProps(effect)}
      className={cn(switchTrack, switchPress, effect && SWITCH_EFFECT_POLISH[effect], effectClass(effect), className)}
      {...props}
    >
      <SwitchPrimitive.Thumb data-slot="switch-thumb" className={switchThumb} />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
