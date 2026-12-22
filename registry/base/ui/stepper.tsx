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
import type { FieldStateProps } from "@/registry/base/lib/field-styles";
import { addExact, clamp, decimalsOf, normalizeNumber, parseDecimal } from "@/registry/base/lib/number-math";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Input } from "@/registry/base/ui/input";
import { Minus, Plus } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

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
    if (next !== value) onValueChange(next);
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

  return (
    <div data-slot="stepper" data-size={size} className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <IconButton
        label={decreaseLabel}
        variant="outline"
        size={BUTTON_SIZE[size]}
        effect={effect}
        disabled={disabled || (min !== undefined && value <= min)}
        tabIndex={-1}
        onClick={() => nudge(-1)}
      >
        <Minus />
      </IconButton>
      <Input
        ref={ref}
        size={size}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        id={id}
        type="text"
        role="spinbutton"
        effect={effect}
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
        className={cn("w-16 px-2 text-center tabular-nums", showsZeroLabel && "w-auto min-w-16")}
      />
      <IconButton
        label={increaseLabel}
        variant="outline"
        size={BUTTON_SIZE[size]}
        effect={effect}
        disabled={disabled || (max !== undefined && value >= max)}
        tabIndex={-1}
        onClick={() => nudge(1)}
      >
        <Plus />
      </IconButton>
      {unit !== undefined && !showsZeroLabel ? (
        <span className={cn("ml-1 text-muted-foreground", disabled && "opacity-50")}>{unit}</span>
      ) : null}
    </div>
  );
}

export { Stepper };
