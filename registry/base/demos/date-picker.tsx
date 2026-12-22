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
  const stage = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (stage.current?.offsetParent && !stage.current.closest("[inert]")) setOpen(true);
  }, []);
  return (
    <div ref={stage} className="flex h-[27rem] w-full items-start justify-center">
      <Field className="w-64">
        <FieldLabel htmlFor="date-picker-due">Due date</FieldLabel>
        <DatePicker
          open={open}
          onOpenChange={setOpen}
          id="date-picker-due"
          locale="en-US"
          value={date}
          onValueChange={setDate}
          presets={datePickerPresets.single(today)}
        />
        <FieldDescription>Click to pick a day, or press T for today.</FieldDescription>
      </Field>
    </div>
  );
}

export const variants = {
  Effects: () => {
    const effects: { effect: ComponentEffect; label: string }[] = [
      { effect: "glass", label: "Glass" },
      { effect: "afterglow", label: "Afterglow" },
    ];
    return (
      <div className="w-full max-w-sm rounded-(--card-radius) border border-line bg-surface-sunken/70 p-5">
        <div className="grid gap-4">
          {effects.map(({ effect, label }) => (
            <div key={effect} className="grid gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{label}</span>
              <DatePicker
                locale="en-US"
                aria-label={label}
                effect={effect}
                defaultValue={today}
                presets={datePickerPresets.single(today)}
              />
            </div>
          ))}
        </div>
      </div>
    );
  },
  WithPresets: () => {
    const [date, setDate] = React.useState<Date | null>(today);
    return (
      <div className="w-64">
        <DatePicker
          locale="en-US"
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
          locale="en-US"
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
        locale="en-US"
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
    <DatePicker locale="en-US" aria-label="Reschedule" defaultValue={today}>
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
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  {
    name: "presets",
    type: "{ label, value }[]",
    description: "datePickerPresets.single() or .range() for quick-select pills.",
  },
  {
    name: "effect",
    type: '"none" | "glass" | "afterglow"',
    default: '"none"',
    description: "Optional frosted glass surface or interaction-only hairline afterglow on the trigger and popover.",
  },
  {
    name: "showShortcutHint",
    type: "boolean",
    default: "true",
    description: "Show keyboard hints in the popover footer.",
  },
  { name: "todayLabel", type: "string", default: '"Today"', description: "The footer's button; T does the same." },
  { name: "clearable", type: "boolean", default: "true" },
  {
    name: "numberOfMonths",
    type: "number",
    description: "Default: 2 for a range from 768 px, else 1. While the end is pending, the range follows the pointer.",
  },
  { name: "calendarProps", type: "Calendar props", description: "Passed to the calendar (e.g. a date-fns locale)." },
];
