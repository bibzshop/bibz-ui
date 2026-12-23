"use client";

/**
 * DateTimePicker — a day and a time in one field: the calendar, a typed time over a list of
 * slots, and quick presets, in one popover.
 *
 * Props: `value` / `defaultValue` / `onValueChange` (`Date | undefined`), `min`, `max` (days
 * and slots outside are disabled), `locale`, `timezone`, `showTimezone` (default true),
 * `format` (`"24h"` | `"12h"`), `minuteStep` (minutes between slots, default 30), `presets`,
 * `showPresets` (default true), `size` (`sm` | `default` | `lg`), `clearable` (default true),
 * `placeholder`, `nowLabel` / `doneLabel` / `timeLabel`, `effect`, `open` / `onOpenChange`,
 * `disabled`, `name`, `id`. `dateTimePickerPresets()` gives ready-made presets.
 *
 *   <DateTimePicker value={when} onValueChange={setWhen} />
 */
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { type FieldStateProps, fieldButton, fieldFrame, fieldHeight } from "@/registry/base/lib/field-styles";
import { Button } from "@/registry/base/ui/button";
import { Calendar, calendarIntl, focusCalendarDay } from "@/registry/base/ui/calendar";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { TimeColumn, TimeField } from "@/registry/base/ui/time-field";
import { CalendarClock, Globe, X } from "@/registry/core/lib/icons";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface DateTimePreset {
  label: string;
  /** Target Date or lazy factory evaluated when chosen. */
  value: Date | (() => Date);
}

export interface DateTimePickerProps extends FieldStateProps {
  value?: Date | undefined;
  defaultValue?: Date | undefined;
  onValueChange?(value: Date | undefined): void;
  min?: Date;
  max?: Date;
  locale?: string;
  /** IANA timezone name (defaults to `Intl.DateTimeFormat().resolvedOptions().timeZone`). */
  timezone?: string;
  /** Show the timezone on the field, where it is wide enough, and in the popover. Default `true`. */
  showTimezone?: boolean;
  /** Clock display format (`"24h"` | `"12h"`). Default `"24h"`. */
  format?: "24h" | "12h";
  /** Minutes between two slots of the time list. Default `30`. */
  minuteStep?: number;
  /** Quick choices shown beside the calendar. */
  presets?: readonly DateTimePreset[];
  /** Show default relative presets when `presets` is omitted. Default `true`. */
  showPresets?: boolean;
  placeholder?: string;
  clearable?: boolean;
  clearLabel?: string;
  timeLabel?: string;
  nowLabel?: string;
  doneLabel?: string;
  /** Material surface modifier applied to both the trigger and popover. */
  effect?: ComponentEffect;
  open?: boolean;
  onOpenChange?(open: boolean): void;
  disabled?: boolean;
  id?: string;
  name?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  className?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

function getLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function getShortTimezone(date: Date, timezone: string, locale?: string): string {
  try {
    const parts = new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      timeZoneName: "short",
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === "timeZoneName")?.value;
    if (tzPart) return tzPart;
  } catch {
    // Fallback to city segment or raw timezone.
  }
  const city = timezone.split("/").at(-1)?.replace(/_/g, " ");
  return city || timezone;
}

function formatDatePart(date: Date, locale?: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
  } catch {
    return date.toDateString();
  }
}

function formatTimePart(date: Date, format: "24h" | "12h"): string {
  const h = date.getHours();
  const m = date.getMinutes();
  if (format === "24h") return `${pad(h)}:${pad(m)}`;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${pad(h12)}:${pad(m)} ${period}`;
}

function withTime(date: Date, hours: number, minutes: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes, 0, 0);
}

function mergeDateAndTime(day: Date, source?: Date): Date {
  const hours = source ? source.getHours() : 9;
  const minutes = source ? source.getMinutes() : 0;
  return withTime(day, hours, minutes);
}

function nextMondayAt(base: Date, hours: number, minutes: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes, 0, 0);
  const day = d.getDay(); // 0 = Sun, 1 = Mon
  const daysUntilMonday = day === 1 ? 7 : (8 - day) % 7;
  d.setDate(d.getDate() + daysUntilMonday);
  return d;
}

/** Ready-made relative presets for `<DateTimePicker>`. */
function dateTimePickerPresets(reference?: Date): DateTimePreset[] {
  const base = () => reference ?? new Date();
  return [
    {
      label: "In 1 hour",
      value: () => {
        const d = new Date(base().getTime() + 60 * 60 * 1000);
        d.setSeconds(0, 0);
        return d;
      },
    },
    {
      label: "Tomorrow 09:00",
      value: () => {
        const now = base();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0);
      },
    },
    {
      label: "Next Monday 10:00",
      value: () => nextMondayAt(base(), 10, 0),
    },
  ];
}

/** `max` given as a bare day covers that whole day. */
const endOf = (max: Date) => (max.getHours() + max.getMinutes() + max.getSeconds() === 0 ? withTime(max, 23, 59) : max);

function DateTimePicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  min,
  max,
  locale,
  timezone: timezoneProp,
  showTimezone = true,
  format = "24h",
  minuteStep = 30,
  presets: presetsProp,
  showPresets = true,
  placeholder = "Pick date & time",
  clearable = true,
  clearLabel = "Clear",
  timeLabel = "Time",
  nowLabel = "Now",
  doneLabel = "Done",
  size = "default",
  effect,
  open: openProp,
  onOpenChange,
  disabled = false,
  id,
  name,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedby,
  "aria-labelledby": ariaLabelledby,
  "aria-label": ariaLabel,
  className,
}: DateTimePickerProps) {
  const [value, setValue] = useControllableState<Date | undefined>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const [open, setOpenState] = useControllableState<boolean>({
    value: openProp,
    defaultValue: false,
    onChange: onOpenChange,
  });
  const body = React.useRef<HTMLDivElement>(null);
  const [month, setMonth] = React.useState<Date>(() => value ?? min ?? new Date());
  const valueId = React.useId();

  const timezone = React.useMemo(() => timezoneProp ?? getLocalTimezone(), [timezoneProp]);
  const presets = React.useMemo(
    () => presetsProp ?? (showPresets ? dateTimePickerPresets() : []),
    [presetsProp, showPresets],
  );
  // The label of each slot, and the time it stands for.
  const slots = React.useMemo(() => {
    const step = Math.max(5, Math.min(60, minuteStep));
    return new Map(
      Array.from({ length: Math.ceil((24 * 60) / step) }, (_, i) => {
        const hours = Math.floor((i * step) / 60);
        const minutes = (i * step) % 60;
        return [formatTimePart(new Date(2026, 0, 1, hours, minutes), format), { hours, minutes }] as const;
      }),
    );
  }, [minuteStep, format]);

  const setOpen = (next: boolean) => {
    if (next && value) setMonth(value);
    setOpenState(next && !disabled);
  };
  const go = (next: Date) => {
    setValue(next);
    setMonth(next);
  };
  const at = (hours: number, minutes: number) => withTime(value ?? min ?? new Date(), hours, minutes);
  // To the minute, like the value: with `max={new Date()}`, this very minute is allowed.
  const minute = (date: Date) => withTime(date, date.getHours(), date.getMinutes()).getTime();
  const allowed = (date: Date) => !(min && minute(date) < minute(min)) && !(max && minute(date) > minute(endOf(max)));

  const dateText = value ? formatDatePart(value, locale) : "";
  const timeText = value ? formatTimePart(value, format) : "";
  const text = value ? `${dateText}, ${timeText}` : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          data-slot="date-time-picker"
          data-field=""
          data-size={size}
          data-state={open ? "open" : "closed"}
          {...effectProps(effect)}
          className={cn(
            fieldFrame,
            fieldHeight[size],
            "@container relative flex w-full min-w-0 items-center",
            effectClass(effect),
            className,
          )}
        >
          <PopoverTrigger
            id={id}
            data-slot="date-time-picker-trigger"
            data-field-trigger=""
            disabled={disabled}
            aria-invalid={ariaInvalid}
            aria-describedby={[ariaLabel ? undefined : valueId, ariaDescribedby].filter(Boolean).join(" ") || undefined}
            aria-labelledby={ariaLabelledby}
            aria-label={ariaLabel ? `${ariaLabel}, ${text}` : undefined}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 px-3 text-start outline-none disabled:cursor-not-allowed"
          >
            <CalendarClock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span
              id={valueId}
              data-slot="date-time-picker-value"
              className={cn("min-w-0 flex-1 truncate tabular-nums", !value && "text-muted-foreground")}
            >
              {text}
            </span>
            {showTimezone ? (
              <span
                data-slot="date-time-picker-timezone"
                className="hidden shrink-0 text-xs text-muted-foreground @xs:inline"
              >
                {getShortTimezone(value ?? new Date(2026, 11, 9, 12, 0), timezone, locale)}
              </span>
            ) : null}
          </PopoverTrigger>
          {clearable && value !== undefined && !disabled ? (
            <button
              type="button"
              data-slot="date-time-picker-clear"
              aria-label={clearLabel}
              onClick={() => setValue(undefined)}
              className={cn(fieldButton, "me-1.5")}
            >
              <X aria-hidden />
            </button>
          ) : null}
        </div>
      </PopoverAnchor>

      <PopoverContent
        align="start"
        aria-label={ariaLabel ?? "Choose a date and time"}
        onOpenAutoFocus={(event) => focusCalendarDay(event, body.current)}
        {...effectProps(effect)}
        className={cn("w-auto overflow-x-hidden p-0", effectClass(effect))}
      >
        <div ref={body} data-slot="date-time-picker-content" className="flex flex-col sm:flex-row">
          {presets.length > 0 ? (
            <div
              data-slot="date-time-picker-presets"
              role="group"
              aria-label="Presets"
              className="flex gap-1 overflow-x-auto border-b border-line p-2 sm:min-w-36 sm:flex-col sm:gap-0.5 sm:overflow-visible sm:border-e sm:border-b-0"
            >
              {presets.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="shrink-0 justify-start text-muted-foreground [font-weight:400] hover:text-foreground"
                  onClick={() => go(typeof preset.value === "function" ? preset.value() : preset.value)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          ) : null}
          <Calendar
            {...calendarIntl(locale)}
            mode="single"
            fixedWeeks
            selected={value}
            onSelect={(day) => day && go(mergeDateAndTime(day, value))}
            month={month}
            onMonthChange={setMonth}
            startMonth={min}
            endMonth={max}
            disabled={[...(min ? [{ before: min }] : []), ...(max ? [{ after: max }] : [])]}
            className="mx-auto bg-transparent"
          />
          <div
            data-slot="date-time-picker-time"
            className="flex flex-col border-t border-line sm:w-36 sm:border-s sm:border-t-0"
          >
            <div className="border-b border-line p-2">
              <TimeField
                label={timeLabel}
                picker={false}
                size="sm"
                format={format}
                value={value ? `${pad(value.getHours())}:${pad(value.getMinutes())}` : ""}
                onChange={(next) => {
                  // Clearing the time alone means nothing here: the field's own cross clears both.
                  const [hours, minutes] = next.split(":").map(Number);
                  if (next && hours !== undefined && minutes !== undefined) go(at(hours, minutes));
                }}
                className="w-full"
              />
            </div>
            <div className="relative min-h-0 flex-1">
              <TimeColumn
                label={timeLabel}
                values={[...slots.keys()]}
                selected={timeText || undefined}
                isDisabled={(label) => {
                  const slot = slots.get(label);
                  return slot !== undefined && !allowed(at(slot.hours, slot.minutes));
                }}
                onPick={(label) => {
                  const slot = slots.get(label);
                  if (slot) go(at(slot.hours, slot.minutes));
                }}
                className="h-40 sm:absolute sm:inset-0 sm:h-auto"
              />
            </div>
          </div>
        </div>
        <div
          data-slot="date-time-picker-footer"
          className="flex items-center justify-between gap-2 border-t border-line p-1.5 ps-3"
        >
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {showTimezone ? (
              <>
                <Globe className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">{timezone.replaceAll("_", " ")}</span>
              </>
            ) : null}
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!allowed(new Date())}
              onClick={() => {
                const now = new Date();
                go(withTime(now, now.getHours(), now.getMinutes()));
              }}
            >
              {nowLabel}
            </Button>
            <Button type="button" size="sm" onClick={() => setOpen(false)}>
              {doneLabel}
            </Button>
          </div>
        </div>
      </PopoverContent>

      {name ? <input type="hidden" name={name} disabled={disabled} value={value ? value.toISOString() : ""} /> : null}
    </Popover>
  );
}

export { DateTimePicker, dateTimePickerPresets };
