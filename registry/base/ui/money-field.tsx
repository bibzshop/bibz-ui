"use client";

/**
 * MoneyField — an amount of money, formatted at rest and typed as a plain number. At rest it shows the formatted amount
 * ("$0.10", "0,10 €"); while typing, the bare number, comma or dot accepted.
 * Rounded to the step and bounded when the field is left; up/down: one step.
 *
 * Props: `label` (required accessible name), `value`, `onValueChange`,
 * `currency` (ISO code, default `USD`), `locale`, `step` (default 0.01),
 * `min`, `max`, `zeroLabel` (a word shown instead of 0), `size`, `name` (a hidden input
 * with the bare number), `aria-invalid`, `aria-describedby`.
 */
import * as React from "react";
import type { FieldStateProps } from "@/registry/base/lib/field-styles";
import { addExact, clamp, decimalsOf, normalizeNumber, parseDecimal } from "@/registry/base/lib/number-math";
import { Input } from "@/registry/base/ui/input";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export interface MoneyFieldProps extends FieldStateProps {
  label: string;
  value: number;
  onValueChange(value: number): void;
  currency?: string;
  locale?: string;
  step?: number;
  min?: number;
  max?: number;
  zeroLabel?: string;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  name?: string;
  id?: string;
  className?: string;
  ref?: React.Ref<HTMLInputElement>;
}

function MoneyField({
  label,
  value,
  onValueChange,
  currency = "USD",
  locale,
  step = 0.01,
  min,
  max,
  zeroLabel,
  disabled = false,
  effect,
  size,
  name,
  id,
  className,
  ref,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
}: MoneyFieldProps) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState(false);
  const digits = Math.max(2, decimalsOf(step));
  const money = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  });
  const plain = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: digits });

  const showsZeroLabel = zeroLabel !== undefined && value === 0 && draft === null;
  const shown = draft ?? (showsZeroLabel ? zeroLabel : focused ? plain.format(value) : money.format(value));

  const commitDraft = () => {
    if (draft === null) return;
    const parsed = parseDecimal(draft);
    setDraft(null);
    if (parsed === undefined) return;
    const normalized = normalizeNumber(parsed, { step, min, max });
    if (normalized !== value) onValueChange(normalized);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const base = draft === null ? value : (parseDecimal(draft) ?? value);
      setDraft(null);
      const next = clamp(addExact(base, event.key === "ArrowUp" ? step : -step), min, max);
      if (next !== value) onValueChange(next);
    } else if (event.key === "Enter") {
      event.preventDefault();
      commitDraft();
    } else if (event.key === "Escape" && draft !== null) {
      event.stopPropagation();
      setDraft(null);
    }
  };

  return (
    <>
      <Input
        ref={ref}
        size={size}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        disabled={disabled}
        value={shown}
        onFocus={(event) => {
          setFocused(true);
          event.currentTarget.select();
        }}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={() => {
          commitDraft();
          setFocused(false);
        }}
        onKeyDown={onKeyDown}
        effect={effect}
        data-slot="money-field"
        className={cn("w-32 text-right tabular-nums", className)}
      />
      {name ? <input type="hidden" name={name} disabled={disabled} value={value} /> : null}
    </>
  );
}

export { MoneyField };
