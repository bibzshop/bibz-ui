"use client";

/**
 * DurationField — a duration stored in one unit and shown in another of the
 * user's choice ("15 min", "2 h"). The conversion is exact; the written value
 * is rounded to a whole storage unit, then bounded. Changing the unit never
 * changes the stored value.
 *
 * Props: `label` (required accessible name), `value` (in `storage` units),
 * `onValueChange`, `storage` (`ms` | `s` | `min` | `h` | `d`), `units` (offered
 * display units; the largest that fits exactly is picked first), `min`, `max`
 * (storage units), `zeroLabel`, `locale`, `unitLabels`, `unitLabel`,
 * `size`, `aria-invalid`, `aria-describedby`.
 */
import * as React from "react";
import type { FieldStateProps } from "@/registry/base/lib/field-styles";
import { clamp, parseDecimal } from "@/registry/base/lib/number-math";
import { Input } from "@/registry/base/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export const DURATION_FIELD_UNITS = ["ms", "s", "min", "h", "d"] as const;
export type DurationFieldUnit = (typeof DURATION_FIELD_UNITS)[number];

const UNIT_MS: Record<DurationFieldUnit, number> = { ms: 1, s: 1000, min: 60_000, h: 3_600_000, d: 86_400_000 };
const DEFAULT_UNIT_LABELS: Record<DurationFieldUnit, string> = {
  ms: "ms",
  s: "sec",
  min: "min",
  h: "hours",
  d: "days",
};

/** Converts a value from one unit to another (float, unrounded). */
export function convertDuration(value: number, from: DurationFieldUnit, to: DurationFieldUnit): number {
  return (value * UNIT_MS[from]) / UNIT_MS[to];
}

/** The default display unit: the largest of `units` that fits exactly, else the first. */
export function pickDisplayUnit(
  value: number,
  storage: DurationFieldUnit,
  units: readonly DurationFieldUnit[],
): DurationFieldUnit {
  const first = units[0] ?? storage;
  if (value === 0) return first;
  let best: DurationFieldUnit | undefined;
  for (const unit of units) {
    const shown = convertDuration(value, storage, unit);
    if (Number.isInteger(Math.round(shown * 1e9) / 1e9) && Math.abs(shown) >= 1) {
      if (best === undefined || UNIT_MS[unit] > UNIT_MS[best]) best = unit;
    }
  }
  return best ?? first;
}

export interface DurationFieldProps extends FieldStateProps {
  label: string;
  value: number;
  onValueChange(value: number): void;
  storage: DurationFieldUnit;
  units: readonly DurationFieldUnit[];
  min?: number;
  max?: number;
  zeroLabel?: string;
  locale?: string;
  /** The names of the units. */
  unitLabels?: Partial<Record<DurationFieldUnit, string>>;
  /** Accessible name of the unit menu. */
  unitLabel?: string;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  id?: string;
  className?: string;
  ref?: React.Ref<HTMLInputElement>;
}

function DurationField({
  label,
  value,
  onValueChange,
  storage,
  units,
  min,
  max,
  zeroLabel,
  locale,
  unitLabels,
  unitLabel = "Unit",
  disabled = false,
  effect,
  size,
  id,
  className,
  ref,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
}: DurationFieldProps) {
  const [chosen, setChosen] = React.useState<DurationFieldUnit | null>(null);
  const [draft, setDraft] = React.useState<string | null>(null);
  // Focus is in the field or in the unit menu (its open list included).
  const [inside, setInside] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  const unit = chosen !== null && units.includes(chosen) ? chosen : pickDisplayUnit(value, storage, units);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3, useGrouping: false });
  const nameOf = (u: DurationFieldUnit) => unitLabels?.[u] ?? DEFAULT_UNIT_LABELS[u];

  const showsZeroLabel = zeroLabel !== undefined && value === 0 && draft === null;
  // The zero word alone: no unit until the user enters the field.
  const hidesUnit = showsZeroLabel && !inside && !menuOpen;
  const shown = draft ?? (showsZeroLabel ? zeroLabel : number.format(convertDuration(value, storage, unit)));

  const commit = (displayed: number) => {
    const next = clamp(Math.round(convertDuration(displayed, unit, storage)), min, max);
    if (next !== value) onValueChange(next);
  };
  const commitDraft = () => {
    if (draft === null) return;
    const parsed = parseDecimal(draft);
    setDraft(null);
    if (parsed !== undefined) commit(parsed);
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const base = draft === null ? convertDuration(value, storage, unit) : (parseDecimal(draft) ?? 0);
      setDraft(null);
      commit(Math.round(base) + (event.key === "ArrowUp" ? 1 : -1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      commitDraft();
    } else if (event.key === "Escape" && draft !== null) {
      event.stopPropagation();
      setDraft(null);
    }
  };

  return (
    <fieldset
      data-slot="duration-field"
      className={cn("m-0 inline-flex min-w-0 items-center border-0 p-0", className)}
      onFocus={() => setInside(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setInside(false);
      }}
    >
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
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={commitDraft}
        onKeyDown={onKeyDown}
        effect={effect}
        className={cn(
          "w-20 text-right tabular-nums",
          showsZeroLabel && "field-sizing-content w-auto min-w-20",
          // Number and unit are one value: one field, a hairline between the two.
          !hidesUnit && units.length > 1 && "rounded-e-none focus-visible:z-10",
        )}
      />
      {hidesUnit ? null : units.length > 1 ? (
        <Select
          value={unit}
          disabled={disabled}
          onOpenChange={setMenuOpen}
          onValueChange={(next) => {
            setDraft(null);
            setChosen(next as DurationFieldUnit);
          }}
        >
          <SelectTrigger
            size={size}
            aria-label={unitLabel}
            effect={effect}
            className="-ms-px min-w-24 rounded-s-none focus-visible:z-10"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent effect={effect}>
            {units.map((u) => (
              <SelectItem key={u} value={u}>
                {nameOf(u)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <span className="ms-2 text-sm text-muted-foreground">{nameOf(unit)}</span>
      )}
    </fieldset>
  );
}

export { DurationField };
