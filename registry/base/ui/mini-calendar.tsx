"use client";

/**
 * MiniCalendar — a compact month for a sidebar: busy days marked (dots, or a
 * count), the selected day, today, optional week numbers, month arrows. Built
 * on `calendar` (react-day-picker): keyboard and labels come from it, and each
 * busy day's label says how many items it holds.
 *
 * Props: `value` / `defaultValue` / `onValueChange` (the selected day),
 * `month` / `defaultMonth` / `onMonthChange`, `counts` (`{ "2026-12-08": 3 }`,
 * local days as `YYYY-MM-DD`; `toDayKey(date)` makes the key), `marker`
 * (`dots` | `count`), `maxDots` (default 3), `showWeekNumber`, `weekStartsOn`,
 * `labels.items(count)` (appended to a busy day's label), and any other
 * `calendar` prop (`locale`, `disabled`, `modifiers`…).
 *
 * Parts: MiniCalendar, MiniCalendarDayButton (the day with its marker), `toDayKey`.
 *
 *   <MiniCalendar value={day} onValueChange={setDay} counts={eventsPerDay} />
 *
 * From Myne's `caly` `sidebar-mini-month.tsx` (busy dots on the day button,
 * today in the primary ink); the app's settings and occurrences replaced by `counts`.
 */
import * as React from "react";
import type { DayButton } from "react-day-picker";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { Calendar, CalendarDayButton, dayLabel } from "@/registry/base/ui/calendar";
import { cn } from "@/registry/core/lib/utils";

/** The local day of a date, as `YYYY-MM-DD`: the key of `counts`. */
function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

type MiniCalendarMarker = "dots" | "count";

const MiniCalendarContext = React.createContext<{
  counts: Readonly<Record<string, number>>;
  marker: MiniCalendarMarker;
  maxDots: number;
}>({ counts: {}, marker: "dots", maxDots: 3 });

/** A day of the month, with its marker under the number: dots, or the count. */
function MiniCalendarDayButton({ children, className, ...props }: React.ComponentProps<typeof DayButton>) {
  const { counts, marker, maxDots } = React.useContext(MiniCalendarContext);
  const count = props.modifiers.outside ? 0 : (counts[toDayKey(props.day.date)] ?? 0);
  return (
    <CalendarDayButton
      data-slot="mini-calendar-day"
      data-busy={count > 0 || undefined}
      className={cn("text-xs", count > 0 && marker === "dots" && "pb-1", className)}
      {...props}
    >
      {children}
      {count > 0 && marker === "dots" ? (
        <span
          aria-hidden
          data-slot="mini-calendar-dots"
          className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-0.5"
        >
          {Array.from({ length: Math.min(count, maxDots) }, (_, i) => (
            <span
              key={i}
              className={cn("size-[3px] rounded-pill", props.modifiers.selected ? "bg-current" : "bg-primary/80")}
            />
          ))}
        </span>
      ) : null}
      {count > 0 && marker === "count" ? (
        <span
          aria-hidden
          data-slot="mini-calendar-count"
          className="-mt-0.5 text-2xs! leading-none font-medium tabular-nums"
        >
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </CalendarDayButton>
  );
}

const COMPONENTS = { DayButton: MiniCalendarDayButton };

export type MiniCalendarProps = Omit<
  React.ComponentProps<typeof Calendar>,
  "mode" | "selected" | "onSelect" | "required" | "month" | "defaultMonth" | "onMonthChange"
> & {
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?(day: Date): void;
  month?: Date;
  defaultMonth?: Date;
  onMonthChange?(month: Date): void;
  counts?: Readonly<Record<string, number>>;
  marker?: MiniCalendarMarker;
  maxDots?: number;
  labels?: { items?(count: number): string };
};

function MiniCalendar({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  month: monthProp,
  defaultMonth,
  onMonthChange,
  counts = {},
  marker = "dots",
  maxDots = 3,
  labels,
  className,
  classNames,
  components,
  ...props
}: MiniCalendarProps) {
  const [value, setValue] = useControllableState<Date | null>({
    value: valueProp,
    defaultValue,
    onChange: (day) => day && onValueChange?.(day),
  });
  const [month, setMonth] = useControllableState<Date>({
    value: monthProp,
    defaultValue: defaultMonth ?? value ?? new Date(),
    onChange: onMonthChange,
  });
  const items = labels?.items ?? ((count: number) => (count === 1 ? "1 item" : `${count} items`));

  return (
    <MiniCalendarContext.Provider value={{ counts, marker, maxDots }}>
      <Calendar
        data-slot="mini-calendar"
        mode="single"
        required
        selected={value ?? undefined}
        onSelect={(day: Date) => setValue(day)}
        month={month}
        onMonthChange={setMonth}
        fixedWeeks
        labels={{
          labelDayButton: (date, modifiers) => {
            const count = modifiers.outside ? 0 : (counts[toDayKey(date)] ?? 0);
            const label = dayLabel(date, modifiers, props.locale?.code);
            return count > 0 ? `${label}, ${items(count)}` : label;
          },
        }}
        classNames={{
          weekday:
            "flex h-(--cell-size) flex-1 items-center justify-center text-2xs font-normal text-muted-foreground select-none",
          week_number: "text-2xs text-subtle-foreground tabular-nums select-none",
          ...classNames,
        }}
        components={{ ...COMPONENTS, ...components }}
        className={cn(
          "bg-transparent p-0",
          marker === "count" ? "[--cell-size:--spacing(9)]" : "[--cell-size:--spacing(8)]",
          className,
        )}
        {...props}
      />
    </MiniCalendarContext.Provider>
  );
}

export { MiniCalendar, MiniCalendarDayButton, toDayKey };
