"use client";

/**
 * RadioGroup — one choice among options.
 * Parts: RadioGroup (`value`, `onValueChange`), RadioGroupItem (`value`).
 *
 * UI SDK twin of `radio-group.tsx` (docs/primitives.md): same parts, props and classes, with Radix's
 * `data-state` on items and indicators and a hidden radio input per item for forms (`name`).
 * `dir` is read from the page.
 */
import { Radio, RadioGroup as RadioGroupPrimitive, RadioIndicator } from "@ui-sdk/react/radio";
import * as React from "react";

import { radioBox, radioDot } from "@/registry/base/lib/control-styles";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const RadioGroupEffectContext = React.createContext<EffectProp | undefined>(undefined);

/** Radix's `data-state` from the library's `checked` state. */
const checkedState = (state: { checked: boolean }) => ({ "data-state": state.checked ? "checked" : "unchecked" });

function RadioGroup({
  className,
  effect,
  value,
  defaultValue,
  onValueChange,
  orientation,
  loop,
  dir: _dir,
  ...props
}: Omit<React.ComponentProps<"div">, "defaultValue" | "dir" | "onChange"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  orientation?: "horizontal" | "vertical";
  loop?: boolean;
  dir?: "ltr" | "rtl";
  /** Material surface effect modifier propagated to items. */
  effect?: EffectProp;
}) {
  return (
    <RadioGroupEffectContext.Provider value={effect}>
      <RadioGroupPrimitive
        aria-orientation={orientation}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => onValueChange?.(next ?? "")}
        loop={loop}
        className={cn("grid gap-3", className)}
        {...props}
      />
    </RadioGroupEffectContext.Provider>
  );
}

function RadioGroupItem({
  className,
  effect: effectProp,
  "data-slot": slot = "radio-group-item",
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & {
  value: string;
  "data-slot"?: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const groupEffect = React.useContext(RadioGroupEffectContext);
  const effect = effectProp ?? groupEffect;
  return (
    <Radio
      render={renderPart("button", {}, (state: { checked: boolean }) => ({
        ...checkedState(state),
        "data-slot": slot,
      }))}
      {...effectProps(effect)}
      className={cn(radioBox, effectClass(effect), className)}
      {...props}
    >
      <RadioIndicator
        keepMounted
        className={radioDot}
        render={renderPart("span", {}, (state: { checked: boolean }) => ({
          ...checkedState(state),
          "data-slot": "radio-group-indicator",
        }))}
      />
    </Radio>
  );
}

export { RadioGroup, RadioGroupItem };
