/**
 * Input — a single-line text field with surface variants and optional material effects.
 * Props: `variant` (`"default"` | `"filled"` | `"underline"`), `effect`, plus native `<input>` props.
 */
import type * as React from "react";

import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

export type InputVariant = "default" | "filled" | "underline";

const INPUT_VARIANT_CLASS: Record<InputVariant, string> = {
  default:
    "rounded-(--field-radius) border border-input bg-field px-3 shadow-(--field-shadow) hover:border-line-strong focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
  filled:
    "rounded-(--field-radius) border border-transparent bg-muted/70 px-3 shadow-none hover:bg-muted focus-visible:border-ring focus-visible:bg-field focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
  underline:
    "rounded-none border-0 border-b border-input bg-transparent px-0 shadow-none hover:border-line-strong focus-visible:border-b-primary focus-visible:ring-0 aria-invalid:border-b-destructive aria-invalid:ring-0",
};

export interface InputProps extends React.ComponentProps<"input"> {
  /** Field chrome style (`"default"`, `"filled"`, or hairline `"underline"`). */
  variant?: InputVariant;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
}

function Input({ className, type, variant = "default", effect, ...props }: InputProps) {
  return (
    <input
      type={type}
      data-slot="input"
      data-variant={variant}
      {...effectProps(effect)}
      className={cn(
        "h-9 w-full min-w-0 py-1 text-base transition-[border-color,box-shadow,background-color] duration-fast ease-standard outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        INPUT_VARIANT_CLASS[variant],
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

export { Input };
