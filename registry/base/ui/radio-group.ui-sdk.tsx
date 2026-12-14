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

import { CircleIcon } from "@/registry/core/lib/icons";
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
      className={cn(
        "aspect-square size-4 shrink-0 cursor-pointer rounded-full border border-input bg-field text-primary shadow-(--field-shadow) transition-[border-color,color,box-shadow,background-color] duration-fast ease-standard outline-none hover:border-line-strong focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      <RadioIndicator
        className="relative flex items-center justify-center animate-in fade-in-0 zoom-in-60 duration-base ease-spring motion-reduced:animate-none"
        render={renderPart("span", {}, (state: { checked: boolean }) => ({
          ...checkedState(state),
          "data-slot": "radio-group-indicator",
        }))}
      >
        <CircleIcon className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 fill-primary" />
      </RadioIndicator>
    </Radio>
  );
}

export { RadioGroup, RadioGroupItem };
