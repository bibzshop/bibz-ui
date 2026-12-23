/** The calendar of a date condition. Its own file so a bar without dates never loads it. */
import * as React from "react";
import { Calendar, calendarIntl } from "@/registry/base/ui/calendar";
import { type FilterValue, parseDay, toDay } from "./filter-model";

export default function FilterDateEditor({
  between,
  value,
  locale,
  onChange,
}: {
  between: boolean;
  value: FilterValue;
  locale: string;
  onChange: (value: FilterValue, done: boolean) => void;
}) {
  const [from, to] = Array.isArray(value) ? value.map(parseDay) : [];
  const [range, setRange] = React.useState<{ from: Date | undefined; to?: Date | undefined } | undefined>(
    from && { from, to },
  );
  const intl = calendarIntl(locale);
  if (between)
    return (
      <Calendar
        {...intl}
        autoFocus
        mode="range"
        // A first click opens a range: without this it would be a finished one-day range.
        min={1}
        defaultMonth={from}
        selected={range}
        onSelect={(next) => {
          setRange(next);
          if (next?.from && next.to) onChange([toDay(next.from), toDay(next.to)], true);
        }}
      />
    );
  const day = parseDay(value);
  return (
    <Calendar
      {...intl}
      autoFocus
      mode="single"
      defaultMonth={day}
      selected={day}
      onSelect={(next) => next && onChange(toDay(next), true)}
    />
  );
}
