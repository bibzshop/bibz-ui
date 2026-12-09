import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  DatePicker,
  DatePickerContent,
  DatePickerTrigger,
  type DateRange,
  datePickerPresets,
} from "@/registry/base/ui/date-picker";
import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import { CalendarIcon } from "@/registry/core/lib/icons";
import type { ComponentEffect } from "@/registry/core/lib/utils";

const today = new Date(2026, 11, 8);

export default function DatePickerDemo() {
  const [date, setDate] = React.useState<Date | null>(today);
  return (
    <Field className="w-64">
      <FieldLabel htmlFor="date-picker-due">Due date</FieldLabel>
      <DatePicker id="date-picker-due" value={date} onValueChange={setDate} presets={datePickerPresets.single(today)} />
      <FieldDescription>Click to pick a day, or press T for today.</FieldDescription>
    </Field>
  );
}

export const variants = {
  Effects: () => {
    const effects: { effect: ComponentEffect; label: string }[] = [
      { effect: "glass", label: "Glass" },
      { effect: "afterglow", label: "Afterglow" },
      { effect: "dither", label: "Dither" },
      { effect: "grainient", label: "Grainient" },
      { effect: "dot", label: "Dot" },
    ];
    return (
      <div className="grid w-full max-w-sm gap-3">
        {effects.map(({ effect, label }) => (
          <div key={effect} className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <DatePicker
              aria-label={label}
              effect={effect}
              defaultValue={today}
              presets={datePickerPresets.single(today)}
            />
          </div>
        ))}
      </div>
    );
  },
  WithPresets: () => {
    const [date, setDate] = React.useState<Date | null>(today);
    return (
      <div className="w-64">
        <DatePicker
          aria-label="Scheduled date"
          value={date}
          onValueChange={setDate}
          presets={datePickerPresets.single(today)}
          placeholder="Select a schedule"
        />
      </div>
    );
  },
  Range: () => {
    const [range, setRange] = React.useState<DateRange | null>({ from: new Date(2026, 11, 1), to: today });
    return (
      <div className="w-full max-w-80">
        <DatePicker
          mode="range"
          aria-label="Period"
          value={range}
          onValueChange={setRange}
          presets={datePickerPresets.range(today)}
        />
      </div>
    );
  },
  "Presets, min and max": () => (
    <div className="w-64">
      <DatePicker
        aria-label="Delivery"
        min={today}
        max={new Date(2027, 2, 31)}
        presets={datePickerPresets.single(today)}
        placeholder="Delivery day"
      />
    </div>
  ),
  "Locale (fr-FR)": () => (
    <div className="w-64">
      <DatePicker aria-label="Date" locale="fr-FR" formatOptions={{ dateStyle: "full" }} defaultValue={today} />
    </div>
  ),
  "Own trigger": () => (
    <DatePicker aria-label="Reschedule" defaultValue={today}>
      <DatePickerTrigger asChild>
        <Button variant="outline">
          <CalendarIcon />
          Reschedule
        </Button>
      </DatePickerTrigger>
      <DatePickerContent />
    </DatePicker>
  ),
};

export const props = [
  { name: "mode", type: '"single" | "range"', default: '"single"' },
  { name: "value / defaultValue / onValueChange", type: "Date | null, or DateRange | null in range mode" },
  { name: "min / max", type: "Date", description: "Days outside are disabled; navigation stops there." },
  {
    name: "locale / formatOptions",
    type: "string / Intl.DateTimeFormatOptions",
    default: '— / { dateStyle: "medium" }',
    description: "Field text, caption, weekdays and week start, with Intl.",
  },
  {
    name: "presets",
    type: "{ label, value }[]",
    description: "datePickerPresets.single() or .range() for quick-select pills.",
  },
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Material surface modifier applied to both the trigger and calendar popover.",
  },
  {
    name: "showShortcutHint",
    type: "boolean",
    default: "true",
    description: "Show keyboard hints in the popover footer.",
  },
  { name: "clearable", type: "boolean", default: "true" },
  { name: "numberOfMonths", type: "number", description: "Default: 2 for a range from 768 px, else 1." },
  { name: "calendarProps", type: "Calendar props", description: "Passed to the calendar (e.g. a date-fns locale)." },
];
