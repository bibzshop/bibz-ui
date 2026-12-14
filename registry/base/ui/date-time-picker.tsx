"use client";

/**
 * DateTimePicker — unified Hairline-inspired date, time and timezone picker
 * in one cohesive control. Includes quick relative presets ("In 1 hour",
 * "Tomorrow 09:00", "Next Monday 10:00"), side-by-side animated Calendar and
 * scrollable/steppable time selector, timezone badge, controlled/uncontrolled
 * `Date | undefined`, clear button, and material surface effects (`effect`).
 *
 * Props: `value` / `defaultValue` / `onValueChange` (`Date | undefined`),
 * `min`, `max`, `locale`, `timezone`, `showTimezone` (default true), `format`
 * (`"24h"` | `"12h"`), `minuteStep` (default 15 for slot list), `presets`,
 * `showPresets` (default true), `clearable` (default true), `placeholder`,
 * `effect` (`ComponentEffect`), `open` / `onOpenChange`, `disabled`, `name`, `id`.
 *
 *   <DateTimePicker value={when} onValueChange={setWhen} effect="glass" />
 */
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { useControllableState } from "@/registry/base/hooks/use-controllable-state";
import { Button } from "@/registry/base/ui/button";
import { Calendar } from "@/registry/base/ui/calendar";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/registry/base/ui/popover";
import { CalendarClock, ChevronDown, ChevronUp, Clock, Globe, X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface DateTimePreset {
  label: string;
  /** Target Date or lazy factory evaluated when chosen. */
  value: Date | (() => Date);
}

export interface DateTimePickerProps {
  value?: Date | undefined;
  defaultValue?: Date | undefined;
  onValueChange?(value: Date | undefined): void;
  min?: Date;
  max?: Date;
  locale?: string;
  /** IANA timezone name (defaults to `Intl.DateTimeFormat().resolvedOptions().timeZone`). */
  timezone?: string;
  /** Show the timezone badge on the trigger and in the popover footer. Default `true`. */
  showTimezone?: boolean;
  /** Clock display format (`"24h"` | `"12h"`). Default `"24h"`. */
  format?: "24h" | "12h";
  /** Interval in minutes for the quick-pick time slot list. Default `30`. */
  minuteStep?: number;
  /** Quick relative presets shown at the top of the popover. */
  presets?: readonly DateTimePreset[];
  /** Show default relative presets when `presets` is omitted. Default `true`. */
  showPresets?: boolean;
  placeholder?: string;
  clearable?: boolean;
  clearLabel?: string;
  /** Material surface modifier applied to both the trigger and popover. */
  effect?: ComponentEffect;
  open?: boolean;
  onOpenChange?(open: boolean): void;
  disabled?: boolean;
  id?: string;
  name?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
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
  const m = useMotionPreset();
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
  const [month, setMonth] = React.useState<Date>(() => value ?? min ?? new Date());
  const [stepDir, setStepDir] = React.useState<1 | -1>(1);
  const periodLayoutId = React.useId();
  const slotsRef = React.useRef<HTMLDivElement | null>(null);

  const timezone = React.useMemo(() => timezoneProp ?? getLocalTimezone(), [timezoneProp]);
  const shortTz = React.useMemo(
    () => getShortTimezone(value ?? new Date(2026, 11, 9, 12, 0), timezone, locale),
    [value, timezone, locale],
  );
  const resolvedPresets = React.useMemo(
    () => (presetsProp !== undefined ? presetsProp : showPresets ? dateTimePickerPresets() : []),
    [presetsProp, showPresets],
  );

  const slots = React.useMemo(() => {
    const safeStep = Math.max(5, Math.min(60, minuteStep));
    const list: { hours: number; minutes: number; key: string; label: string }[] = [];
    for (let total = 0; total < 24 * 60; total += safeStep) {
      const h = Math.floor(total / 60);
      const minVal = total % 60;
      const sample = new Date(2026, 0, 1, h, minVal);
      list.push({
        hours: h,
        minutes: minVal,
        key: `${pad(h)}:${pad(minVal)}`,
        label: formatTimePart(sample, format),
      });
    }
    return list;
  }, [minuteStep, format]);

  const setOpen = (next: boolean) => {
    if (next && value) setMonth(value);
    setOpenState(next && !disabled);
  };

  // Auto-scroll active time slot into view inside the popover's time list.
  React.useEffect(() => {
    if (!open) return;
    const container = slotsRef.current;
    const active = container?.querySelector<HTMLElement>('[data-active="true"]');
    if (!container || !active) return;
    const offset = active.getBoundingClientRect().top - container.getBoundingClientRect().top;
    container.scrollTop += offset - container.clientHeight / 2 + active.clientHeight / 2;
  }, [open]);

  const activeHours = value ? value.getHours() : 9;
  const activeMinutes = value ? value.getMinutes() : 0;
  const isPM = activeHours >= 12;
  const displayHour = format === "12h" ? pad(activeHours % 12 === 0 ? 12 : activeHours % 12) : pad(activeHours);
  const displayMinute = pad(activeMinutes);

  const applyTime = (nextHours: number, nextMinutes: number, dir: 1 | -1 = 1) => {
    setStepDir(dir);
    const h = ((nextHours % 24) + 24) % 24;
    const minVal = ((nextMinutes % 60) + 60) % 60;
    const baseDay = value ?? new Date();
    const next = withTime(baseDay, h, minVal);
    setValue(next);
    setMonth(next);
  };

  const togglePeriod = (target: "AM" | "PM") => {
    const currentlyPM = activeHours >= 12;
    if ((target === "PM") === currentlyPM && value) return;
    const nextH = target === "PM" ? (activeHours % 12) + 12 : activeHours % 12;
    applyTime(nextH, activeMinutes, target === "PM" ? 1 : -1);
  };

  const dateLabel = value ? formatDatePart(value, locale) : "";
  const timeLabel = value ? formatTimePart(value, format) : "";
  const readoutKey = value ? `${dateLabel}-${timeLabel}` : "__empty__";

  const disabledDays = [...(min ? [{ before: min }] : []), ...(max ? [{ after: max }] : [])];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          data-slot="date-time-picker"
          data-state={open ? "open" : "closed"}
          {...effectProps(effect)}
          className={cn(
            "relative flex h-9 w-full min-w-0 items-center rounded-(--field-radius) border border-input bg-field shadow-(--field-shadow) transition-[color,border-color,box-shadow]",
            "has-[button:focus-visible]:border-ring has-[button:focus-visible]:ring-[3px] has-[button:focus-visible]:ring-ring/50",
            "has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 dark:has-[[aria-invalid=true]]:ring-destructive/40",
            effectClass(effect),
            disabled && "opacity-50",
            className,
          )}
        >
          <PopoverTrigger
            id={id}
            data-slot="date-time-picker-trigger"
            disabled={disabled}
            aria-invalid={ariaInvalid}
            aria-describedby={ariaDescribedby}
            aria-labelledby={ariaLabelledby}
            aria-label={ariaLabel}
            className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-(--field-radius) px-3 text-start text-base outline-none disabled:cursor-not-allowed md:text-sm"
          >
            <CalendarClock
              className={cn("size-4 shrink-0 transition-colors", open ? "text-primary" : "text-muted-foreground")}
              aria-hidden
            />
            <span className="relative flex min-w-0 flex-1 items-center overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={readoutKey}
                  initial={{ opacity: 0, y: m.reduced ? 0 : 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: m.reduced ? 0 : -6 }}
                  transition={m.transition.fast}
                  className={cn("flex min-w-0 items-center gap-1.5 truncate", !value && "text-muted-foreground")}
                >
                  {value ? (
                    <>
                      <span className="truncate font-medium text-foreground">{dateLabel}</span>
                      <span aria-hidden className="text-muted-foreground/60">
                        ·
                      </span>
                      <span className="shrink-0 font-mono text-xs text-foreground tabular-nums">{timeLabel}</span>
                    </>
                  ) : (
                    <span className="truncate">{placeholder}</span>
                  )}
                </motion.span>
              </AnimatePresence>
            </span>

            {showTimezone ? (
              <span
                data-slot="date-time-picker-timezone"
                className="hidden shrink-0 items-center gap-1 rounded-(--badge-radius) border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground sm:inline-flex"
              >
                {shortTz}
              </span>
            ) : null}
          </PopoverTrigger>

          <AnimatePresence initial={false}>
            {clearable && value !== undefined && !disabled ? (
              <motion.button
                key="clear"
                type="button"
                data-slot="date-time-picker-clear"
                aria-label={clearLabel}
                initial={{ opacity: 0, scale: m.reduced ? 1 : 0.75 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: m.reduced ? 1 : 0.75 }}
                transition={m.transition.fast}
                onClick={() => setValue(undefined)}
                className="me-1.5 inline-flex size-6 shrink-0 items-center justify-center rounded-(--button-radius) text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <X className="size-3.5" aria-hidden />
              </motion.button>
            ) : null}
          </AnimatePresence>
        </div>
      </PopoverAnchor>

      <PopoverContent
        align="start"
        collisionPadding={8}
        {...effectProps(effect)}
        className={cn(
          "max-h-(--radix-popover-content-available-height) w-auto max-w-[calc(100vw-1rem)] overflow-x-hidden overflow-y-auto p-0",
          effectClass(effect),
        )}
      >
        <motion.div
          data-slot="date-time-picker-content"
          initial={{ opacity: 0, y: m.reduced ? 0 : -4, scale: m.scaleEnter }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={m.transition.enter}
          className="flex flex-col"
        >
          {/* Quick relative presets bar */}
          {resolvedPresets.length > 0 ? (
            <div
              data-slot="date-time-picker-presets"
              role="group"
              aria-label="Quick presets"
              className="flex flex-wrap items-center gap-1.5 border-b border-border/60 bg-muted/25 px-3 py-2"
            >
              {resolvedPresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    const next = typeof preset.value === "function" ? preset.value() : preset.value;
                    setValue(next);
                    setMonth(next);
                  }}
                  className="inline-flex h-6 items-center rounded-(--button-radius) border border-border/70 bg-background/70 px-2 text-[11px] font-medium text-foreground transition-colors outline-none hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : null}

          {/* Side-by-side Calendar + Time Selector */}
          <div className="flex flex-col sm:flex-row">
            <Calendar
              mode="single"
              selected={value}
              onSelect={(day) => {
                if (!day) return;
                const merged = mergeDateAndTime(day, value);
                setValue(merged);
                setMonth(merged);
              }}
              month={month}
              onMonthChange={setMonth}
              startMonth={min}
              endMonth={max}
              disabled={disabledDays}
              className="bg-transparent p-3"
              classNames={{
                today:
                  "rounded-(--cell-radius) ring-1 ring-primary/40 bg-primary/8 text-foreground data-[selected=true]:ring-0",
              }}
            />

            {/* Steppable + scrollable time column */}
            <div
              data-slot="date-time-picker-time"
              className="flex flex-col border-t border-border/60 sm:w-46 sm:border-s sm:border-t-0"
            >
              <div className="flex items-center justify-between border-b border-border/50 bg-muted/20 px-3 py-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <Clock className="size-3.5" aria-hidden />
                  <span>Time</span>
                </span>
                {format === "12h" ? (
                  <div
                    role="radiogroup"
                    aria-label="AM or PM"
                    className="inline-flex items-center rounded-(--button-radius) border border-border/70 bg-muted/60 p-0.5"
                  >
                    {(["AM", "PM"] as const).map((period) => {
                      const active = (period === "PM") === isPM;
                      return (
                        <button
                          key={period}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => togglePeriod(period)}
                          className={cn(
                            "relative inline-flex h-5 items-center justify-center rounded-[calc(var(--button-radius)-2px)] px-1.5 text-[10px] font-semibold outline-none transition-colors",
                            active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {active ? (
                            <motion.span
                              layoutId={`${periodLayoutId}-dtp-ampm`}
                              transition={m.spring.snappy}
                              aria-hidden
                              className="pointer-events-none absolute inset-0 rounded-[calc(var(--button-radius)-2px)] bg-primary"
                            />
                          ) : null}
                          <span className="relative z-10">{period}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {/* Precision hour / minute steppers */}
              <div className="flex items-center justify-center gap-1.5 border-b border-border/50 px-3 py-2">
                <TimeStepColumn
                  label="Hours"
                  value={displayHour}
                  direction={stepDir}
                  onUp={() => applyTime(activeHours + 1, activeMinutes, 1)}
                  onDown={() => applyTime(activeHours - 1, activeMinutes, -1)}
                />
                <span aria-hidden className="font-mono text-sm font-semibold text-muted-foreground">
                  :
                </span>
                <TimeStepColumn
                  label="Minutes"
                  value={displayMinute}
                  direction={stepDir}
                  onUp={() => applyTime(activeHours, activeMinutes + 1, 1)}
                  onDown={() => applyTime(activeHours, activeMinutes - 1, -1)}
                />
              </div>

              {/* Scrollable quick slots */}
              <div
                ref={slotsRef}
                role="listbox"
                aria-label="Time slots"
                className="flex max-h-44 flex-col gap-0.5 overflow-y-auto overscroll-contain p-1.5 sm:max-h-48"
              >
                {slots.map((slot) => {
                  const active =
                    value !== undefined && value.getHours() === slot.hours && value.getMinutes() === slot.minutes;
                  return (
                    <button
                      key={slot.key}
                      type="button"
                      role="option"
                      aria-selected={active}
                      data-active={active}
                      onClick={() => applyTime(slot.hours, slot.minutes)}
                      className={cn(
                        "flex h-7 shrink-0 items-center justify-center rounded-(--button-radius) font-mono text-xs tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                        active
                          ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      )}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer: timezone badge + Now / Done actions */}
          <div
            data-slot="date-time-picker-footer"
            className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/25 px-3 py-2"
          >
            {showTimezone ? (
              <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                <Globe className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate font-mono">{timezone}</span>
              </span>
            ) : (
              <span />
            )}
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => {
                  const now = new Date();
                  now.setSeconds(0, 0);
                  setValue(now);
                  setMonth(now);
                }}
              >
                Now
              </Button>
              <Button type="button" size="xs" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        </motion.div>
      </PopoverContent>

      {name ? <input type="hidden" name={name} value={value ? value.toISOString() : ""} /> : null}
    </Popover>
  );
}

function TimeStepColumn({
  label,
  value,
  direction,
  onUp,
  onDown,
}: {
  label: string;
  value: string;
  direction: 1 | -1;
  onUp(): void;
  onDown(): void;
}) {
  const m = useMotionPreset();
  return (
    <div className="flex flex-col items-center gap-0.5">
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={onUp}
        className="inline-flex size-6 items-center justify-center rounded-(--button-radius) text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <ChevronUp className="size-3.5" aria-hidden />
      </button>
      <div className="relative flex h-7 w-10 items-center justify-center overflow-hidden rounded-(--button-radius) border border-border/70 bg-background/70 font-mono text-xs font-semibold tabular-nums">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: m.reduced ? 0 : direction * 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: m.reduced ? 0 : -direction * 8 }}
            transition={m.transition.fast}
            className="block leading-none"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        onClick={onDown}
        className="inline-flex size-6 items-center justify-center rounded-(--button-radius) text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <ChevronDown className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}

export { DateTimePicker, dateTimePickerPresets };
