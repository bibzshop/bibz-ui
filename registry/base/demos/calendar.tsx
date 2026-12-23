import * as React from "react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/registry/base/ui/button";
import { Calendar } from "@/registry/base/ui/calendar";
import { ArrowRight } from "@/registry/core/lib/icons";

const NIGHT = 118;
const december = new Date(2026, 11, 1);
const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });

export default function CalendarDemo() {
  const [range, setRange] = React.useState<DateRange | undefined>({
    from: new Date(2026, 11, 9),
    to: new Date(2026, 11, 15),
  });
  const nights = range?.from && range.to ? Math.round((range.to.getTime() - range.from.getTime()) / 86_400_000) : 0;
  return (
    <section className="w-fit overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card shadow-(--card-shadow)">
      <Calendar
        mode="range"
        numberOfMonths={2}
        defaultMonth={december}
        startMonth={december}
        selected={range}
        onSelect={setRange}
        excludeDisabled
        disabled={[{ before: new Date(2026, 11, 3) }, { from: new Date(2026, 11, 19), to: new Date(2026, 11, 22) }]}
        className="bg-transparent p-4"
      />
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle py-3 ps-5 pe-3">
        <div className="text-sm">
          <p className="flex items-center gap-1.5 font-medium">
            {range?.from ? day.format(range.from) : "Arrival"}
            <ArrowRight aria-label="to" className="size-3.5 text-muted-foreground" />
            {range?.to ? day.format(range.to) : "Departure"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {nights ? `${nights} nights in Alfama, €${nights * NIGHT}` : "Pick the day you leave"}
          </p>
        </div>
        <Button disabled={!nights}>Reserve</Button>
      </footer>
    </section>
  );
}

const PANEL = "rounded-(--card-radius) border border-line bg-card surface-card shadow-(--card-shadow)";

export const variants = {
  "One day": () => {
    const [date, setDate] = React.useState<Date | undefined>(new Date(2026, 11, 8));
    return <Calendar mode="single" defaultMonth={december} selected={date} onSelect={setDate} className={PANEL} />;
  },
  "Several days, week numbers": () => {
    const [dates, setDates] = React.useState<Date[] | undefined>([1, 3, 10, 15, 17].map((n) => new Date(2026, 11, n)));
    return (
      <Calendar
        mode="multiple"
        showWeekNumber
        weekStartsOn={1}
        defaultMonth={december}
        selected={dates}
        onSelect={setDates}
        className={PANEL}
      />
    );
  },
  "Month and year menus": () => (
    <Calendar
      mode="single"
      captionLayout="dropdown"
      defaultMonth={december}
      startMonth={new Date(2019, 0, 1)}
      endMonth={new Date(2030, 11, 1)}
      className={PANEL}
    />
  ),
};

export const props = [
  { name: "mode", type: '"single" | "multiple" | "range"', description: "react-day-picker's selection mode." },
  { name: "captionLayout", type: '"label" | "dropdown" | "dropdown-months" | "dropdown-years"', default: '"label"' },
  { name: "buttonVariant", type: "Button variant", default: '"ghost"', description: "The look of the month arrows." },
];
