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
 * Base UI twin of `number-field.tsx` (docs/primitives.md): NumberField, whose own
 * parsing, press-and-hold and scrubbing (with pointer lock) replace the Radix file's.
 */
import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field";
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { addExact, clamp } from "@/registry/base/lib/number-math";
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
  /** `aria-label`, `aria-labelledby`, `aria-describedby` given to the root: they name the input. */
  naming?: Pick<React.AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby">;
  /** Page Up and Page Down, which Base UI leaves to the browser: one `largeStep`. */
  page?: (direction: 1 | -1) => void;
}>({});

function NumberField({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min,
  max,
  largeStep = 10,
  disabled,
  readOnly,
  wheel = false,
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
  const [value, setValue] = useControllableState<number | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const page = (direction: 1 | -1) => {
    if (disabled || readOnly) return;
    setValue((previous) => clamp(addExact(previous ?? clamp(0, min, max), direction * largeStep), min, max));
  };
  return (
    <NumberFieldContext.Provider value={{ effect, page, naming }}>
      <NumberFieldPrimitive.Root
        data-slot="number-field"
        id={id}
        value={value}
        onValueChange={(next) => setValue(next)}
        min={min}
        max={max}
        largeStep={largeStep}
        disabled={disabled}
        readOnly={readOnly}
        allowWheelScrub={wheel}
        className={cn("flex w-full flex-col gap-1.5", className)}
        {...props}
      >
        {children ?? (
          <NumberFieldGroup>
            <NumberFieldDecrement />
            <NumberFieldInput />
            <NumberFieldIncrement />
          </NumberFieldGroup>
        )}
      </NumberFieldPrimitive.Root>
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
    <NumberFieldPrimitive.Group
      data-slot="number-field-group"
      {...effectProps(effect)}
      className={cn(
        "flex h-9 w-full min-w-0 items-stretch overflow-hidden rounded-(--field-radius) border border-input bg-field shadow-(--field-shadow) transition-[border-color,color,box-shadow,background-color] duration-fast ease-standard hover:border-line-strong",
        "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
        "has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 dark:has-[[aria-invalid=true]]:ring-destructive/40",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function NumberFieldInput({ className, onKeyDown, ...props }: React.ComponentProps<"input">) {
  const { page, naming } = React.useContext(NumberFieldContext);
  return (
    <NumberFieldPrimitive.Input
      data-slot="number-field-input"
      {...naming}
      onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || (event.key !== "PageUp" && event.key !== "PageDown")) return;
        event.preventDefault();
        page?.(event.key === "PageUp" ? 1 : -1);
      }}
      className={cn(
        "h-full w-full min-w-0 flex-1 bg-transparent px-3 text-center text-base tabular-nums outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

const stepButtonClassName =
  "inline-flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none select-none transition-colors duration-fast ease-standard hover:bg-accent hover:text-accent-foreground active:bg-accent/80 disabled:pointer-events-none disabled:opacity-50 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

function NumberFieldDecrement({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <NumberFieldPrimitive.Decrement
      aria-label="Decrease"
      data-slot="number-field-decrement"
      tabIndex={-1}
      className={cn(stepButtonClassName, "border-e border-input", className)}
      {...props}
    >
      {children ?? <Minus aria-hidden />}
    </NumberFieldPrimitive.Decrement>
  );
}

function NumberFieldIncrement({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <NumberFieldPrimitive.Increment
      aria-label="Increase"
      data-slot="number-field-increment"
      tabIndex={-1}
      className={cn(stepButtonClassName, "border-s border-input", className)}
      {...props}
    >
      {children ?? <Plus aria-hidden />}
    </NumberFieldPrimitive.Increment>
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
    <NumberFieldPrimitive.ScrubArea
      data-slot="number-field-scrub-area"
      pixelSensitivity={pixelSensitivity}
      className={cn("w-fit cursor-ew-resize touch-none select-none data-[scrubbing]:cursor-ew-resize", className)}
      render={renderPart("span", {}, (state: { scrubbing?: boolean }) => ({
        "data-scrubbing": state.scrubbing ? "" : undefined,
      }))}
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
