"use client";

/**
 * Switch — an on/off setting that applies at once; the thumb stretches under the press, then slides.
 * Props: `checked`, `defaultChecked`, `onCheckedChange`, `effect`, `disabled`.
 *
 * UI SDK twin of `switch.tsx` (docs/primitives.md): same props, parts and classes, with Radix's
 * `data-state` on the track and the thumb, and the hidden form input (`name`, `value`).
 */
import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch";
import type * as React from "react";

import { switchPress, switchThumb, switchTrack } from "@/registry/base/lib/control-styles";
import { renderPart } from "@/registry/core/lib/render-part";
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

/** Radix's `data-state` from the library's `checked` state. */
const checkedState = (state: { checked: boolean }) => ({ "data-state": state.checked ? "checked" : "unchecked" });

export interface SwitchProps
  extends Omit<React.ComponentProps<"button">, "value" | "defaultChecked" | "onChange" | "children"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  required?: boolean;
  name?: string;
  value?: string;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
  "data-slot"?: string;
}

/** An on/off control. The track reads the field roles, the thumb the thumb
 *  role, so a style restyles it like it does a Checkbox. */
function Switch({ className, effect, onCheckedChange, "data-slot": slot = "switch", ...props }: SwitchProps) {
  return (
    <SwitchPrimitive
      render={renderPart("button", {}, (state: { checked: boolean }) => ({
        ...checkedState(state),
        "data-slot": slot,
      }))}
      onCheckedChange={(checked) => onCheckedChange?.(checked)}
      {...effectProps(effect)}
      className={cn(switchTrack, switchPress, effect && SWITCH_EFFECT_POLISH[effect], effectClass(effect), className)}
      {...props}
    >
      <SwitchThumb render={renderPart("span", {}, checkedState)} className={switchThumb} />
    </SwitchPrimitive>
  );
}

export { Switch };
