import * as React from "react";

import { DateTimePicker, dateTimePickerPresets } from "@/registry/base/ui/date-time-picker";
import { Field, FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import type { ComponentEffect } from "@/registry/core/lib/utils";

const referenceDate = new Date(2026, 11, 9, 14, 30);

export default function DateTimePickerDemo() {
  const [value, setValue] = React.useState<Date | undefined>(referenceDate);
  const stage = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  // Shown open, except in a copy that is hidden or inert (the catalogue's miniatures).
  React.useEffect(() => {
    if (stage.current?.offsetParent && !stage.current.closest("[inert]")) setOpen(true);
  }, []);
  return (
    <div ref={stage} className="flex h-[30rem] w-full items-start justify-center">
      <Field className="w-full max-w-80">
        <FieldLabel htmlFor="dtp-release">Release window</FieldLabel>
        <DateTimePicker
          open={open}
          onOpenChange={setOpen}
          locale="en-US"
          id="dtp-release"
          value={value}
          onValueChange={setValue}
          presets={dateTimePickerPresets(referenceDate)}
        />
        <FieldDescription>Pick a day, then a time slot, or type the time.</FieldDescription>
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
              <DateTimePicker
                locale="en-US"
                aria-label={label}
                effect={effect}
                defaultValue={referenceDate}
                presets={dateTimePickerPresets(referenceDate)}
              />
            </div>
          ))}
        </div>
      </div>
    );
  },
  Format12h: () => (
    <div className="w-full max-w-80">
      <DateTimePicker
        locale="en-US"
        aria-label="Demo call"
        format="12h"
        timezone="America/New_York"
        defaultValue={referenceDate}
        presets={dateTimePickerPresets(referenceDate)}
      />
    </div>
  ),
  CustomPresets: () => (
    <div className="w-full max-w-80">
      <DateTimePicker
        locale="en-US"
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
    <div className="w-full max-w-80">
      <DateTimePicker locale="en-US" aria-label="Locked timestamp" defaultValue={referenceDate} disabled />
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
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  {
    name: "timeLabel / nowLabel / doneLabel",
    type: "string",
    default: '"Time" / "Now" / "Done"',
    description: "The texts of the popover.",
  },
  { name: "clearable", type: "boolean", default: "true" },
  {
    name: "effect",
    type: '"none" | "glass" | "afterglow"',
    default: '"none"',
    description: "Optional frosted glass surface or interaction-only hairline afterglow on the trigger and popover.",
  },
  { name: "disabled", type: "boolean", default: "false" },
];
