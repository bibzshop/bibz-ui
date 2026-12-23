/**
 * Input — a single-line text field with surface variants and optional material effects.
 * Props: `variant` (`"default"` | `"filled"` | `"underline"`), `size` (`"sm"` | `"default"` | `"lg"`, or the
 * native number of characters), `effect`, plus native `<input>` props.
 */
import type * as React from "react";

import { type FieldSize, fieldHeight, fieldStates, fieldSurface, fieldText } from "@/registry/base/lib/field-styles";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type InputVariant = "default" | "filled" | "underline";

const INPUT_VARIANT_CLASS: Record<InputVariant, string> = {
  default: `${fieldSurface} ${fieldStates} px-3`,
  filled: `${fieldSurface} ${fieldStates} border-transparent bg-muted/70 px-3 shadow-none hover:border-transparent hover:bg-muted focus-visible:bg-field`,
  underline:
    "rounded-none border-0 border-b border-input bg-transparent px-0 shadow-none transition-[border-color,box-shadow] duration-fast ease-standard outline-none hover:border-line-strong focus-visible:border-b-ring focus-visible:shadow-[0_1px_0_0_var(--ring)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-b-destructive aria-invalid:shadow-[0_1px_0_0_var(--destructive)]",
};

export interface InputProps extends Omit<React.ComponentProps<"input">, "size"> {
  /** Field chrome style (`"default"`, `"filled"`, or hairline `"underline"`). */
  variant?: InputVariant;
  /** Height of the field, on the scale shared by every control. A number is the native attribute. */
  size?: FieldSize | number;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: EffectProp;
}

function Input({ className, type, variant = "default", size = "default", effect, ...props }: InputProps) {
  return (
    <input
      type={type}
      data-slot="input"
      data-variant={variant}
      data-field=""
      size={typeof size === "number" ? size : undefined}
      {...effectProps(effect)}
      className={cn(
        "w-full min-w-0 py-1 selection:bg-primary selection:text-primary-foreground file:me-2.5 file:inline-flex file:h-6 file:cursor-pointer file:items-center file:rounded-[min(var(--field-radius),max(3px,calc(var(--field-radius)-5px)))] file:border-0 file:bg-secondary file:px-2.5 file:text-xs file:font-medium file:text-foreground placeholder:text-muted-foreground",
        fieldText,
        fieldHeight[typeof size === "number" ? "default" : size],
        INPUT_VARIANT_CLASS[variant],
        effectClass(effect),
        // The button of a file field sits in its corner, at the same distance on three sides.
        type === "file" && "ps-[5px] leading-6 text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
