import * as React from "react";

import { MiniCalendar } from "@/registry/base/ui/mini-calendar";

const COUNTS = {
  "2026-12-01": 1,
  "2026-12-03": 2,
  "2026-12-08": 4,
  "2026-12-09": 1,
  "2026-12-12": 3,
  "2026-12-15": 1,
  "2026-12-17": 2,
  "2026-12-22": 6,
  "2026-12-24": 1,
  "2026-12-30": 2,
  "2027-01-05": 1,
};

export default function MiniCalendarDemo() {
  const [day, setDay] = React.useState(new Date(2026, 11, 8));
  return (
    <div className="grid w-60 gap-3 rounded-(--card-radius) border border-line bg-surface-raised p-3">
      <MiniCalendar value={day} onValueChange={setDay} defaultMonth={new Date(2026, 11, 1)} counts={COUNTS} />
      <p className="text-center text-xs text-muted-foreground">
        {day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
      </p>
    </div>
  );
}

export const variants = {
  Counts: () => (
    <MiniCalendar
      defaultValue={new Date(2026, 11, 8)}
      defaultMonth={new Date(2026, 11, 1)}
      counts={COUNTS}
      marker="count"
      labels={{ items: (n) => (n === 1 ? "1 event" : `${n} events`) }}
    />
  ),
  "Week numbers, Monday first": () => (
    <MiniCalendar
      defaultValue={new Date(2026, 11, 8)}
      defaultMonth={new Date(2026, 11, 1)}
      counts={COUNTS}
      showWeekNumber
      weekStartsOn={1}
    />
  ),
};

export const props = [
  { name: "value / defaultValue / onValueChange", type: "Date", description: "The selected day." },
  { name: "month / defaultMonth / onMonthChange", type: "Date", description: "The month shown." },
  { name: "counts", type: "Record<YYYY-MM-DD, number>", description: "Busy days; `toDayKey(date)` makes the key." },
  { name: "marker", type: '"dots" | "count"', default: '"dots"' },
  { name: "maxDots", type: "number", default: "3" },
  { name: "showWeekNumber", type: "boolean", default: "false" },
  { name: "weekStartsOn", type: "0–6", description: "From the calendar's locale by default." },
  {
    name: "labels.items",
    type: "(count) => string",
    default: '"3 items"',
    description: "Appended to a busy day's label.",
  },
];
