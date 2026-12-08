import * as React from "react";
import type { DateRange } from "react-day-picker";

import { Calendar } from "@/registry/base/ui/calendar";

export default function CalendarDemo() {
  const [date, setDate] = React.useState<Date | undefined>(new Date(2026, 11, 8));
  return (
    <Calendar
      mode="single"
      defaultMonth={new Date(2026, 11, 1)}
      selected={date}
      onSelect={setDate}
      className="rounded-(--card-radius) border shadow-(--card-shadow)"
    />
  );
}

export const variants = {
  Range: () => {
    const [range, setRange] = React.useState<DateRange | undefined>({
      from: new Date(2026, 11, 8),
      to: new Date(2026, 11, 14),
    });
    return (
      <Calendar
        mode="range"
        numberOfMonths={2}
        defaultMonth={new Date(2026, 11, 1)}
        selected={range}
        onSelect={setRange}
        className="rounded-(--card-radius) border"
      />
    );
  },
  Dropdowns: () => (
    <Calendar
      mode="single"
      captionLayout="dropdown"
      defaultMonth={new Date(2026, 11, 1)}
      className="rounded-(--card-radius) border"
    />
  ),
};

export const props = [
  { name: "mode", type: '"single" | "multiple" | "range"', description: "react-day-picker's selection mode." },
  { name: "captionLayout", type: '"label" | "dropdown" | "dropdown-months" | "dropdown-years"', default: '"label"' },
  { name: "buttonVariant", type: "Button variant", default: '"ghost"', description: "The look of the month arrows." },
];
