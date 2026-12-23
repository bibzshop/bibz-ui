"use client";

/**
 * WeekdayPicker — seven round days in the locale's week order, several chosen.
 * At least one day stays chosen: the last one cannot be cleared. Left/right
 * arrows move between chips.
 *
 * Props: `label` (required group name), `value` (`mon`…`sun`), `onValueChange`,
 * `locale` (day names and first day of the week, default `en-US`), `disabled`.
 */
import * as React from "react";

import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface WeekdayPickerProps {
  label: string;
  value: readonly Weekday[];
  onValueChange(value: Weekday[]): void;
  locale?: string;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  className?: string;
}

/** Any Monday (UTC): asks Intl for each day's name. */
const MONDAY = Date.UTC(2024, 0, 1);

/** The locale's first day of the week (1 = Monday … 7 = Sunday). */
export function firstDayOfWeek(locale: string): number {
  try {
    const intlLocale = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const info = intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo;
    if (info && info.firstDay >= 1 && info.firstDay <= 7) return info.firstDay;
  } catch {
    // Unknown locale: the fallback below.
  }
  return /^en-(US|CA)|^ja|^he/i.test(locale) ? 7 : 1;
}

/** The seven days, in the locale's week order. */
export function orderedWeekdays(locale: string): Weekday[] {
  const first = firstDayOfWeek(locale) - 1;
  return [...WEEKDAYS.slice(first), ...WEEKDAYS.slice(0, first)];
}

function dayName(day: Weekday, locale: string, weekday: "short" | "long"): string {
  const date = new Date(MONDAY + WEEKDAYS.indexOf(day) * 86_400_000);
  return new Intl.DateTimeFormat(locale, { weekday, timeZone: "UTC" }).format(date);
}

/** "Mon" → "Mo": two letters, first one upper-case. */
function chipName(day: Weekday, locale: string): string {
  const [first = "", second = ""] = Array.from(dayName(day, locale, "short").replace(/\./g, ""));
  return `${first.toLocaleUpperCase(locale)}${second}`;
}

function WeekdayPicker({
  label,
  value,
  onValueChange,
  locale = "en-US",
  disabled = false,
  effect,
  className,
}: WeekdayPickerProps) {
  const group = React.useRef<HTMLDivElement>(null);
  const selected = new Set(value);

  const toggle = (day: Weekday) => {
    const next = new Set(selected);
    if (next.has(day)) {
      if (next.size <= 1) return;
      next.delete(day);
    } else {
      next.add(day);
    }
    onValueChange(WEEKDAYS.filter((candidate) => next.has(candidate)));
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const buttons = Array.from(group.current?.querySelectorAll("button") ?? []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const rtl = getComputedStyle(group.current as Element).direction === "rtl";
    const forward = (event.key === "ArrowRight") !== rtl;
    buttons[(index + (forward ? 1 : -1) + buttons.length) % buttons.length]?.focus();
  };

  return (
    <div
      ref={group}
      role="group"
      aria-label={label}
      data-slot="weekday-picker"
      onKeyDown={onKeyDown}
      className={cn("inline-flex flex-wrap gap-1.5", className)}
    >
      {orderedWeekdays(locale).map((day) => (
        <ToggleChip
          key={day}
          pressed={selected.has(day)}
          tone="primary"
          effect={effect}
          disabled={disabled}
          size="lg"
          data-value={day}
          className="size-9 border-transparent bg-muted p-0 text-[0.8125rem] aria-pressed:bg-[image:var(--button-sheen)] aria-pressed:bg-origin-border aria-pressed:shadow-(--button-shadow)"
          onClick={() => toggle(day)}
        >
          <span aria-hidden>{chipName(day, locale)}</span>
          <span className="sr-only">{dayName(day, locale, "long")}</span>
        </ToggleChip>
      ))}
    </div>
  );
}

export { WeekdayPicker };
