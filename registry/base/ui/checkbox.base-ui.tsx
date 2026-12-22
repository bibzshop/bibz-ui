"use client";

/**
 * Checkbox — a tick box whose mark is drawn as it fills; a dash for the mixed state.
 * Props: Radix Checkbox's (`checked`, `defaultChecked`, `onCheckedChange`, `disabled`) plus `effect`.
 *
 * Base UI twin of `checkbox.tsx` (docs/primitives.md): same props, parts and classes; Radix's
 * `checked: boolean | "indeterminate"`, `data-state` and the hidden form input (`name`, `value`) are kept.
 */
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import * as React from "react";

import { CheckboxMark, checkboxBox, checkboxIndicator } from "@/registry/base/lib/control-styles";
import { renderPart } from "@/registry/core/lib/render-part";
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

type CheckedState = boolean | "indeterminate";

/** Radix's `data-state` from the library's `checked` / `indeterminate` state. */
const checkedState = (state: { checked: boolean; indeterminate: boolean }) => ({
  "data-state": state.indeterminate ? "indeterminate" : state.checked ? "checked" : "unchecked",
});

export interface CheckboxProps extends Omit<React.ComponentProps<"button">, "value" | "defaultChecked" | "onChange"> {
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  onCheckedChange?(checked: CheckedState): void;
  required?: boolean;
  name?: string;
  value?: string;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
}

function Checkbox({ className, effect, checked, defaultChecked, onCheckedChange, ...props }: CheckboxProps) {
  const [innerChecked, setInnerChecked] = React.useState<CheckedState>(defaultChecked ?? false);
  const currentChecked = checked !== undefined ? checked : innerChecked;

  const handleCheckedChange = (next: CheckedState) => {
    if (checked === undefined) setInnerChecked(next);
    onCheckedChange?.(next);
  };

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      checked={currentChecked === true}
      indeterminate={currentChecked === "indeterminate"}
      onCheckedChange={(next) => handleCheckedChange(next)}
      nativeButton
      render={renderPart("button", {}, checkedState)}
      {...effectProps(effect)}
      className={cn(checkboxBox, effect && CHECKBOX_EFFECT_POLISH[effect], effectClass(effect), className)}
      {...(props as CheckboxPrimitive.Root.Props)}
    >
      <CheckboxPrimitive.Indicator
        keepMounted
        data-slot="checkbox-indicator"
        className={checkboxIndicator}
        render={renderPart("span", {}, checkedState)}
      >
        <CheckboxMark />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
