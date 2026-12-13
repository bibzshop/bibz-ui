"use client";

/**
 * Switch — an on/off toggle with elastic spring thumb motion and optional material effects.
 * Props: `checked`, `defaultChecked`, `onCheckedChange`, `effect`, `disabled`.
 *
 * UI SDK twin of `switch.tsx` (docs/primitives.md): same props, parts and classes, with Radix's
 * `data-state` on the track and the thumb, and the hidden form input (`name`, `value`).
 */
import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch";
import type * as React from "react";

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
      className={cn(
        "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent px-px shadow-(--field-shadow) transition-[background-color,border-color,box-shadow] duration-base ease-standard outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
        "[&:active:not(:disabled)_[data-slot=switch-thumb]]:w-5 [&:active:not(:disabled)_[data-slot=switch-thumb][data-state=checked]]:translate-x-3 motion-reduced:[&:active:not(:disabled)_[data-slot=switch-thumb]]:w-4 motion-reduced:[&:active:not(:disabled)_[data-slot=switch-thumb][data-state=checked]]:translate-x-4",
        effect && SWITCH_EFFECT_POLISH[effect],
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <SwitchThumb
        render={renderPart("span", {}, checkedState)}
        className="pointer-events-none block size-4 rounded-full bg-background shadow-control ring-0 transition-[transform,width] duration-base ease-spring motion-reduced:transition-none data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0"
      />
    </SwitchPrimitive>
  );
}

export { Switch };
