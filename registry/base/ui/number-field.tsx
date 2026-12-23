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
 * `required`, `name`, `size` (`sm` | `default` | `lg`), `id` (the input's). `aria-label`, `aria-labelledby`,
 * `aria-describedby` and `aria-invalid` given to the root go to the input, not to its wrapper.
 * Parts: NumberField, NumberFieldScrubArea, NumberFieldGroup, NumberFieldDecrement,
 * NumberFieldInput, NumberFieldIncrement. Without children it renders the group.
 *
 *   <NumberField id="qty" min={0} max={99} defaultValue={1} />
 */
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { type FieldSize, fieldFrame, fieldHeight } from "@/registry/base/lib/field-styles";
import { addExact, clamp, normalizeNumber } from "@/registry/base/lib/number-math";
import { Minus, Plus } from "@/registry/core/lib/icons";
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
  /** Height, on the scale shared by every control. */
  size?: FieldSize;
  name?: string;
  /** The input's id, for `<label htmlFor>`. */
  id?: string;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  children?: React.ReactNode;
}

interface NumberFieldContextValue {
  size: FieldSize;
  /** What the root is given for the input: its name, its description and its validity. */
  naming: Pick<React.AriaAttributes, "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid">;
  value: number | null;
  min?: number;
  max?: number;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  wheel: boolean;
  inputId: string;
  effect?: EffectProp;
  /** What the input shows: the text being typed, or the formatted value. */
  text: string;
  setText(text: string | null): void;
  /** Steps by `direction` steps of `step`, `largeStep` or `smallStep`. */
  stepBy(direction: 1 | -1, size?: "large" | "small"): void;
  setEdge(edge: "min" | "max"): void;
  commit(): void;
  scrubbing: boolean;
  setScrubbing(scrubbing: boolean): void;
}

const NumberFieldContext = React.createContext<NumberFieldContextValue | null>(null);

function useNumberField() {
  const context = React.useContext(NumberFieldContext);
  if (!context) throw new Error("NumberField parts must be inside <NumberField>.");
  return context;
}

/** Reads a number typed in `locale` and `format` ("1,234.5", "1 234,5 €", "12%"); null when empty, undefined when not a number. */
function parseNumber(text: string, locale: string | undefined, format: Intl.NumberFormatOptions | undefined) {
  const parts = new Intl.NumberFormat(locale).formatToParts(11111.1);
  const group = parts.find((part) => part.type === "group")?.value ?? ",";
  const decimal = parts.find((part) => part.type === "decimal")?.value ?? ".";
  const cleaned = text
    .replaceAll(group, "")
    .replace(/[\s  ]/g, "")
    .replace(decimal, ".")
    .replace(/[^\d.+-]/g, "");
  if (cleaned === "") return null;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return undefined;
  const parsed = Number(cleaned);
  return format?.style === "percent" ? parsed / 100 : parsed;
}

function NumberField({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min,
  max,
  step = 1,
  largeStep = 10,
  smallStep = 0.1,
  format,
  locale,
  wheel = false,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  id,
  effect,
  className,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalid,
  size = "default",
  ...props
}: NumberFieldProps) {
  const [value, setValue] = useControllableState<number | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const [draft, setDraft] = React.useState<string | null>(null);
  const [scrubbing, setScrubbing] = React.useState(false);
  const generatedId = React.useId();
  const formatter = new Intl.NumberFormat(locale, format);

  const stepBy = (direction: 1 | -1, size?: "large" | "small") => {
    if (disabled || readOnly) return;
    const amount = size === "large" ? largeStep : size === "small" ? smallStep : step;
    const typed = draft === null ? undefined : parseNumber(draft, locale, format);
    setDraft(null);
    setValue((previous) => clamp(addExact(typed ?? previous ?? clamp(0, min, max), direction * amount), min, max));
  };

  const context: NumberFieldContextValue = {
    naming: {
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledby,
      "aria-describedby": ariaDescribedby,
      "aria-invalid": ariaInvalid,
    },
    size,
    value,
    min,
    max,
    disabled,
    readOnly,
    required,
    wheel,
    inputId: id ?? generatedId,
    effect,
    text: draft ?? (value === null ? "" : formatter.format(value)),
    setText: (text) => {
      setDraft(text);
      if (text === null) return;
      const parsed = parseNumber(text, locale, format);
      if (parsed === null) setValue(null);
      else if (parsed !== undefined && parsed === clamp(parsed, min, max)) setValue(parsed);
    },
    stepBy,
    setEdge: (edge) => {
      const bound = edge === "min" ? min : max;
      if (bound === undefined || disabled || readOnly) return;
      setDraft(null);
      setValue(bound);
    },
    commit: () => {
      if (draft === null) return;
      const parsed = parseNumber(draft, locale, format);
      setDraft(null);
      if (parsed === null) setValue(null);
      else if (parsed !== undefined) setValue(normalizeNumber(parsed, { step, min, max }));
    },
    scrubbing,
    setScrubbing,
  };

  return (
    <NumberFieldContext.Provider value={context}>
      <div
        data-slot="number-field"
        data-disabled={disabled ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        data-scrubbing={scrubbing ? "" : undefined}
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
        {name ? <input type="hidden" name={name} disabled={disabled} value={value ?? ""} /> : null}
      </div>
    </NumberFieldContext.Provider>
  );
}

function NumberFieldGroup({
  className,
  effect: effectProp,
  ...props
}: React.ComponentProps<"div"> & { effect?: EffectProp }) {
  const { disabled, size, effect: contextEffect } = useNumberField();
  const effect = effectProp ?? contextEffect;
  return (
    <div
      role="group"
      data-slot="number-field-group"
      data-field=""
      data-disabled={disabled ? "" : undefined}
      {...effectProps(effect)}
      className={cn(
        fieldFrame,
        fieldHeight[size],
        "flex w-full min-w-0 items-stretch overflow-hidden",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function NumberFieldInput({ className, onKeyDown, onBlur, ref, ...props }: React.ComponentProps<"input">) {
  const { naming, min, max, disabled, readOnly, required, wheel, inputId, text, setText, stepBy, setEdge, commit } =
    useNumberField();
  const input = React.useRef<HTMLInputElement | null>(null);
  const latest = React.useRef(stepBy);
  latest.current = stepBy;

  React.useEffect(() => {
    const node = input.current;
    if (!node || !wheel) return;
    const onWheel = (event: WheelEvent) => {
      if (document.activeElement !== node || event.deltaY === 0) return;
      event.preventDefault();
      latest.current(event.deltaY < 0 ? 1 : -1, event.shiftKey ? "large" : event.altKey ? "small" : undefined);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [wheel]);

  const setRef = (node: HTMLInputElement | null) => {
    input.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <input
      ref={setRef}
      id={inputId}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      aria-roledescription="Number field"
      {...naming}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      data-slot="number-field-input"
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={(event) => {
        commit();
        onBlur?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        const size = event.shiftKey ? "large" : event.altKey ? "small" : undefined;
        const keys: Record<string, () => void> = {
          ArrowUp: () => stepBy(1, size),
          ArrowDown: () => stepBy(-1, size),
          PageUp: () => stepBy(1, "large"),
          PageDown: () => stepBy(-1, "large"),
          Home: () => setEdge("min"),
          End: () => setEdge("max"),
          Enter: commit,
        };
        const action = keys[event.key];
        if (!action || (event.key === "Home" && min === undefined) || (event.key === "End" && max === undefined))
          return;
        event.preventDefault();
        action();
      }}
      className={cn(
        "h-full w-full min-w-0 flex-1 bg-transparent px-2 text-center tabular-nums only:px-3 only:text-start outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    />
  );
}

/** A − or + button: one step on press, repeating while held; Shift steps by `largeStep`. */
function useStepButton(direction: 1 | -1) {
  const { value, min, max, disabled, readOnly, inputId, stepBy } = useNumberField();
  const latest = React.useRef(stepBy);
  latest.current = stepBy;
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const stop = () => clearTimeout(timer.current);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const bound = direction === 1 ? max : min;
  const atBound = bound !== undefined && value !== null && (direction === 1 ? value >= bound : value <= bound);
  const off = disabled || readOnly || atBound;
  if (off) stop();
  return {
    type: "button" as const,
    tabIndex: -1,
    "aria-controls": inputId,
    disabled: off,
    "data-disabled": off ? "" : undefined,
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 || off) return;
      // Focus goes to the input, not the button, as on a spin button's arrows.
      event.preventDefault();
      if (event.pointerType !== "touch") document.getElementById(inputId)?.focus();
      const size = event.shiftKey ? "large" : undefined;
      latest.current(direction, size);
      const repeat = (delay: number) => {
        timer.current = setTimeout(() => {
          latest.current(direction, size);
          repeat(60);
        }, delay);
      };
      repeat(400);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
      // A click from the keyboard or assistive technology, with no pointer press before it.
      if (event.detail === 0) latest.current(direction, event.shiftKey ? "large" : undefined);
    },
  };
}

/** A step button is a small key inside the frame: the same distance to three sides, corners concentric with it. */
const stepButtonClassName =
  "relative mx-1 my-auto inline-flex aspect-square h-[calc(100%-8px)] shrink-0 cursor-pointer items-center justify-center rounded-[min(var(--field-radius),max(3px,calc(var(--field-radius)-4px)))] bg-[color-mix(in_oklab,var(--text)_5%,transparent)] text-muted-foreground press outline-none select-none after:absolute after:-inset-1 hover:bg-[color-mix(in_oklab,var(--text)_10%,transparent)] hover:text-foreground disabled:pointer-events-none disabled:opacity-50 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 pointer-coarse:w-9";

function NumberFieldDecrement({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      aria-label="Decrease"
      data-slot="number-field-decrement"
      className={cn(stepButtonClassName, className)}
      {...useStepButton(-1)}
      {...props}
    >
      {children ?? <Minus aria-hidden />}
    </button>
  );
}

function NumberFieldIncrement({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      aria-label="Increase"
      data-slot="number-field-increment"
      className={cn(stepButtonClassName, className)}
      {...useStepButton(1)}
      {...props}
    >
      {children ?? <Plus aria-hidden />}
    </button>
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
  const { disabled, readOnly, stepBy, scrubbing, setScrubbing } = useNumberField();
  const latest = React.useRef(stepBy);
  latest.current = stepBy;
  const moved = React.useRef(0);
  return (
    <span
      data-slot="number-field-scrub-area"
      data-scrubbing={scrubbing ? "" : undefined}
      className={cn("w-fit cursor-ew-resize touch-none select-none data-[scrubbing]:cursor-ew-resize", className)}
      onPointerDown={(event) => {
        if (event.button !== 0 || disabled || readOnly) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        moved.current = 0;
        setScrubbing(true);
      }}
      onPointerMove={(event) => {
        if (!scrubbing) return;
        moved.current += event.movementX;
        while (Math.abs(moved.current) >= pixelSensitivity) {
          const direction = moved.current > 0 ? 1 : -1;
          moved.current -= direction * pixelSensitivity;
          latest.current(direction, event.shiftKey ? "large" : event.altKey ? "small" : undefined);
        }
      }}
      onPointerUp={() => setScrubbing(false)}
      onPointerCancel={() => setScrubbing(false)}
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
