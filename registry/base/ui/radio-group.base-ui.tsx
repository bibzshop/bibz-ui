"use client";

/**
 * RadioGroup — one choice among options.
 * Parts: RadioGroup (`value`, `onValueChange`), RadioGroupItem (`value`).
 *
 * Base UI twin of `radio-group.tsx` (docs/primitives.md): same parts, props and classes, with Radix's
 * `data-state` on items and indicators and a hidden radio input per item for forms (`name`).
 * Base UI's radio group has no `orientation` or `loop`: arrows move both ways and wrap.
 */
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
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
  loop: _loop,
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
        data-slot="radio-group"
        aria-orientation={orientation}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => onValueChange?.(next as string)}
        className={cn("grid gap-3", className)}
        {...props}
      />
    </RadioGroupEffectContext.Provider>
  );
}

function RadioGroupItem({
  className,
  effect: effectProp,
  ...props
}: Omit<React.ComponentProps<"button">, "value"> & {
  value: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}) {
  const groupEffect = React.useContext(RadioGroupEffectContext);
  const effect = effectProp ?? groupEffect;
  return (
    <Radio.Root
      data-slot="radio-group-item"
      nativeButton
      render={renderPart("button", {}, checkedState)}
      {...effectProps(effect)}
      className={cn(
        "aspect-square size-4 shrink-0 cursor-pointer rounded-full border border-input bg-field text-primary shadow-(--field-shadow) transition-[border-color,color,box-shadow,background-color] duration-fast ease-standard outline-none hover:border-line-strong focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        effectClass(effect),
        className,
      )}
      {...(props as Radio.Root.Props)}
    >
      <Radio.Indicator
        data-slot="radio-group-indicator"
        className="relative flex items-center justify-center animate-in fade-in-0 zoom-in-60 duration-base ease-spring motion-reduced:animate-none"
        render={renderPart("span", {}, checkedState)}
      >
        <CircleIcon className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 fill-primary" />
      </Radio.Indicator>
    </Radio.Root>
  );
}

export { RadioGroup, RadioGroupItem };
