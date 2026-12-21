"use client";

/**
 * NumberField — a number typed or stepped: a text input with the spin-button keys
 * (ArrowUp/Down one `step`, Shift ×`largeStep`, Alt `smallStep`, PageUp/Down,
 * Home/End to `min`/`max`), − and + buttons that repeat while held, and an optional
 * scrub area (drag to change). Shows the value with `format` (`Intl.NumberFormat`
 * options) and reads what is typed in the same locale; bounds apply on blur or Enter.
 *
 * Props: `value` / `defaultValue` / `onValueChange` (`number | null`, null when
 * empty), `min`, `max`, `step` (1), `largeStep` (10), `smallStep` (0.1), `format`,
 * `locale`, `wheel` (the mouse wheel steps while focused), `disabled`, `readOnly`,
 * `required`, `name`, `id` (the input's).
 * Parts: NumberField, NumberFieldScrubArea, NumberFieldGroup, NumberFieldDecrement,
 * NumberFieldInput, NumberFieldIncrement. Without children it renders the group.
 *
 *   <NumberField id="qty" min={0} max={99} defaultValue={1} />
 *
 * UI SDK twin of `number-field.tsx` (docs/primitives.md): NumberInput, whose own
 * parsing, press-and-hold and scrubbing replace the Radix file's; our `data-slot`s are kept.
 */
import {
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInput as NumberInputPrimitive,
  NumberInputScrubArea,
} from "@ui-sdk/react/number-input";
import * as React from "react";

import { Minus, Plus } from "@/registry/core/lib/icons";
import { renderPart } from "@/registry/core/lib/render-part";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface NumberFieldProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "id"> {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  smallStep?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** The mouse wheel steps the value while the input has focus. */
  wheel?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  /** The input's id, for `<label htmlFor>`. */
  id?: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  children?: React.ReactNode;
}

const NumberFieldContext = React.createContext<{
  effect?: EffectProp;
  id?: string;
  /** `aria-label`, `aria-labelledby`, `aria-describedby` given to the root: they name the input. */
  naming?: Pick<React.AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby">;
}>({});

const slot = (name: string) => () => ({ "data-slot": name });

function NumberField({
  value,
  defaultValue,
  onValueChange,
  id,
  effect,
  className,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  ...props
}: NumberFieldProps) {
  const naming = { "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, "aria-describedby": ariaDescribedby };
  return (
    <NumberFieldContext.Provider value={{ effect, id, naming }}>
      <NumberInputPrimitive
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => onValueChange?.(next)}
        className={cn("flex w-full flex-col gap-1.5", className)}
        render={renderPart("div", {}, slot("number-field"))}
        {...props}
      >
        {children ?? (
          <NumberFieldGroup>
            <NumberFieldDecrement />
            <NumberFieldInput />
            <NumberFieldIncrement />
          </NumberFieldGroup>
        )}
      </NumberInputPrimitive>
    </NumberFieldContext.Provider>
  );
}

function NumberFieldGroup({
  className,
  effect: effectProp,
  ...props
}: React.ComponentProps<"div"> & { effect?: EffectProp }) {
  const context = React.useContext(NumberFieldContext);
  const effect = effectProp ?? context.effect;
  return (
    <NumberInputGroup
      {...effectProps(effect)}
      className={cn(
        "flex h-9 w-full min-w-0 items-stretch overflow-hidden rounded-(--field-radius) border border-input bg-field shadow-(--field-shadow) transition-[border-color,color,box-shadow,background-color] duration-fast ease-standard hover:border-line-strong",
        "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
        "has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 dark:has-[[aria-invalid=true]]:ring-destructive/40",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        effectClass(effect),
        className,
      )}
      render={renderPart("div", {}, slot("number-field-group"))}
      {...props}
    />
  );
}

function NumberFieldInput({ className, id, ...props }: React.ComponentProps<"input">) {
  const context = React.useContext(NumberFieldContext);
  return (
    <NumberInputControl
      id={id ?? context.id}
      {...context.naming}
      className={cn(
        "h-full w-full min-w-0 flex-1 bg-transparent px-3 text-center text-base tabular-nums outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm",
        className,
      )}
      render={renderPart("input", {}, slot("number-field-input"))}
      {...props}
    />
  );
}

const stepButtonClassName =
  "inline-flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none select-none transition-colors duration-fast ease-standard hover:bg-accent hover:text-accent-foreground active:bg-accent/80 disabled:pointer-events-none disabled:opacity-50 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

function NumberFieldDecrement({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <NumberInputDecrement
      aria-label="Decrease"
      className={cn(stepButtonClassName, "border-e border-input", className)}
      render={renderPart("button", {}, slot("number-field-decrement"))}
      {...props}
    >
      {children ?? <Minus aria-hidden />}
    </NumberInputDecrement>
  );
}

function NumberFieldIncrement({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <NumberInputIncrement
      aria-label="Increase"
      className={cn(stepButtonClassName, "border-s border-input", className)}
      render={renderPart("button", {}, slot("number-field-increment"))}
      {...props}
    >
      {children ?? <Plus aria-hidden />}
    </NumberInputIncrement>
  );
}

/** Drag left or right on it (usually around the label) to change the value; Shift for `largeStep`. */
function NumberFieldScrubArea({
  className,
  pixelSensitivity = 2,
  ...props
}: React.ComponentProps<"span"> & {
  /** Pixels the pointer moves for one step. */
  pixelSensitivity?: number;
}) {
  return (
    <NumberInputScrubArea
      pixelsPerStep={pixelSensitivity}
      className={cn("w-fit cursor-ew-resize touch-none select-none data-[scrubbing]:cursor-ew-resize", className)}
      render={renderPart("span", {}, slot("number-field-scrub-area"))}
      {...props}
    />
  );
}

export {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldScrubArea,
};
