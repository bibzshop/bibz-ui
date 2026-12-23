"use client";

/**
 * Stepper — a small number with − and + buttons, direct typing and the up/down
 * arrows. Typing is rounded to the step and bounded when the field is left
 * (Enter or blur); Escape cancels it.
 *
 * Props: `label` (required accessible name), `value`, `onValueChange`, `min`,
 * `max`, `step` (default 1), `unit` (shown after the number), `zeroLabel`
 * (a word shown instead of 0), `locale`, `decreaseLabel` / `increaseLabel`,
 * `size` (`sm` | `default` | `lg`), `aria-invalid`, `aria-describedby`.
 */
import * as React from "react";
import { type FieldStateProps, fieldHeight, fieldPart } from "@/registry/base/lib/field-styles";
import { addExact, clamp, decimalsOf, normalizeNumber, parseDecimal } from "@/registry/base/lib/number-math";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Input } from "@/registry/base/ui/input";
import { Minus, Plus } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const reducedMotion = () =>
  document.documentElement.dataset.motion === "reduced" || matchMedia("(prefers-reduced-motion: reduce)").matches;

const BUTTON_SIZE = { sm: "sm", default: "md", lg: "lg" } as const;

export interface StepperProps extends FieldStateProps {
  label: string;
  value: number;
  onValueChange(value: number): void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  zeroLabel?: string;
  locale?: string;
  decreaseLabel?: string;
  increaseLabel?: string;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  id?: string;
  className?: string;
  ref?: React.Ref<HTMLInputElement>;
}

function Stepper({
  label,
  value,
  onValueChange,
  min,
  max,
  step = 1,
  unit,
  zeroLabel,
  locale,
  decreaseLabel = "Decrease",
  increaseLabel = "Increase",
  disabled = false,
  effect,
  size = "default",
  id,
  className,
  ref,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
}: StepperProps) {
  const reading = React.useRef<HTMLSpanElement>(null);
  const [draft, setDraft] = React.useState<string | null>(null);

  const decimals = decimalsOf(step);
  const format = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: decimals }).format(n);
  const showsZeroLabel = zeroLabel !== undefined && value === 0 && draft === null;
  const shown = draft ?? (showsZeroLabel ? zeroLabel : format(value));

  const commitDraft = () => {
    if (draft === null) return;
    const parsed = parseDecimal(draft);
    setDraft(null);
    if (parsed === undefined) return;
    const normalized = normalizeNumber(parsed, { step, min, max });
    if (normalized !== value) onValueChange(normalized);
  };
  // A button or an arrow adds one step to the current value: bounded, not snapped to the grid.
  const nudge = (direction: 1 | -1) => {
    const next = clamp(addExact(value, direction * step), min, max);
    if (next === value) return;
    onValueChange(next);
    // The number comes in from the side it moves to.
    if (reducedMotion()) return;
    reading.current?.animate?.([{ transform: `translateY(${direction * 6}px)`, opacity: 0 }, {}], {
      duration: 160,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      setDraft(null);
      nudge(event.key === "ArrowUp" ? 1 : -1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      commitDraft();
    } else if (event.key === "Escape" && draft !== null) {
      event.stopPropagation();
      setDraft(null);
    }
  };

  const key = cn(
    "size-auto h-full rounded-(--mark-radius) border-(--mark-line) bg-(--mark-fill) bg-[image:var(--mark-sheen)] bg-origin-border text-(--mark-text) shadow-(--mark-shadow) hover:bg-[color-mix(in_oklab,var(--mark-fill),var(--mark-text)_7%)] hover:text-(--mark-text) disabled:border-transparent disabled:bg-none disabled:bg-transparent disabled:text-muted-foreground disabled:opacity-50 dark:hover:bg-[color-mix(in_oklab,var(--mark-fill),var(--mark-text)_12%)]",
    size === "sm" ? "w-7" : size === "lg" ? "w-9" : "w-8",
  );

  return (
    <div data-slot="stepper" data-size={size} className={cn("inline-flex items-center gap-2 text-sm", className)}>
      {/* A tray and its two keys: the parts a style already draws for tabs. */}
      <div
        data-slot="stepper-tray"
        {...effectProps(effect)}
        className={cn(
          "inline-flex items-stretch rounded-(--tray-radius) border border-(--tray-line) bg-(--tray-fill) p-[calc(var(--tray-pad)-1px)] shadow-(--tray-shadow) transition-[border-color,box-shadow] duration-fast ease-standard has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50 has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20",
          fieldHeight[size],
          disabled && "opacity-50 [&_*]:opacity-100",
          effectClass(effect),
        )}
      >
        <IconButton
          label={decreaseLabel}
          size={BUTTON_SIZE[size]}
          disabled={disabled || (min !== undefined && value <= min)}
          tabIndex={-1}
          onClick={() => nudge(-1)}
          className={key}
        >
          <Minus />
        </IconButton>
        <span ref={reading} className="flex">
          <Input
            ref={ref}
            size={size}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            id={id}
            type="text"
            role="spinbutton"
            inputMode={decimals > 0 ? "decimal" : "numeric"}
            autoComplete="off"
            aria-label={label}
            aria-valuenow={value}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuetext={showsZeroLabel ? zeroLabel : `${format(value)}${unit ? ` ${unit}` : ""}`}
            disabled={disabled}
            value={shown}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onBlur={commitDraft}
            onKeyDown={onKeyDown}
            className={cn(
              fieldPart,
              "h-full w-(--stepper-w) px-1 text-center font-medium tabular-nums hover:border-0 aria-invalid:bg-transparent",
            )}
            // As wide as what it says, so the two keys stay close to the number.
            style={{ "--stepper-w": `calc(${Math.max(2, shown.length)}ch + 1.25rem)` } as React.CSSProperties}
          />
        </span>
        <IconButton
          label={increaseLabel}
          size={BUTTON_SIZE[size]}
          disabled={disabled || (max !== undefined && value >= max)}
          tabIndex={-1}
          onClick={() => nudge(1)}
          className={key}
        >
          <Plus />
        </IconButton>
      </div>
      {unit !== undefined && !showsZeroLabel ? (
        <span className={cn("text-muted-foreground", disabled && "opacity-50")}>{unit}</span>
      ) : null}
    </div>
  );
}

export { Stepper };
