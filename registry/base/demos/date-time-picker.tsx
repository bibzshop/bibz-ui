import * as React from "react";

import { DateTimePicker, dateTimePickerPresets } from "@/registry/base/ui/date-time-picker";
import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import type { ComponentEffect } from "@/registry/core/lib/utils";

const referenceDate = new Date(2026, 11, 9, 14, 30);

export default function DateTimePickerDemo() {
  const [value, setValue] = React.useState<Date | undefined>(referenceDate);
  return (
    <Field className="w-80">
      <FieldLabel htmlFor="dtp-release">Release window</FieldLabel>
      <DateTimePicker
        id="dtp-release"
        value={value}
        onValueChange={setValue}
        presets={dateTimePickerPresets(referenceDate)}
      />
      <FieldDescription>Unified calendar, steppable time dial, and timezone badge.</FieldDescription>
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
            <DateTimePicker
              aria-label={label}
              effect={effect}
              defaultValue={referenceDate}
              presets={dateTimePickerPresets(referenceDate)}
            />
          </div>
        ))}
      </div>
    );
  },
  Format12h: () => (
    <div className="w-80">
      <DateTimePicker
        aria-label="Demo call"
        format="12h"
        timezone="America/New_York"
        defaultValue={referenceDate}
        presets={dateTimePickerPresets(referenceDate)}
      />
    </div>
  ),
  CustomPresets: () => (
    <div className="w-80">
      <DateTimePicker
        aria-label="Publish date"
        placeholder="Schedule publish…"
        presets={[
          { label: "Morning standup", value: new Date(2026, 11, 10, 9, 30) },
          { label: "Lunch deploy", value: new Date(2026, 11, 10, 12, 0) },
          { label: "Friday wrap", value: new Date(2026, 11, 11, 17, 0) },
        ]}
      />
    </div>
  ),
  Disabled: () => (
    <div className="w-80">
      <DateTimePicker aria-label="Locked timestamp" defaultValue={referenceDate} disabled />
    </div>
  ),
};

export const props = [
  { name: "value / defaultValue / onValueChange", type: "Date | undefined" },
  { name: "min / max", type: "Date", description: "Disable dates outside the allowed range." },
  { name: "locale", type: "string", description: "BCP 47 locale for date formatting." },
  {
    name: "timezone",
    type: "string",
    default: "Local IANA zone",
    description: "IANA timezone shown in the trigger pill and popover footer.",
  },
  { name: "showTimezone", type: "boolean", default: "true" },
  { name: "format", type: '"24h" | "12h"', default: '"24h"', description: "Clock display format." },
  { name: "minuteStep", type: "number", default: "30", description: "Minutes between quick time slots." },
  {
    name: "presets",
    type: "{ label: string; value: Date | (() => Date) }[]",
    description: "Quick relative presets; defaults to In 1 hour, Tomorrow 09:00, Next Monday 10:00.",
  },
  { name: "clearable", type: "boolean", default: "true" },
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Material surface modifier applied to both the trigger and popover.",
  },
  { name: "disabled", type: "boolean", default: "false" },
];
